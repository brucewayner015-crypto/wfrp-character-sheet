import { core } from "./rules4"
import { Gamepad2, Monitor, PanelsTopLeft, Database, Wrench } from "lucide-react"
import { installedSite, offline } from "./offline"
import React, { useEffect, useRef, useState } from "react"
import { X, Plus, Minus, Pencil, UserRound, Check, Trash2, Upload, Camera, ScrollText } from "lucide-react"
import { num, eds, order, attrs, keys, stat, readCharacter } from "./data"
export const Gold = ({ id, size = 34 }) => {
  const x = [167, 473, 781, 1092][id % 4],
    y = [167, 465, 767, 1075][Math.floor(id / 4)]
  return (
    <i
      aria-hidden
      className={"glyph g" + id}
      style={{
        width: size,
        height: size,
        backgroundPosition: ((x - 149) / 956) * 100 + "% " + ((y - 149) / 956) * 100 + "%",
      }}
    />
  )
}
export function Die({ size = 20 }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 32 32"
      stroke="currentColor"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
    >
      <path d="M16 1.8 29 9v14L16 30.2 3 23V9z M3 9l13-1.6L29 9 23 22 16 30.2 9 22z M9 22h14L16 7.4z M3 23l6-1m14 0 6 1M16 1.8v5.6" />
    </svg>
  )
}
export function Portrait({ value }) {
  return typeof value === "string" && value.startsWith("data:image") ? (
    <img className="portrait" src={value} alt="Портрет" />
  ) : value !== "" ? (
    <div className={"portrait art pic" + value} />
  ) : (
    <div className="portrait empty-face">
      <UserRound size="45%" />
    </div>
  )
}
export function IconBtn({ title, children, ...rest }) {
  return (
    <button className="icon-btn" type="button" aria-label={title} title={title} {...rest}>
      {children || <Pencil size={17} />}
    </button>
  )
}
export function Step({ value, onChange, label, min = 0, max = 9999, display }) {
  const locked = document.documentElement.classList.contains("opt-lock")
  return (
    <div className="step">
      <button
        type="button"
        aria-label={label + " −1"}
        onClick={() => onChange(value - 1)}
        disabled={locked || value <= min}
      >
        <Minus size={16} />
      </button>
      {display ?? <b>{value}</b>}
      <button
        type="button"
        aria-label={label + " +1"}
        onClick={() => onChange(value + 1)}
        disabled={locked || value >= max}
      >
        <Plus size={16} />
      </button>
    </div>
  )
}
export function Panel({ title, children, tools, cls = "", Icon }) {
  return (
    <section className={"panel " + cls}>
      <div className="sec-head">
        {Icon && <Icon className="heading-icon" size={23} />}
        <h2>{title}</h2>
        <i className="rule" />
        {tools}
      </div>
      {children}
    </section>
  )
}
export function Modal({ title, children, close, wide = false, skin = "" }) {
  const ref = useRef()
  useEffect(() => {
    let el = ref.current
    el.showModal()
    const viewport = window.visualViewport
    const resize = () => {
      if (!viewport || !skin) return
      el.style.setProperty("--visible-height", viewport.height + "px")
      el.style.setProperty("--visible-top", viewport.offsetTop + "px")
    }
    resize()
    viewport?.addEventListener("resize", resize)
    viewport?.addEventListener("scroll", resize)
    let prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      viewport?.removeEventListener("resize", resize)
      viewport?.removeEventListener("scroll", resize)
      el.close()
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <dialog
      className={(wide ? "wide " : "") + skin}
      aria-label={title}
      ref={ref}
      onCancel={(ev) => {
        ev.preventDefault()
        close()
      }}
      onClick={(ev) => {
        if (
          ev.target === ref.current &&
          !(
            ev.clientX > ev.target.getBoundingClientRect().left &&
            ev.clientX < ev.target.getBoundingClientRect().right &&
            ev.clientY > ev.target.getBoundingClientRect().top &&
            ev.clientY < ev.target.getBoundingClientRect().bottom
          )
        )
          close()
      }}
    >
      <div className="dialog-head">
        <h2>{title}</h2>
        <IconBtn title="Закрыть" onClick={close}>
          <X size={21} />
        </IconBtn>
      </div>
      <div className="dialog-body">{children}</div>
    </dialog>
  )
}
export function Field({
  label,
  value,
  onChange,
  number = false,
  multi = false,
  full = false,
  choices,
  ...props
}) {
  const Component = choices ? "select" : multi ? "textarea" : "input"
  return (
    <label className={"field" + (full ? " span" : "")}>
      <span>{label}</span>
      <Component
        aria-label={label}
        {...(number
          ? {
              type: "number",
              inputMode: "numeric",
              min: 0,
              max: 999999,
              required: true,
            }
          : { maxLength: multi ? 20000 : 85 })}
        {...props}
        value={value ?? ""}
        onChange={(ev) => onChange(ev.target.value)}
      >
        {choices?.map(([v, n]) => (
          <option key={v} value={v}>
            {n}
          </option>
        ))}
      </Component>
    </label>
  )
}
export function Actions({ close, submit = "Сохранить", remove, disabled }) {
  return (
    <div className="actions">
      {remove && (
        <button type="button" className="danger btn" onClick={remove}>
          <Trash2 size={16} />
          Удалить
        </button>
      )}
      <button type="button" className="ghost btn" onClick={close}>
        Отмена
      </button>
      <button type="submit" className="primary btn" disabled={disabled}>
        <Check size={17} />
        {submit}
      </button>
    </div>
  )
}
export const editionChoices = order.map((e) => [e, e === "ow" ? eds[e][0] : "WFRP · " + eds[e][0]])
export function Identity({ hero, close, save, create }) {
  const [form, set] = useState({ ...hero, ...hero.pages[hero.ed] }),
    [error, err] = useState(""),
    [busy, wait] = useState(false)
  const bind = (key) => ({
    value: form[key],
    onChange: (v) => set((f) => ({ ...f, [key]: v })),
  })
  async function choose(ev) {
    const file = ev.target.files?.[0]
    ev.target.value = ""
    if (!file) return
    wait(true)
    err("")
    try {
      if (file.size > 15e6 || !/^image\/(webp|png|jpeg|gif)$/i.test(file.type)) throw Error()
      const pic = await createImageBitmap(file),
        ratio = 512 / Math.min(pic.width, pic.height)
      const canvas = document.createElement("canvas")
      canvas.width = canvas.height = 512
      canvas
        .getContext("2d")
        .drawImage(
          pic,
          (512 - pic.width * ratio) / 2,
          (512 - pic.height * ratio) / 2,
          pic.width * ratio,
          pic.height * ratio,
        )
      pic.close()
      bind("portrait").onChange(canvas.toDataURL("image/jpeg", 0.87))
    } catch {
      err("Выберите изображение JPG, PNG, GIF или WebP до 15 МБ.")
    } finally {
      wait(false)
    }
  }
  return (
    <Modal title={create ? "Новый персонаж" : "О персонаже"} close={close} wide>
      <form
        onSubmit={(ev) => {
          ev.preventDefault()
          if (!form.name.trim()) return err("Укажите имя персонажа.")
          save(form)
        }}
      >
        <div className="face-options">
          {["0", "1", "2", "", ...(form.portrait.length > 5 ? [form.portrait] : [])].map((v, i) => (
            <button
              type="button"
              key={i}
              aria-label={v === "" ? "Без портрета" : "Портрет " + (i + 1)}
              className={form.portrait === v ? "picked" : ""}
              onClick={() => bind("portrait").onChange(v)}
            >
              <Portrait value={v} />
            </button>
          ))}
          <label title="Загрузить портрет" className="upload">
            <Camera />
            <span>Загрузить</span>
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={choose} />
          </label>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="form-grid">
          <Field label="Имя" required placeholder="Имя героя" maxLength={54} {...bind("name")} />
          {create ? (
            <Field label="Редакция" choices={editionChoices} {...bind("ed")} />
          ) : (
            <Field label="Родина" {...bind("place")} />
          )}
          <Field label="Народ" placeholder="Человек, эльф, гном…" list="species" {...bind("species")} />
          <datalist id="species">
            {["Человек", "Гном", "Халфлинг", "Высший эльф", "Лесной эльф"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </datalist>
          <Field
            label="Карьера"
            placeholder="Укажите профессию"
            list={form.ed === "4" ? "careers4" : undefined}
            value={form.career}
            onChange={(career) =>
              set((prev) => {
                const job = form.ed === "4" && core.careers.find((v) => v.name === career)
                return job
                  ? {
                      ...prev,
                      career,
                      group: job.group,
                      status: (job.levels[prev.level - 1] || job.levels[0]).status,
                    }
                  : { ...prev, career }
              })
            }
          />
          {form.ed === "4" && (
            <datalist id="careers4">
              {core.careers.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.group}
                </option>
              ))}
            </datalist>
          )}
          <Field
            label={form.ed === "ow" ? "Происхождение" : "Класс"}
            {...bind(form.ed === "ow" ? "origin" : "group")}
          />
          <Field label="Статус" placeholder="Например, Серебро 3" {...bind("status")} />
          <Field label="Ступень карьеры" number min={1} max={100} {...bind("level")} />
          <Field label="Возраст" {...bind("age")} />
          <Field label="Доступный опыт" number {...bind("xp")} />
          <Field label="Потраченный опыт" number {...bind("spent")} />
          {create && <Field label="Родина" full {...bind("place")} />}
          <Field label="Внешность и особые приметы" multi full {...bind("appearance")} />
        </div>
        <Actions close={close} submit={create ? "Создать" : "Сохранить"} disabled={busy} />
      </form>
    </Modal>
  )
}
export function StatsEditor({ p, e, save, close }) {
  const [a, set] = useState(p.stats)
  return (
    <Modal title="Характеристики" close={close} wide>
      <form
        onSubmit={(ev) => {
          ev.preventDefault()
          save(Object.fromEntries(keys(e).map((k) => [k, a[k].map((x) => num(x))])))
        }}
      >
        <div className="edit-stats">
          <span>Параметр</span>
          <span>База</span>
          <span>Рост</span>
          <span>Итог</span>
          {keys(e).map((k) => (
            <React.Fragment key={k}>
              <b>
                {attrs[k][0]} <small>{k}</small>
              </b>
              {a[k].map((v, i) => (
                <input
                  type="number"
                  inputMode="numeric"
                  key={i}
                  min={0}
                  max={999}
                  required
                  aria-label={attrs[k][0] + (i ? " рост" : " база")}
                  value={v}
                  onChange={(ev) =>
                    set({
                      ...a,
                      [k]: a[k].map((x, j) => (j === i ? ev.target.value : x)),
                    })
                  }
                />
              ))}
              <strong>{num(a[k][0]) + num(a[k][1])}</strong>
            </React.Fragment>
          ))}
        </div>
        <Actions close={close} />
      </form>
    </Modal>
  )
}
export function ResourceEditor({ p, e, close, save, extra = false }) {
  const [a, set] = useState(extra ? p.extra : { ...p.res, hp: p.hp, max: p.max })
  const inc = ["3", "ow"].includes(e)
  const change = (k, v) =>
    set({
      ...a,
      [k]: v,
      ...(k === "max" && !inc && +a.hp === +a.max ? { hp: v } : {}),
    })
  const field = (k, label = k) => (
    <Field
      key={k}
      label={label}
      value={a[k]}
      onChange={(v) => change(k, v)}
      number
      max={k === "hp" && !inc ? (e === "1" ? stat(p, "W") : num(a.max)) : 9999}
    />
  )
  return (
    <Modal title={extra ? "Дополнительные показатели" : "Ресурсы"} close={close}>
      <form
        onSubmit={(ev) => {
          ev.preventDefault()
          let { hp, max, ...other } = Object.fromEntries(Object.keys(a).map((k) => [k, num(a[k])]))
          if (extra) return save({ extra: other })
          if (e === "1") max = stat(p, "W")
          save({
            hp: ["3", "ow"].includes(e) ? hp : Math.min(hp, max),
            max,
            res: other,
          })
        }}
      >
        <div className="form-grid">
          {!extra && (
            <>
              {field("hp", ["ow", "3"].includes(e) ? "Получено ран" : "Осталось ран")}
              {e === "1" ? (
                <p className="hint">Максимум равен характеристике «Раны» ({stat(p, "W")}).</p>
              ) : (
                field("max", ["ow", "3"].includes(e) ? "Порог ран" : "Максимум ран")
              )}
            </>
          )}
          {Object.keys(extra ? p.extra : p.res).map((k) => field(k))}
        </div>
        {!extra && ["4", "5"].includes(e) && (
          <button
            type="button"
            className="under"
            onClick={() =>
              change(
                "max",
                Math.floor(stat(p, "S") / 10) +
                  Math.floor(stat(p, "T") / 10) * 2 +
                  Math.floor(stat(p, "WP") / 10) +
                  (p.extra["Стойкий"] || 0),
              )
            }
          >
            Рассчитать максимум для среднего размера
          </button>
        )}
        {!extra && !inc && (
          <p className="hint">
            Укажите максимум и оставшиеся раны. Для нового героя максимум сразу заполнит и текущее значение.
          </p>
        )}
        <Actions close={close} />
      </form>
    </Modal>
  )
}
export function SettingsPanel({
  tools,
  display,
  layout,
  backups,
  vault,
  e,
  close,
  change,
  download,
  load,
  print,
}) {
  const [ready, setReady] = useState(null)
  useEffect(() => {
    offline.then(setReady)
  }, [])
  const [tab, go] = useState(0)
  const [choice, set] = useState(e),
    [error, err] = useState("")
  const upload = async (ev) => {
    let f = ev.target.files?.[0]
    ev.target.value = ""
    if (!f) return
    try {
      if (f.size > 5000000) throw Error()
      load(readCharacter(await f.text()))
    } catch {
      err("Не удалось открыть файл. Выберите сохранённый в этом приложении файл персонажа JSON.")
    }
  }
  return (
    <Modal title="Настройки" close={close} wide skin="settings-box">
      <div className="prefs-tabs" role="tablist">
        {[
          ["Игра", Gamepad2],
          ["Экран", Monitor],
          ["Лист", PanelsTopLeft],
          ["Данные", Database],
          ["Сервис", Wrench],
        ].map(([label, I], i) => (
          <button key={label} role="tab" aria-selected={tab === i} onClick={() => go(i)}>
            <I size={19} />
            {label}
          </button>
        ))}
      </div>
      <div className="prefs-page" role="tabpanel" key={tab}>
        {tab === 1 ? (
          display
        ) : tab === 2 ? (
          layout
        ) : tab === 4 ? (
          tools
        ) : tab === 0 ? (
          <>
            <h3>Редакция игры</h3>
            <div className="choice-list">
              {order.map((k) => (
                <button type="button" key={k} aria-pressed={choice === k} onClick={() => set(k)}>
                  <span className="radio" />
                  <span>
                    <b>{k === "ow" ? "Warhammer · The Old World" : "WFRP · " + eds[k][0]}</b>
                    <small>{eds[k][2]}</small>
                  </span>
                </button>
              ))}
            </div>
            <p className="hint">
              Редакция меняется для текущего героя. У каждой свои характеристики, снаряжение и заметки. При
              возврате все записи восстановятся.
            </p>
            <button type="button" className="primary btn full" onClick={() => change(choice)}>
              Применить
            </button>
            <hr />
            {installedSite && (
              <>
                <h3>Работа без интернета</h3>
                <p className="hint" role="status">
                  {ready === null
                    ? "Сохраняем приложение на устройстве…"
                    : ready
                      ? "Готово к работе без сети"
                      : "Не удалось включить офлайн-режим. Проверьте подключение и перезагрузите страницу."}
                </p>
                {!navigator.standalone && !matchMedia("(display-mode: standalone)").matches && (
                  <p className="hint">
                    На iPhone откройте страницу в Safari и нажмите «Поделиться» → «На экран Домой» →
                    «Добавить». Откройте приложение с новой иконки при включённом интернете и дождитесь
                    готовности к работе без сети.
                  </p>
                )}
                <hr />
              </>
            )}
            <small>Старый Свет · 1.2.0</small>
          </>
        ) : (
          <>
            <h3>Данные персонажа</h3>

            <p className="hint">
              Листы сохраняются на устройстве. Для переноса сохраните файл со всеми редакциями героя. При
              импорте появится новая копия.
            </p>
            <div className="form-grid">
              <button className="btn ghost" onClick={download}>
                <ScrollText size={17} />
                Экспорт JSON
              </button>
              <label className="btn ghost upload">
                <Upload size={17} />
                Импорт JSON
                <input type="file" accept=".json,application/json" onChange={upload} />
              </label>
              {error && (
                <div className="span" role="alert">
                  {error}
                </div>
              )}
              <button type="button" className="btn ghost span" onClick={print}>
                Печать листа или сохранение в PDF
              </button>
              {!window.Sheet && location.protocol !== "file:" && (
                <a className="btn ghost span" href="./WFRP.html" download="WFRP.html">
                  Скачать приложение для игры без интернета
                </a>
              )}
            </div>
            <p className="hint">
              Неофициальный лист персонажа. Для спорных проверок и специальных правил сверяйтесь с книгой
              вашей редакции.
            </p>
            <hr />
            <h3>Личная копия в Firebase</h3>
            {vault}
            <hr />
            {backups}
          </>
        )}
      </div>
    </Modal>
  )
}
