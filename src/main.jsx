import { PhoneHeader, PhoneProfile, PhoneWounds, labels, usePhone } from "./phone"
import { Table4 } from "./table4"
import { Attack } from "./battle4"
import { Builder, Library } from "./forge"
import { Kit, Look, Backups, defaults, useLook, snapshot, file, tone } from "./tools"
import { Community } from "./cloud"
import { MessageCircle } from "lucide-react"
import React, { useEffect, useState, useRef } from "react"
import { createRoot } from "react-dom/client"
import {
  UsersRound,
  ChevronDown,
  Settings,
  ShieldHalf,
  Swords,
  Backpack,
  Feather,
  BookOpen,
  ScrollText,
  Award,
  Pencil,
  Medal,
  Plus,
  Trash2,
  Check,
  Crown,
  CheckCheck,
  Copy,
  Sparkles,
  BookOpenText,
} from "lucide-react"
import {
  Overview,
  Skills,
  Items,
  Battle,
  Gear,
  Notes,
  Note,
  ConditionForm,
  ItemForm,
  Printable,
} from "./pages"
import {
  Gold,
  Die,
  IconBtn,
  Modal,
  Identity,
  ResourceEditor,
  StatsEditor,
  SettingsPanel,
  Portrait,
} from "./ui"
import { Dice } from "./dice"
import { character, eds, preparePage, stat, format, uid } from "./data"
const sections = [
  ["Обзор", ShieldHalf],
  ["Навыки", ScrollText],
  ["Таланты", Award],
  ["Бой", Swords],
  ["Снаряжение", Backpack],
  ["Магия", BookOpen],
  ["Заметки", Feather],
]
const dbname = "old-world-sheets.v1"
const initial = () => {
  try {
    const raw = window.Sheet ? window.Sheet.read() : localStorage.getItem(dbname)
    if (raw) {
      const data = JSON.parse(raw)
      if (data.heroes?.length && data.heroes.some((h) => h.id === data.active)) return data
    }
  } catch {}
  const h = character("4", true)
  return { active: h.id, heroes: [h] }
}
const json = (c) => JSON.stringify({ format: "wfrp-sheet-1", character: c }, null, 2)
const download = (c) => {
  if (window.Sheet) return window.Sheet.saveFile(json(c))
  const b = new Blob([json(c)], { type: "application/json" }),
    a = document.createElement("a")
  a.href = URL.createObjectURL(b)
  a.download = "WFRP - " + c.name + ".json"
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}
function App() {
  const [db, update] = useState(initial),
    [failed, fail] = useState(false),
    [tab, show] = useState(0),
    [modal, setModal] = useState(null),
    [history, record] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("wfrp-dice")) || {}
      } catch {
        return {}
      }
    }),
    [notice, say] = useState("")
  const hero = db.heroes.find((c) => c.id === db.active),
    e = hero.ed,
    p = hero.pages[e],
    hk = hero.id + e
  const timer = useRef(null),
    touch = useRef(null)
  const [o, setO] = useState(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem("wfrp-look")) }
    } catch {
      return defaults
    }
  })
  const [map, setMap] = useState(null)
  const phone = usePhone(o)
  const filters = useRef(new Map())
  useLook(o)
  useEffect(() => {
    try {
      localStorage.setItem("wfrp-look", JSON.stringify(o))
    } catch {}
  }, [o])
  useEffect(() => {
    let active = true
    setMap(null)
    file("map" + hk)
      .then((m) => {
        if (active) setMap(m)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [hk])
  useEffect(() => {
    try {
      localStorage.setItem("wfrp-dice", JSON.stringify(history))
    } catch {}
  }, [history])
  const latest = useRef(hero)
  latest.current = hero
  useEffect(() => {
    if (!o.backup) return
    let prior
    const id = setInterval(() => {
      if (latest.current !== prior) {
        prior = latest.current
        snapshot(prior).catch(() => {})
      }
    }, 600000)
    return () => clearInterval(id)
  }, [o.backup])
  useEffect(() => {
    if (window.Sheet)
      window.sheetBack = () => {
        if (modal) setModal(null)
        else if (tab) navigate(0)
        else return false
        return true
      }
  }, [modal, tab, hk, phone])

  useEffect(() => {
    try {
      if (window.Sheet) {
        if (!window.Sheet.store(JSON.stringify(db))) throw Error()
      } else localStorage.setItem(dbname, JSON.stringify(db))
      fail(false)
    } catch {
      fail(true)
    }
  }, [db])
  const toast = (t) => {
    say(t)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => say(""), 2200)
  }
  const open = (kind, data) => setModal({ kind, data }),
    close = () => setModal(null)
  const replace = (c) => update((d) => ({ ...d, heroes: d.heroes.map((x) => (x.id === c.id ? c : x)) }))
  const patch = (data) => replace({ ...hero, pages: { ...hero.pages, [e]: { ...p, ...data } } })
  const home = () => {
    show(0)
    close()
    window.scrollTo(0, 0)
  }
  const add = (c) => {
    update({ active: c.id, heroes: [...db.heroes, c] })
    home()
    toast("Персонаж добавлен")
  }
  const saveIdentity = (f) => {
    const { name, species, portrait, place, age, appearance, career, group, status, origin, ed } = f
    const base = modal.kind === "create" ? character(ed) : hero
    const info = {
      ...base,
      name: name.trim(),
      species,
      portrait,
      age,
      place,
      appearance,
      ed,
      pages: {
        ...base.pages,
        [ed]: {
          ...base.pages[ed],
          career,
          origin,
          status,
          group,
          level: +f.level,
          xp: +f.xp,
          spent: +f.spent,
        },
      },
    }
    if (modal.kind === "create") return add(info)
    replace(info)
    close()
    toast("Изменения сохранены")
  }
  const change = (ed) => {
    if (ed === e) return close()
    replace({ ...hero, ed, pages: { ...hero.pages, [ed]: preparePage(hero, ed) } })
    home()
    toast("Открыт лист · " + eds[ed][1])
  }
  const ctx = {
      phone,
      filters,
      e,
      p,
      patch,
      open,
      close,
      hero,
      add,
      toast,
      hk,
      o,
      map,
      setMap,
      history: history[hk] || [],
    },
    m = modal?.kind
  const positions = useRef({})
  const navigate = (i) => {
    if (phone) {
      positions.current[hk + ":" + tab] = window.scrollY
      const next = i === tab ? 0 : positions.current[hk + ":" + i] || 0
      requestAnimationFrame(() => window.scrollTo({ top: next, behavior: "instant" }))
    }
    show(i)
  }
  const log = (result) => {
    if (o.sound) tone(o)
    if (o.vibrate) navigator.vibrate?.(40)
    record((prev) => ({ ...prev, [hk]: [result, ...(prev[hk] || [])].slice(0, 40) }))
  }
  return (
    <>
      <div
        className={
          phone ? "app phone " + (o.phone === "paper" && o.theme === "classic" ? "paper" : "") : "app"
        }
      >
        {phone ? (
          <PhoneHeader key={hk} {...ctx} />
        ) : (
          <header>
            <div className="wrap header-inner">
              <div className="brand">
                <Gold id={15} size={65} />
                <div>
                  WARHAMMER<small>FANTASY ROLEPLAY</small>
                </div>
              </div>
              <span className="sep" />
              <button
                type="button"
                className="textbtn heroes-btn"
                onClick={() => open("heroes")}
                title="Персонажи"
              >
                <UsersRound size={20} />
                <span>Персонажи</span>
                <ChevronDown size={15} />
              </button>
              <div className="push" />
              <div className="edition textbtn" title="Редакция игры">
                <BookOpenText size={18} />
                <span>{eds[e][0]}</span>
                <b className="compact">{e === "ow" ? "TOW" : e + "e"}</b>
              </div>
              <span className="sep right-sep" />
              <button
                type="button"
                className="btn primary throw"
                onClick={() => open("dice")}
                aria-label="Бросить кубики"
              >
                <Die size={22} />
                <span>Бросить кубики</span>
              </button>
              <IconBtn title="Чат" onClick={() => open("party")}>
                <MessageCircle size={23} />
              </IconBtn>
              <IconBtn title="Настройки" onClick={() => open("settings")}>
                <Settings size={23} />
              </IconBtn>
            </div>
          </header>
        )}
        {failed && (
          <div className="error">
            Не удалось сохранить данные на устройстве.{" "}
            <button onClick={() => download(hero)}>Скачать копию героя</button>
          </div>
        )}
        {!phone && (
          <div className="banner">
            <div className="landscape art" />
            <div className="wrap hero">
              <button className="frame" onClick={() => open("edit")} aria-label="Изменить портрет">
                <div className="frame-base">
                  <Portrait value={hero.portrait} />
                </div>
                <i />
                <i />
                <i />
                <i />
                <div className="orn">
                  <span />
                </div>
              </button>
              <div className="bio">
                <div className="name-line">
                  <h1 className={hero.name.length > 22 ? "long" : ""}>{hero.name}</h1>
                  <IconBtn title="Изменить персонажа" onClick={() => open("edit")}>
                    <Pencil size={18} />
                  </IconBtn>
                </div>
                <div className="origin">
                  <span>{hero.species || "Народ не указан"}</span>
                  <i className="rhomb" />
                  <span>{p.career || "Без карьеры"}</span>
                </div>
                <div className="bio-stats">
                  <button onClick={() => open("edit")}>
                    <Crown />
                    <span>{p.status || "Статус"}</span>
                  </button>
                  <span className="sep" />
                  <button onClick={() => open("edit")}>
                    <Medal />
                    <span>{p.level}-я ступень</span>
                  </button>
                  <span className="sep" />
                  <button
                    onClick={() => open("kit", "Развитие")}
                    title={"Опыт — доступно " + p.xp + ", потрачено " + p.spent}
                  >
                    <Sparkles />
                    <span>
                      {format(p.xp)} <em>/ {format(p.xp + p.spent)} ОП</em>
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        <nav>
          <div className="wrap tabs" role="navigation" aria-label="Разделы листа">
            {o.tabs.map((i) => {
              const [t, Icon] = sections[i]
              return (
                <button
                  type="button"
                  aria-current={tab === i ? "page" : undefined}
                  className={tab === i ? "current" : ""}
                  key={t}
                  aria-label={t}
                  onClick={(ev) => {
                    navigate(i)
                    if (!phone && innerWidth < 900)
                      ev.currentTarget.scrollIntoView({
                        block: "nearest",
                        inline: "center",
                        behavior: "smooth",
                      })
                  }}
                >
                  <Icon size={20} />
                  {phone ? labels[i] : t}
                </button>
              )
            })}
          </div>
        </nav>
        <main
          className="wrap"
          key={tab + hk}
          onTouchStart={(ev) => {
            touch.current =
              o.swipe && ev.touches.length === 1 && !ev.target.closest("input,textarea,select")
                ? ev.touches[0]
                : null
          }}
          onTouchEnd={(ev) => {
            const a = touch.current,
              b = ev.changedTouches[0]
            touch.current = null
            if (!a || Math.abs(a.clientY - b.clientY) > 45 || Math.abs(a.clientX - b.clientX) < 85) return
            document
              .querySelectorAll(".tabs button")
              [o.tabs.indexOf(tab) + (a.clientX > b.clientX ? 1 : -1)]?.click()
          }}
        >
          {tab === 0 ? (
            <>
              {phone && <PhoneProfile {...ctx} />}
              <Overview {...ctx} />
              {o.merge && (
                <div className="blockspace">
                  <Skills {...ctx} />
                </div>
              )}
            </>
          ) : tab === 1 ? (
            <Skills {...ctx} />
          ) : tab === 2 ? (
            <Items kind="talents" {...ctx} />
          ) : tab === 3 ? (
            <Battle {...ctx} />
          ) : tab === 4 ? (
            <Gear {...ctx} />
          ) : tab === 5 ? (
            <div className="columns">
              <Items kind="spells" {...ctx} />
              <div>
                <Note name="Магическая традиция" {...ctx} />
                {e === "4" && (
                  <button className="btn ghost full blockspace" onClick={() => open("table", 5)}>
                    Отдача и божественный гнев
                  </button>
                )}
              </div>
            </div>
          ) : (
            <Notes {...ctx} />
          )}
        </main>
        <footer className="wrap">
          <span>
            <CheckCheck size={16} />
            {failed ? "Изменения не сохранены" : "Сохранено на устройстве"}
          </span>
          <i className="rule" />
          {!window.Sheet && location.protocol !== "file:" && (
            <a href="./WFRP.html" download="WFRP.html">
              Скачать приложение
            </a>
          )}
          <span>{eds[e][1]} · 1.4.0</span>
        </footer>
      </div>
      {notice && (
        <div className="toast" role="status">
          <Check size={17} />
          {notice}
        </div>
      )}
      {m === "heroes" && (
        <Modal title="Персонажи" close={close}>
          <div className="heroes">
            {db.heroes.map((c) => (
              <div key={c.id} className={"row" + (c.id === hero.id ? " chosen" : "")}>
                <button
                  className="select-hero"
                  onClick={() => {
                    update({ ...db, active: c.id })
                    home()
                  }}
                >
                  <Portrait value={c.portrait} />
                  <span>
                    {c.name}
                    <small>
                      {eds[c.ed][1]} · {c.pages[c.ed].career || "Без карьеры"}
                    </small>
                  </span>
                  {hero.id === c.id && <Check size={17} />}
                </button>
                <IconBtn
                  title={"Создать копию «" + c.name + "»"}
                  onClick={() => add({ ...c, id: uid(), name: c.name.slice(0, 43) + " (копия)" })}
                >
                  <Copy size={17} />
                </IconBtn>
                <IconBtn title={"Удалить «" + c.name + "»"} onClick={() => open("delete", c)}>
                  <Trash2 size={17} />
                </IconBtn>
              </div>
            ))}
          </div>
          <button className="btn primary full" onClick={() => open("builder")}>
            Конструктор героя
          </button>
          <button className="btn ghost full blockspace" onClick={() => open("create")}>
            <Plus size={18} />
            Создать персонажа
          </button>
        </Modal>
      )}
      {m === "delete" && (
        <Modal title="Удалить персонажа?" close={close}>
          <p>«{modal.data.name}» и его листы во всех редакциях будут удалены с этого устройства.</p>
          <div className="actions">
            <button className="btn ghost" onClick={() => open("heroes")}>
              Отмена
            </button>
            <button
              className="btn primary"
              onClick={() => {
                if (o.backup) snapshot(modal.data).catch(() => {})
                const heroes = db.heroes.filter((c) => c.id !== modal.data.id)
                if (heroes.length) {
                  update({ active: db.active === modal.data.id ? heroes[0].id : db.active, heroes })
                  home()
                } else {
                  const h = { ...character(e), name: "Новый герой" }
                  update({ active: h.id, heroes: [h] })
                  home()
                  open("edit")
                }
              }}
            >
              Удалить
            </button>
          </div>
        </Modal>
      )}
      {(m === "edit" || m === "create") && (
        <Identity
          close={close}
          create={m === "create"}
          hero={m === "create" ? character(e) : hero}
          save={saveIdentity}
        />
      )}
      {m === "builder" && <Builder {...ctx} />}
      {m === "library" && <Library {...ctx} kind={modal.data} />}
      {m === "kit" && <Kit {...ctx} start={modal.data} />}
      {m === "party" && (
        <Community
          {...ctx}
          kind={m}
          receiveMap={async (v) => {
            await file("map" + hk, v)
            setMap(v)
          }}
        />
      )}
      {m === "settings" && (
        <SettingsPanel
          tools={<Kit {...ctx} inline />}
          display={<Look sections={sections} o={o} set={setO} pane="screen" />}
          layout={<Look sections={sections} o={o} set={setO} pane="layout" />}
          backups={<Backups {...ctx} />}
          vault={<Community {...ctx} kind="cloud" />}
          e={e}
          close={close}
          change={change}
          load={add}
          download={() => download(hero)}
          print={() => {
            close()
            setTimeout(() => (window.Sheet ? window.Sheet.printPage() : window.print()), 120)
          }}
        />
      )}
      {m === "stats" && (
        <StatsEditor
          {...ctx}
          save={(stats) => {
            let d = { stats }
            if (e === "1") {
              d.max = stat(d, "W")
              d.hp = p.hp === p.max ? d.max : Math.min(d.max, p.hp)
            }
            patch(d)
            close()
          }}
        />
      )}
      {m === "wounds" && <PhoneWounds {...ctx} />}
      {(m === "resources" || m === "extra") && (
        <ResourceEditor
          {...ctx}
          extra={m === "extra"}
          save={(data) => {
            patch(data)
            close()
          }}
        />
      )}
      {m === "table" && e === "4" && <Table4 {...ctx} log={log} initial={modal.data} />}
      {m === "attack" && e === "4" && <Attack {...ctx} log={log} initial={modal.data} />}
      {m === "dice" && (
        <Dice
          e={e}
          close={close}
          check={
            modal.data && {
              ...modal.data,
              mod:
                modal.data.mod ??
                (o.auto && o.effects
                  ? (p.effects || []).reduce((a, v) => a + (v.on && v.kind === "bonus" ? v.value : 0), 0)
                  : 0),
            }
          }
          history={history[hk] || []}
          log={log}
        />
      )}
      {m === "item" && <ItemForm {...ctx} info={modal.data} />}
      {m === "condition" && <ConditionForm {...ctx} />}
      <Printable e={e} p={p} hero={hero} />
    </>
  )
}
createRoot(document.getElementById("root")).render(<App />)
