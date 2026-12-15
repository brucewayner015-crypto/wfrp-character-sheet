import { Growth4 } from "./growth4"
import React, { useEffect, useState } from "react"
import { Modal, Field, Step, Panel } from "./ui"
import { attrs, keys, uid, num, stat, readCharacter } from "./data"
import { resize } from "./cloud"
const colors = {
  classic: ["#dbba7a", "#1b1918", "#efe8d8", "#84231f"],
  forest: ["#a4d3a1", "#14231f", "#e3efdf", "#23593e"],
  night: ["#b8c5ff", "#191e31", "#e5ebff", "#3e4886"],
  wine: ["#ecafab", "#2c1923", "#ffddd4", "#932344"],
}
export const defaults = {
  tabs: [0, 1, 3, 4, 5, 2, 6],
  phone: "paper",
  rich: true,
  groups: true,
  theme: "classic",
  shape: "5px",
  font: "Display",
  bodyFont: "Golos",
  scale: 100,
  fontScale: 100,
  volume: 35,
  auto: true,
  swipe: true,
  icons: true,
  two: true,
  gear: true,
  effects: true,
  backup: true,
  colors: colors.classic,
}
const switches = {
  groups: "Группы и поиск в списках",
  rich: "Форматирование заметок",
  allFont: "Шрифт во всём листе",
  icons: "Значки вкладок",
  two: "Два столбца навыков",
  merge: "Навыки в обзоре",
  compact: "Компактные списки",
  smallNotes: "Компактные заметки",
  swipe: "Смена вкладок свайпом",
  gear: "Ячейки экипировки",
  effects: "Эффекты и поправки",
  auto: "Бонусы эффектов в проверках",
  sound: "Звуки бросков",
  vibrate: "Вибрация при броске",
  backup: "Автокопии каждые 10 минут",
  lock: "Заблокировать быстрые счётчики",
}
export function useLook(o) {
  useEffect(() => {
    const root = document.documentElement
    for (const [k, v] of Object.entries(switches)) root.classList.toggle("opt-" + k, !!o[k])
    root.classList.toggle("large-type", o.fontScale * o.scale > 11400)
    root.classList.toggle("tinted", o.theme !== "classic")
    ;["accent", "tile", "ink", "ruby"].forEach((key, i) => root.style.setProperty("--" + key, o.colors[i]))
    root.style.setProperty("--r", o.shape)
    root.style.setProperty("--display", o.font + ",Georgia,serif")
    root.style.setProperty("--body-font", (o.allFont ? o.font : o.bodyFont) + ",system-ui,sans-serif")
    root.style.setProperty("--size", o.fontScale / 100)
    root.style.setProperty("--scale", o.scale / 100)
  }, [o])
}
export function Look({ o, set, sections, pane }) {
  const move = (i, d) => {
    const tabs = [...o.tabs]
    ;[tabs[i], tabs[i + d]] = [tabs[i + d], tabs[i]]
    set({ ...o, tabs })
  }
  const field = (k) => ({ value: o[k], onChange: (v) => set({ ...o, [k]: v }) })
  const [status, msg] = useState("")
  return (
    <>
      {pane === "screen" ? (
        <>
          <Field
            label="Вид на телефоне"
            choices={[
              ["paper", "Компактный · пергамент"],
              ["dark", "Компактный · тёмный"],
              ["classic", "Прежний · с обложкой"],
            ]}
            {...field("phone")}
          />
          <p className="hint">
            Компактный вид закрепляет вкладки снизу, а раны и кубики сверху. Цветная тема заменяет пергамент.
          </p>
          <div className="font-demo">
            <strong>Старый Свет</strong>
            <span>Внимательность · 42</span>
            <small>Проверка навыка, бросок d100</small>
          </div>
          <div className="form-grid">
            {["font", "bodyFont"].map((key, i) => (
              <Field
                key={key}
                label={i ? "Основной текст" : "Заголовки"}
                choices={[
                  ["Display", "Гарамонд"],
                  ["Alegreya", "Алегрея"],
                  ["Golos", "Голос"],
                  ["Georgia", "Georgia"],
                  ["system-ui", "Системный"],
                ]}
                value={i && o.allFont ? o.font : o[key]}
                onChange={(v) => set({ ...o, [key]: v, allFont: false })}
              />
            ))}
          </div>
          {[
            ["fontScale", "Размер текста", 85, 140],
            ["scale", "Масштаб интерфейса", 80, 120],
          ].map(([k, label, min, max]) => (
            <div key={k} className="slider-line">
              <label htmlFor={k}>{label}</label>
              <b>{o[k]}%</b>
              <input
                type="range"
                id={k}
                value={o[k]}
                min={min}
                max={max}
                step="5"
                onChange={(ev) => set({ ...o, [k]: +ev.target.value })}
              />
            </div>
          ))}
          <button
            className="add-link"
            onClick={() =>
              set({ ...o, fontScale: 100, scale: 100, font: "Display", bodyFont: "Golos", allFont: false })
            }
          >
            Вернуть исходный размер и шрифты
          </button>
          <div className="switches">
            <label>
              <input
                type="checkbox"
                checked={!!o.allFont}
                onChange={() => set({ ...o, allFont: !o.allFont })}
              />
              Шрифт заголовков для всего листа
            </label>
          </div>
          <p className="hint">Изменения видны сразу и сохраняются на этом устройстве.</p>
          <div className="form-grid">
            <Field
              label="Тема"
              choices={[
                ["classic", "Старый Свет"],
                ["forest", "Лес"],
                ["wine", "Бургундия"],
                ["night", "Лунная ночь"],
                ["custom", "Своя палитра"],
              ]}
              value={o.theme}
              onChange={(v) => set({ ...o, theme: v, colors: colors[v] || o.colors })}
            />
            <Field
              label="Кнопки и рамки"
              choices={[
                ["0px", "Прямые"],
                ["5px", "Классика"],
                ["16px", "Скруглённые"],
              ]}
              {...field("shape")}
            />
            {o.theme === "custom" &&
              ["Акцент", "Карточка", "Текст", "Кнопка"].map((l, i) => (
                <Field
                  key={i}
                  label={l}
                  type="color"
                  value={o.colors[i]}
                  onChange={(v) => set({ ...o, colors: o.colors.map((c, j) => (i === j ? v : c)) })}
                />
              ))}
          </div>
        </>
      ) : (
        <>
          <h3>Параметры листа</h3>
          <Field label="Громкость" type="range" min="0" max="100" {...field("volume")} />
          <div className="switches">
            {Object.entries(switches)
              .filter(([k]) => k !== "allFont")
              .map(([k, l]) => (
                <label key={k}>
                  <input type="checkbox" checked={!!o[k]} onChange={() => set({ ...o, [k]: !o[k] })} />
                  {l}
                </label>
              ))}
          </div>
          <details className="blockspace">
            <summary>Порядок вкладок</summary>
            {o.tabs.map((k, i) => (
              <div className="row" key={k}>
                <span className="grow">{sections[k][0]}</span>
                <button className="icon-btn" disabled={!i} onClick={() => move(i, -1)}>
                  ↑
                </button>
                <button className="icon-btn" disabled={i === 6} onClick={() => move(i, 1)}>
                  ↓
                </button>
              </div>
            ))}
          </details>
        </>
      )}
      <div className="wrap-buttons">
        <button className="btn ghost" onClick={() => set(defaults)}>
          Сбросить вид и настройки
        </button>
        {navigator.serviceWorker?.controller && (
          <button
            className="btn ghost"
            onClick={async () => {
              try {
                const r = await navigator.serviceWorker.getRegistration()
                await r.update()
                msg("Проверка завершена. Закройте и откройте приложение для применения обновлений.")
              } catch {
                msg("Проверьте интернет")
              }
            }}
          >
            Проверить обновления
          </button>
        )}
      </div>
      <p className="hint">{status}</p>
    </>
  )
}
let audio
export function tone(o, index = 0) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)()
    audio.resume()
    const g = audio.createGain(),
      now = audio.currentTime
    g.connect(audio.destination)
    g.gain.setValueAtTime(o.volume / 400, now)
    g.gain.exponentialRampToValueAtTime(0.00001, now + 1)
    ;[
      [120, 90, 160],
      [330, 495, 660],
      [110, 105, 80],
      [440, 550, 660, 880],
      [740, 554, 440],
      [90, 115, 130, 100],
    ][index].forEach((hz, i) => {
      const a = audio.createOscillator()
      a.type = index === 2 ? "triangle" : "sine"
      a.frequency.value = hz
      a.connect(g)
      a.start(now + i * 0.1)
      a.stop(now + i * 0.1 + 0.22)
    })
  } catch {}
}
const old = () =>
  new Promise((resolve, reject) => {
    const r = indexedDB.open("wfrp-files", 1)
    r.onupgradeneeded = () => r.result.createObjectStore("records")
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
export async function file(key, value) {
  const db = await old()
  return new Promise((resolve, reject) => {
    const t = db.transaction("records", value === undefined ? "readonly" : "readwrite"),
      s = t.objectStore("records")
    const r = value === undefined ? s.get(key) : value === null ? s.delete(key) : s.put(value, key)
    t.oncomplete = () => {
      db.close()
      resolve(r.result)
    }
    t.onabort = () => reject(t.error)
  })
}
export async function snapshot(hero) {
  const past = (await file("backups")) || []
  const list = [{ time: Date.now(), hero }, ...past].slice(0, 12)
  await file("backups", list)
  return list
}
export function Backups({ hero, add }) {
  const [rows, set] = useState([]),
    [status, msg] = useState("")
  const fail = () => msg("Не удалось сохранить копию. Экспортируйте героя в JSON.")
  useEffect(() => {
    file("backups")
      .then((v) => set(v || []))
      .catch(fail)
  }, [])
  return (
    <>
      <h3>Локальные снимки · {rows.length}/12</h3>
      <button className="btn ghost" onClick={() => snapshot(hero).then(set).catch(fail)}>
        Сохранить копию сейчас
      </button>
      <p className="hint">
        {status} Восстановление добавит отдельного персонажа. Снимки хранятся на устройстве до удаления или
        замены.
      </p>
      {rows.map((v) => (
        <div key={v.time} className="row">
          <span className="grow">
            {v.hero.name}
            <small>{new Date(v.time).toLocaleString("ru-RU")}</small>
          </span>
          <button
            className="under"
            onClick={() => {
              try {
                add(readCharacter(JSON.stringify({ format: "wfrp-sheet-1", character: v.hero })))
              } catch {
                msg("Ошибка снимка")
              }
            }}
          >
            Восстановить
          </button>
          <button
            aria-label="Удалить снимок"
            className="icon-btn"
            onClick={() => {
              const next = rows.filter((a) => a !== v)
              file("backups", next)
                .then(() => set(next))
                .catch(fail)
            }}
          >
            ×
          </button>
        </div>
      ))}
    </>
  )
}
function Wallet({ p, patch }) {
  const [a, set] = useState(""),
    [b, next] = useState(""),
    [op, choose] = useState("+"),
    [coin, c] = useState("12"),
    [amt, x] = useState(1),
    [history, h] = useState([])
  const val = { "+": +a + +b, "−": a - b, "×": a * b, "÷": a / b }[op],
    total = p.money.reduce((s, n, i) => s + n * [240, 12, 1][i], 0)
  const change = (d) => {
    const t = total + d
    patch({ money: [Math.floor(t / 240), Math.floor((t % 240) / 12), t % 12] })
  }
  return (
    <>
      <div className="form-grid">
        <Field label="Первое число" type="number" value={a} onChange={set} />
        <Field label="Второе число" type="number" value={b} onChange={next} />
      </div>
      <div className="seg blockspace">
        {["+", "−", "×", "÷"].map((v) => (
          <button key={v} className={op === v ? "active" : ""} onClick={() => choose(v)}>
            {v}
          </button>
        ))}
        <button
          disabled={!Number.isFinite(val)}
          onClick={() => {
            h([a + " " + op + " " + b + " = " + val, ...history].slice(0, 5))
            set(val)
            next("")
          }}
        >
          =
        </button>
      </div>
      <h3>{Number.isFinite(val) ? val : "Деление на ноль"}</h3>
      {history.map((v, i) => (
        <p key={i} className="hint">
          {v}
        </p>
      ))}
      <hr />
      <h3>Кошелёк · {p.money.join(" / ")}</h3>
      <div className="form-grid">
        <Field label="Сумма" number value={amt} onChange={(v) => x(num(v))} />
        <Field
          label="Монета"
          choices={[
            [240, "Золотые"],
            [12, "Серебро"],
            [1, "Медь"],
          ]}
          value={coin}
          onChange={c}
        />
      </div>
      <p className="hint">
        {amt * coin} медных · 1 золотой = 20 серебряных = 240 медных. Сдача считается автоматически.
      </p>
      <div className="wrap-buttons">
        <button className="btn ghost" disabled={amt * coin > total} onClick={() => change(-amt * coin)}>
          Потратить
        </button>
        <button className="btn ghost" onClick={() => change(amt * coin)}>
          Получить
        </button>
      </div>
    </>
  )
}
export function Atlas({ hk, setMap, map }) {
  const [label, set] = useState(""),
    [err, msg] = useState(""),
    [scale, z] = useState(1)
  async function save(v) {
    try {
      await file("map" + hk, v)
      setMap(v)
    } catch {
      msg("Недостаточно места для карты")
    }
  }
  return (
    <>
      <label className="btn ghost upload">
        Выбрать карту
        <input
          type="file"
          accept="image/*"
          onChange={async (ev) => {
            try {
              const img = await resize(ev.target.files[0], 1550)
              if (!map || confirm("Заменить текущую карту и метки?")) save({ img, pins: [] })
            } catch {
              msg("Ошибка чтения карты")
            }
          }}
        />
      </label>
      <p className="hint">
        {err ||
          "Выберите изображение на устройстве. Введите название и коснитесь карты, чтобы поставить метку."}
      </p>
      {map && (
        <>
          <Field label="Метка" value={label} onChange={set} />
          <Field label="Масштаб" type="range" min={1} max={4} step=".25" value={scale} onChange={z} />
          <div className="mapbox">
            <div
              style={{ position: "relative", width: scale * 100 + "%" }}
              onClick={(ev) => {
                if (!label.trim()) return
                const r = ev.currentTarget.getBoundingClientRect()
                save({
                  ...map,
                  pins: [
                    ...map.pins,
                    {
                      x: ((ev.clientX - r.left) * 100) / r.width,
                      y: ((ev.clientY - r.top) * 100) / r.height,
                      label,
                      id: uid(),
                    },
                  ],
                })
                set("")
              }}
            >
              <img src={map.img} />
              {map.pins.map((v, i) => (
                <span key={v.id} style={{ left: v.x + "%", top: v.y + "%" }}>
                  {i + 1}
                </span>
              ))}
            </div>
          </div>
          {map.pins.map((v, i) => (
            <div className="row" key={v.id}>
              <span>
                {i + 1}. {v.label}
              </span>
              <button
                className="icon-btn"
                onClick={() => save({ ...map, pins: map.pins.filter((x) => x !== v) })}
              >
                ×
              </button>
            </div>
          ))}
          <button
            className="under"
            onClick={() => {
              if (confirm("Удалить карту и метки?")) save(null)
            }}
          >
            Удалить карту
          </button>
        </>
      )}
    </>
  )
}
function Growth({ p, e, patch }) {
  const [amount, amt] = useState(25),
    [target, set] = useState("XP"),
    [note, n] = useState("")
  const skill = p.skills.find((v) => v.id === target),
    cost = num(amount),
    earn = target === "XP"
  const commit = () => {
    const data = {
      xp: p.xp + (earn ? cost : -cost),
      spent: p.spent + (earn ? 0 : cost),
      notes: {
        ...p.notes,
        Развитие: (
          new Date().toLocaleDateString("ru-RU") +
          " · " +
          (earn ? "+" : "−") +
          cost +
          " ОП · " +
          (skill?.name || attrs[target]?.[0] || target) +
          " " +
          note +
          "\n" +
          (p.notes["Развитие"] || "")
        ).slice(0, 20000),
      },
    }
    if (target === "Ступень") data.level = p.level + 1
    if (skill)
      data.skills = p.skills.map((v) => (v.id === target ? { ...v, trained: true, rank: v.rank + 1 } : v))
    if (keys(e).includes(target)) {
      data.stats = { ...p.stats, [target]: [p.stats[target][0], p.stats[target][1] + 1] }
      if (e === "1" && target === "W") Object.assign(data, { max: p.max + 1, hp: p.hp + 1 })
    }
    patch(data)
    n("")
  }
  return (
    <>
      <h3>
        Свободно {p.xp} ОП · Ступень {p.level}
      </h3>
      <Field
        label="Изменение"
        value={target}
        onChange={set}
        choices={[
          ["XP", "Начислить опыт"],
          ["Ступень", "Новая ступень"],
          ["Расход", "Другая покупка"],
          ...keys(e).map((k) => [k, attrs[k][0] + " +1"]),
          ...p.skills.map((v) => [v.id, v.name + " +1"]),
        ]}
      />
      <div className="form-grid blockspace">
        <Field number label={earn ? "Награда" : "Стоимость по книге"} value={amount} onChange={amt} />
        <Field label="Причина" value={note} onChange={n} />
      </div>
      <button
        disabled={(!earn && cost > p.xp) || !amount}
        className="btn primary full blockspace"
        onClick={commit}
      >
        {earn ? "Начислить" : cost > p.xp ? "Не хватает опыта" : "Купить улучшение"}
      </button>
      <p className="hint logbook">{p.notes["Развитие"]}</p>
    </>
  )
}
function Inline({ children }) {
  return <>{children}</>
}
export function Kit(ctx) {
  const { close, o, p, open, hero, e, patch } = ctx
  const [tab, set] = useState(ctx.start || "Меню")
  const Frame = ctx.inline ? Inline : Modal
  const problems = [
    !p.max && "Не указан максимум ран",
    !p.career && "Не указана карьера",
    !hero.species && "Не указан народ",
    keys(e).some((k) => !stat(p, k)) && "Есть нулевые характеристики",
    p.res["Удача"] > p.res["Судьба"] && "Удача превышает судьбу",
  ].filter(Boolean)
  return (
    <Frame title={tab === "Меню" ? "Инструменты" : tab} close={close} wide>
      {tab !== "Меню" && (
        <button className="btn ghost blockspace" onClick={() => set("Меню")}>
          ← Инструменты
        </button>
      )}
      {tab === "Меню" ? (
        <div className="form-grid">
          {["Развитие", "Калькулятор", "Карта", "Звуки", "Проверка листа"].map((v) => (
            <button
              key={v}
              className="btn ghost"
              onClick={() =>
                v === "Группа и чат" ? open("party") : v === "Облачная копия" ? open("cloud") : set(v)
              }
            >
              {v}
            </button>
          ))}
        </div>
      ) : tab === "Развитие" ? (
        e === "4" ? (
          <Growth4 {...ctx} />
        ) : (
          <Growth {...ctx} />
        )
      ) : tab === "Калькулятор" ? (
        <Wallet {...ctx} />
      ) : tab === "Карта" ? (
        <Atlas {...ctx} />
      ) : tab === "Звуки" ? (
        <div className="form-grid">
          {["Кубики", "Колокол", "Гром", "Победа", "Тревога", "Шаги"].map((a, i) => (
            <button key={i} className="btn ghost" onClick={() => tone(o, i)}>
              {a}
            </button>
          ))}
        </div>
      ) : tab === "Снимки" ? (
        <Backups {...ctx} />
      ) : (
        <p>{problems.join(" · ") || "Базовые показатели заполнены."}</p>
      )}
    </Frame>
  )
}
