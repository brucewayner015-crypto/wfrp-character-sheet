import React, { useEffect, useState } from "react"
import { initializeApp } from "firebase/app"
import { initializeAuth, indexedDBLocalPersistence, signInAnonymously } from "firebase/auth"
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  Bytes,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore/lite"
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
  const generation = React.useRef(0)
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
  async function run(fn) {
    if (busy) return
    wait(true)
    msg("Подключение…")
    try {
      const c = ref || (await connect(code, kind))
      await fn(c)
      try {
        localStorage.setItem(slot, code)
      } catch {}
    } catch (e) {
      error(e)
    } finally {
      wait(false)
    }
  }
  async function refresh(c, check = false) {
    const current = generation.current
    if (check && c.head) {
      const head = await getDocs(query(c.events, orderBy("time", "desc"), limit(1)))
      if (head.docs[0]?.id === c.head) return
    }
    const snap = await getDocs(query(c.events, orderBy("time", "desc"), limit(50)))
    c.head = snap.docs[0]?.id
    const data = await Promise.all(
      snap.docs.map(async (d) => {
        try {
          return { ...(await c.read(d)), mine: d.data().author === c.author, key: d.id }
        } catch {
          return null
        }
      }),
    )
    if (current !== generation.current) return
    show(data.filter(Boolean))
    msg("Обновлено в " + new Date().toLocaleTimeString("ru-RU"))
  }
  useEffect(() => {
    if (!ref) return
    const t = setInterval(() => {
      if (!document.hidden && !busy) refresh(ref, true).catch(error)
    }, 30000)
    return () => clearInterval(t)
  }, [ref, busy])
  const send = (extra = {}) =>
    run(async (c) => {
      await c.send(doc(c.events), { name: hero.name, body, reply, pic, ...extra })
      type("")
      quote("")
      image("")
      await refresh(c)
    })
  const change = (v) => {
    generation.current++
    quote("")
    type("")
    image("")
    item("")
    setCode(v.trim().toLowerCase())
    set(null)
    show([])
    msg("")
  }
  return (
    <Modal title={personal ? "Личная копия" : "Группа и чат"} close={close} wide>
      <p className="hint">
        {personal
          ? "Сохраните все редакции одного героя. Новый снимок заменяет предыдущий по этому коду. Сохраните код в надёжном месте — с ним можно прочитать и заменить копию."
          : "Пригласите игроков по общему коду. Участники видят сообщения и вложения. Сообщения хранятся в Firebase, обновляются каждые 30 секунд при открытом чате."}
      </p>
      {!personal && (
        <div className="seg">
          {["Группа", "Личный чат", "Вторая группа"].map((s) => (
            <button
              key={s}
              disabled={busy}
              className={room === s ? "active" : ""}
              onClick={() => {
                roomSet(s)
                change(localStorage.getItem("wfrp.party." + s) || "")
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {!personal && room === "Личный чат" && (
        <p className="hint">
          Для диалога создайте отдельный код и передайте только собеседнику. Войти может каждый, у кого есть
          этот код.
        </p>
      )}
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
        {personal ? (
          <>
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
          </>
        ) : (
          <button
            className="btn primary"
            disabled={busy}
            onClick={() =>
              run(async (c) => {
                await refresh(c)
                set(c)
              })
            }
          >
            {ref ? "Обновить" : "Открыть чат"}
          </button>
        )}
      </div>
      <p className="hint" role="status">
        {status}
      </p>
      {ref && (
        <>
          {reply && (
            <button className="under" onClick={() => quote("")}>
              × {reply}
            </button>
          )}
          <Field label="Сообщение" multi value={body} onChange={type} maxLength={1800} />
          <div className="wrap-buttons blockspace">
            <button className="btn primary" disabled={busy || (!body.trim() && !pic)} onClick={() => send()}>
              Отправить
            </button>
            <label className="btn ghost upload">
              Вложение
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
          {!list.length && <p className="hint">В этой группе пока нет сообщений.</p>}
          <div className="row">
            <Field label="Поиск по чату" value={queryText} onChange={search} />
            <button className="btn ghost" onClick={() => filter(!media)}>
              {media ? "Все сообщения" : "Медиатека"}
            </button>
          </div>
          {list
            .filter(
              (v) =>
                (!media || v.pic) &&
                (String(v.body) + String(v.name)).toLowerCase().includes(queryText.toLowerCase()),
            )
            .map((v) => (
              <div key={v.key} className="message">
                <b>{String(v.name)}</b>
                {v.reply && <small>↳ {String(v.reply)}</small>}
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
                <div className="wrap-buttons">
                  <button className="under" onClick={() => quote((v.name + " · " + v.body).slice(0, 100))}>
                    Ответить
                  </button>
                  {v.mine && (
                    <button
                      className="under"
                      onClick={() =>
                        run(async (c) => {
                          await deleteDoc(doc(c.events, v.key))
                          await refresh(c)
                        })
                      }
                    >
                      Удалить
                    </button>
                  )}
                </div>
              </div>
            ))}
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
