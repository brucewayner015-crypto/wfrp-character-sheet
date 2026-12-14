import {
  ArrowLeft,
  Send,
  Paperclip,
  Search,
  UsersRound,
  UserRound,
  ChevronRight,
  KeyRound,
  Reply,
  Trash2,
  ArrowDown,
} from "lucide-react"
import React, { useEffect, useState } from "react"
import { initializeApp } from "firebase/app"
import { initializeAuth, indexedDBLocalPersistence, signInAnonymously } from "firebase/auth"
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  onSnapshot,
  deleteDoc,
  Bytes,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore"
import { config } from "./firebase-config"
import { Field, Modal } from "./ui"
import { readCharacter, uid } from "./data"
const bytes = (n) => crypto.getRandomValues(new Uint8Array(n))
const hex = (b) => Array.from(new Uint8Array(b), (v) => v.toString(16).padStart(2, "0")).join("")
const enc = new TextEncoder()
let fb
async function connect(code, type) {
  if (!/^[a-f0-9]{64}$/.test(code)) throw Error("Код должен содержать 64 символа.")
  if (!fb) {
    const app = initializeApp(config, "oldworld")
    fb = { auth: initializeAuth(app, { persistence: indexedDBLocalPersistence }), db: getFirestore(app) }
  }
  await fb.auth.authStateReady()
  if (!fb.auth.currentUser) await signInAnonymously(fb.auth)
  const digest = async (t) => crypto.subtle.digest("SHA-256", enc.encode(type + t + code))
  const path = hex(await digest("path")),
    key = await crypto.subtle.importKey("raw", await digest("key"), "AES-GCM", false, ["encrypt", "decrypt"])
  const base = doc(fb.db, "wfrp_v1", path),
    events = collection(base, "events"),
    author = fb.auth.currentUser.uid
  return {
    base,
    events,
    author,
    async send(ref, data) {
      const iv = bytes(12),
        input = enc.encode(JSON.stringify(data))
      if (input.length > 975000)
        throw Error("Файл слишком большой для облака. Уменьшите изображения или используйте JSON.")
      const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, input)
      await setDoc(ref, {
        cipher: Bytes.fromUint8Array(new Uint8Array(encrypted)),
        iv: Bytes.fromUint8Array(iv),
        time: serverTimestamp(),
        author,
      })
    },
    async read(snap) {
      if (!snap.exists()) throw Error("Копия не найдена. Проверьте код.")
      const { iv, cipher } = snap.data()
      const data = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv.toUint8Array() },
        key,
        cipher.toUint8Array(),
      )
      return JSON.parse(new TextDecoder().decode(data))
    },
  }
}
export function Community({ hero, p, patch, close, add, toast, kind, history, map, receiveMap }) {
  const pane = React.useRef(null),
    input = React.useRef(null),
    stick = React.useRef(true)
  const [mode, view] = useState("rooms"),
    [more, expand] = useState(""),
    [below, notify] = useState(false)
  const rooms = ["Группа", "Личный чат", "Вторая группа"]
  const saved = (r) => {
    try {
      return localStorage.getItem("wfrp.party." + r) || ""
    } catch {
      return ""
    }
  }

  const [room, roomSet] = useState("Группа"),
    [media, filter] = useState(false),
    [queryText, search] = useState("")
  const personal = kind === "cloud",
    slot = personal ? "wfrp.vault." + hero.id : "wfrp.party." + room
  const [code, setCode] = useState(() => {
      try {
        return localStorage.getItem(slot) || ""
      } catch {
        return ""
      }
    }),
    [status, msg] = useState(""),
    [list, show] = useState([]),
    [body, type] = useState(""),
    [ref, set] = useState(null),
    [busy, wait] = useState(false),
    [reply, quote] = useState(""),
    [idx, item] = useState(""),
    [pic, image] = useState("")
  function error(e) {
    msg(
      e.code?.includes("permission-denied")
        ? "Firestore отклонил запрос. Проверьте правила wfrp_v1 у владельца проекта."
        : e.code
          ? "Нет доступа к Firebase. Проверьте сеть и вход."
          : e.message || "Ошибка подключения",
    )
  }
  async function run(fn, secret = code, key = slot) {
    if (busy) return
    wait(true)
    msg("Подключение…")
    try {
      const c = ref || (await connect(secret, kind))
      await fn(c)
      try {
        localStorage.setItem(key, secret)
      } catch {}
    } catch (e) {
      error(e)
    } finally {
      wait(false)
    }
  }

  useEffect(() => {
    if (!ref) return
    let seq = 0,
      stopped = false
    const stop = onSnapshot(
      query(ref.events, orderBy("time", "desc"), limit(50)),
      { includeMetadataChanges: true },
      async (snap) => {
        const batch = ++seq
        const rows = await Promise.all(
          snap.docs.map(async (d) => {
            try {
              const data = d.data({ serverTimestamps: "estimate" })
              return {
                ...(await ref.read(d)),
                mine: data.author === ref.author,
                key: d.id,
                at: data.time?.toDate(),
                pending: d.metadata.hasPendingWrites,
              }
            } catch {
              return null
            }
          }),
        )
        if (stopped || seq !== batch) return
        show(rows.filter(Boolean).reverse())
        msg(snap.metadata.fromCache && !navigator.onLine ? "Нет сети. Ожидание подключения…" : "")
        if (!stick.current && snap.docChanges().some((x) => x.type === "added")) notify(true)
      },
      error,
    )
    return () => {
      stopped = true
      stop()
    }
  }, [ref])
  const bottom = () => {
    stick.current = true
    notify(false)
    if (pane.current) pane.current.scrollTop = pane.current.scrollHeight
  }
  React.useLayoutEffect(() => {
    if (stick.current) bottom()
  }, [list, more, mode])
  const send = (extra = {}) =>
    run(async (c) => {
      stick.current = true
      await c.send(doc(c.events), { name: hero.name, body, reply, pic, ...extra })
      type("")
      quote("")
      image("")
      expand("")
      msg("")
    })
  const change = (v) => {
    setCode(v.trim().toLowerCase())
    msg("")
  }
  const reset = () => {
    set(null)
    show([])
    search("")
    filter(false)
    expand("")
    type("")
    quote("")
    item("")
    image("")
    notify(false)
    stick.current = true
    msg("")
  }
  const enter = (secret, r) =>
    run(
      async (c) => {
        set(c)
        view("thread")
        msg("")
      },
      secret,
      "wfrp.party." + r,
    )
  function select(r, edit = false) {
    const secret = saved(r)
    reset()
    roomSet(r)
    setCode(secret)
    view("join")
    if (secret && !edit) enter(secret, r)
  }
  if (personal)
    return (
      <>
        <p className="hint">
          Сохраните секретный код отдельно. Он позволяет прочитать и заменить все редакции героя в облаке.
        </p>
        <Field
          disabled={busy}
          label={personal ? "Секретный код героя" : "Код группы"}
          value={code}
          onChange={change}
          maxLength={64}
          autoComplete="off"
        />
        <div className="wrap-buttons blockspace">
          {!ref && (
            <button className="btn ghost" onClick={() => change(hex(bytes(32)))}>
              Новый код
            </button>
          )}
          <button
            className="btn ghost"
            disabled={code.length !== 64}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code)
                msg("Код скопирован")
              } catch {
                msg("Скопируйте код из поля вручную")
              }
            }}
          >
            Копировать код
          </button>
          <button
            disabled={busy}
            className="btn primary"
            onClick={() =>
              run(async (c) => {
                await c.send(c.base, { format: "wfrp-sheet-1", character: hero })
                msg("Копия сохранена")
              })
            }
          >
            Сохранить
          </button>
          <button
            className="btn ghost"
            disabled={busy}
            onClick={() =>
              run(async (c) => {
                add(readCharacter(JSON.stringify(await c.read(await getDoc(c.base)))))
              })
            }
          >
            Восстановить как нового
          </button>
        </div>
        <p className="hint" role="status">
          {status}
        </p>
      </>
    )
  const rows = list.filter(
    (v) =>
      (!media || v.pic) &&
      (String(v.body) + String(v.name)).toLowerCase().includes(queryText.trim().toLowerCase()),
  )
  const back = () => {
    if (mode === "rooms") return close()
    if (busy) return
    reset()
    view("rooms")
  }
  const tools = (k) => {
    expand(more === k ? "" : k)
    search("")
    filter(false)
  }
  return (
    <Modal title={mode === "rooms" ? "Сообщения" : room} close={close} skin="messenger" wide>
      {mode === "rooms" ? (
        <div className="rooms">
          <h3>Беседы</h3>
          {rooms.map((r, i) => {
            const Icon = i === 1 ? UserRound : UsersRound
            return (
              <div key={r} className="roomrow">
                <button className="room-open" onClick={() => select(r)}>
                  <i>
                    <Icon size={23} />
                  </i>
                  <span>
                    {r}
                    <small>
                      {saved(r)
                        ? "Открыть переписку"
                        : i === 1
                          ? "Создать диалог по коду"
                          : "Создать группу или присоединиться"}
                    </small>
                  </span>
                  <ChevronRight size={17} />
                </button>
                {saved(r) && (
                  <button
                    aria-label={"Изменить код · " + r}
                    className="icon-btn"
                    onClick={() => select(r, true)}
                  >
                    <KeyRound size={18} />
                  </button>
                )}
              </div>
            )
          })}
          <p className="hint">
            Сообщения отправляются от имени героя <b>{hero.name}</b>. Доступ к беседе есть у всех, кто знает
            её код.
          </p>
        </div>
      ) : (
        <>
          <div className="chatbar">
            <button className="add-link" disabled={busy} onClick={back}>
              <ArrowLeft size={17} />
              Беседы
            </button>
            {ref && (
              <>
                <span className="grow" />
                <button className="icon-btn" aria-label="Поиск по чату" onClick={() => tools("search")}>
                  <Search size={19} />
                </button>
                <button className="icon-btn" aria-label="Код приглашения" onClick={() => tools("code")}>
                  <KeyRound size={19} />
                </button>
              </>
            )}
          </div>
          {!ref ? (
            <div className="rooms">
              <h3>{room === "Личный чат" ? "Личная переписка" : "Приглашение в группу"}</h3>
              <p className="hint">
                Вставьте код от другого игрока или создайте новый и передайте его участникам. Сохраняется
                после открытия беседы.
              </p>
              <Field
                label="Код группы"
                value={code}
                disabled={busy}
                onChange={change}
                maxLength={70}
                autoComplete="off"
              />
              <div className="wrap-buttons blockspace">
                <button className="btn ghost" disabled={busy} onClick={() => change(hex(bytes(32)))}>
                  Новый код
                </button>
                <button
                  className="btn primary"
                  disabled={busy || code.length !== 64}
                  onClick={() => enter(code, room)}
                >
                  Открыть чат
                </button>
              </div>
            </div>
          ) : (
            <>
              {more === "code" && (
                <div className="chat-extra">
                  <Field
                    label="Код приглашения"
                    readOnly
                    value={code}
                    onChange={() => {}}
                    onFocus={(ev) => ev.target.select()}
                  />
                  <button
                    className="under"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(code)
                        msg("Код скопирован")
                      } catch {
                        msg("Выделите код и скопируйте вручную")
                      }
                    }}
                  >
                    Копировать код
                  </button>
                </div>
              )}
              {more === "search" && (
                <div className="chat-extra row">
                  <Field label="Поиск" value={queryText} onChange={search} />
                  <button className="btn ghost" onClick={() => filter(!media)}>
                    {media ? "Все сообщения" : "Медиатека"}
                  </button>
                </div>
              )}
              <div
                className="thread"
                role="log"
                ref={pane}
                onScroll={(ev) => {
                  const el = ev.currentTarget
                  stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
                  if (stick.current) notify(false)
                }}
              >
                {!rows.length && (
                  <p className="hint">
                    {list.length
                      ? "Нет совпадений"
                      : "Начните разговор. Код приглашения доступен по значку ключа."}
                  </p>
                )}
                {rows.map((v, i) => (
                  <React.Fragment key={v.key}>
                    {v.at?.toDateString() !== rows[i - 1]?.at?.toDateString() && (
                      <div className="day">
                        {v.at?.toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}
                      </div>
                    )}
                    <div className={"message " + (v.mine ? "mine" : "theirs")}>
                      <b>{String(v.name)}</b>
                      {v.reply && <small>{String(v.reply)}</small>}
                      <p>{String(v.body || "")}</p>
                      {/^data:image\/jpeg;base64,/.test(v.pic) && <img src={v.pic} alt="Вложение" />}
                      {typeof v.pic === "string" && v.pic.startsWith("data:audio/") && (
                        <audio controls src={v.pic} />
                      )}
                      {typeof v.pic === "string" && v.pic.startsWith("data:video/") && (
                        <video controls src={v.pic} />
                      )}
                      {Array.isArray(v.pins) && /^data:image\/jpeg;base64,/.test(v.pic) && (
                        <button
                          className="btn ghost"
                          onClick={async () => {
                            if (map && !confirm("Заменить местную карту?")) return
                            try {
                              await receiveMap({
                                img: v.pic,
                                pins: v.pins
                                  .filter((x) => x && Number.isFinite(x.x) && Number.isFinite(x.y))
                                  .map((x) => ({ id: uid(), label: String(x.label), x: x.x, y: x.y })),
                              })
                              msg("Карта открыта в инструментах")
                            } catch {
                              msg("Не удалось сохранить карту")
                            }
                          }}
                        >
                          Сохранить карту с метками
                        </button>
                      )}
                      {v.gear && (
                        <button
                          className="btn ghost"
                          onClick={() => {
                            patch({
                              gear: [
                                {
                                  id: uid(),
                                  name: String(v.gear.name),
                                  value: String(v.gear.value),
                                  note: String(v.gear.note),
                                },
                                ...p.gear,
                              ],
                            })
                            msg("Копия в снаряжении")
                          }}
                        >
                          Взять копию · {String(v.gear.name)}
                        </button>
                      )}

                      <div className="msg-actions">
                        <time>
                          {v.pending
                            ? "Отправляется…"
                            : v.at?.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
                        </time>
                        <button
                          aria-label="Ответить"
                          onClick={() => {
                            quote((v.name + " · " + (v.body || "Вложение")).slice(0, 100))
                            input.current.focus()
                          }}
                        >
                          <Reply size={16} />
                        </button>
                        {v.mine && (
                          <button
                            aria-label="Удалить сообщение"
                            disabled={busy}
                            onClick={() => {
                              if (confirm("Удалить сообщение для всех?"))
                                run(async (c) => {
                                  await deleteDoc(doc(c.events, v.key))
                                  msg("")
                                })
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </React.Fragment>
                ))}
              </div>
              {below && (
                <button className="add-link" onClick={bottom}>
                  <ArrowDown size={16} />К новым сообщениям
                </button>
              )}
              {more === "add" && (
                <div className="chat-extra">
                  <div className="wrap-buttons">
                    <label className="btn ghost upload">
                      Фото, видео или аудио
                      <input
                        type="file"
                        accept="image/*,audio/*,video/*"
                        onChange={async (ev) => {
                          try {
                            const f = ev.target.files[0]
                            if (/^(audio|video)\//.test(f.type)) {
                              if (f.size > 650000) return msg("Для аудио и видео предел 650 КБ")
                              const reader = new FileReader()
                              reader.onload = () => image(reader.result)
                              reader.readAsDataURL(f)
                            } else image(await resize(f, 850))
                          } catch {
                            msg("Не удалось открыть файл")
                          }
                        }}
                      />
                    </label>
                    {pic && <button onClick={() => image("")}>× Убрать вложение</button>}
                    {history?.length > 0 && (
                      <button
                        className="btn ghost"
                        disabled={busy}
                        onClick={() =>
                          send({ body: [history[0].title, history[0].big, history[0].note].join(" · ") })
                        }
                      >
                        Отправить бросок
                      </button>
                    )}
                    {map && (
                      <button
                        className="btn ghost"
                        disabled={busy}
                        onClick={() => send({ pic: map.img, pins: map.pins, body: body || "Карта группы" })}
                      >
                        Отправить карту
                      </button>
                    )}
                  </div>
                  {p.gear.length > 0 && (
                    <div className="row">
                      <Field
                        label="Предмет"
                        choices={[["", "Выберите предмет"], ...p.gear.map((v, i) => [String(i), v.name])]}
                        value={idx}
                        onChange={item}
                      />
                      <button
                        className="btn ghost"
                        disabled={busy || !p.gear[idx]}
                        onClick={() => send({ gear: p.gear[idx] })}
                      >
                        Поделиться копией
                      </button>
                    </div>
                  )}
                </div>
              )}
              {reply && (
                <button className="quote" onClick={() => quote("")}>
                  × {reply}
                </button>
              )}
              {pic && (
                <button className="quote" onClick={() => image("")}>
                  × Вложение добавлено
                </button>
              )}
              <div className="compose">
                <button className="icon-btn" aria-label="Прикрепить" onClick={() => tools("add")}>
                  <Paperclip size={21} />
                </button>
                <textarea
                  disabled={busy}
                  aria-label="Сообщение"
                  ref={input}
                  placeholder="Сообщение…"
                  value={body}
                  rows={1}
                  maxLength={1800}
                  onChange={(ev) => type(ev.target.value)}
                  onKeyDown={(ev) => {
                    if (
                      ev.key === "Enter" &&
                      !ev.shiftKey &&
                      !ev.nativeEvent.isComposing &&
                      matchMedia("(pointer:fine)").matches
                    ) {
                      ev.preventDefault()
                      if (body.trim() || pic) send()
                    }
                  }}
                />
                <button
                  className="btn primary"
                  aria-label="Отправить"
                  disabled={busy || (!body.trim() && !pic)}
                  onClick={() => send()}
                >
                  <Send size={19} />
                </button>
              </div>
            </>
          )}
          {status && (
            <small role="status" className="chat-status">
              {status}
            </small>
          )}
        </>
      )}
    </Modal>
  )
}
export async function resize(file, size) {
  const bitmap = await createImageBitmap(file),
    ratio = Math.min(1, size / Math.max(bitmap.width, bitmap.height)),
    canvas = document.createElement("canvas")
  canvas.width = bitmap.width * ratio
  canvas.height = bitmap.height * ratio
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL("image/jpeg", 0.72)
}
