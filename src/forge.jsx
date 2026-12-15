export function Session({ p, e, patch, o, open }) {
  const [delta, d] = useState(1),
    [name, n] = useState(""),
    [value, v] = useState(0),
    [kind, k] = useState("counter"),
    [timer, t] = useState(0)
  const effects = p.effects || [],
    round = p.round || 1,
    sign = dmg(e) ? 1 : -1
  const hp = (x) => patch({ hp: num(x, 0, dmg(e) ? 9999 : p.max), previous: p.hp })
  const update = (id, data) => patch({ effects: effects.map((f) => (f.id === id ? { ...f, ...data } : f)) })
  return (
    <>
      <Panel title="Раунд и раны" cls="span">
        <div className="wrap-buttons">
          <button
            className="btn ghost"
            onClick={() =>
              patch({
                round: round + 1,
                effects: effects.map((f) =>
                  f.on && f.left ? { ...f, left: f.left - 1, on: f.left > 1 } : f,
                ),
              })
            }
          >
            Раунд {round} → {round + 1}
          </button>
          <button className="btn ghost" onClick={() => patch({ round: 1 })}>
            Сбросить раунд
          </button>
          <button
            className="btn ghost"
            onClick={() =>
              open("dice", {
                name: "Инициатива",
                free: true,
                sides: "10",
                mod: stat(p, "I") || stat(p, "Ag"),
              })
            }
          >
            Инициатива + d10
          </button>
        </div>
        <div className="wrap-buttons blockspace">
          <Field label={"Раны " + p.hp + " / " + p.max} number value={delta} onChange={d} />
          <button className="btn ghost" onClick={() => hp(p.hp + num(delta) * sign)}>
            Урон
          </button>
          <button className="btn ghost" onClick={() => hp(p.hp - num(delta) * sign)}>
            Лечение
          </button>
          <button className="btn ghost" disabled={p.previous == null} onClick={() => hp(p.previous)}>
            Отменить
          </button>
          <button
            className="btn ghost"
            onClick={() =>
              patch({
                res: {
                  ...p.res,
                  ...("Удача" in p.res
                    ? { Удача: (p.res["Судьба"] ?? 3) + (e === "4" ? countTalent(p, "Фортуна") : 0) }
                    : {}),
                  ...("Решимость" in p.res
                    ? { Решимость: p.res["Стойкость"] + (e === "4" ? countTalent(p, "Твёрдость духа") : 0) }
                    : {}),
                  ...("Стресс" in p.res ? { Стресс: 0, Усталость: 0 } : {}),
                },
                effects: effects.map((f) => (f.kind === "counter" ? { ...f, value: f.cap } : f)),
              })
            }
          >
            Восстановить ресурсы
          </button>
        </div>
        <small>
          Отдых обновляет пользовательские счётчики, удачу, решимость, стресс и усталость по наличию.
        </small>
      </Panel>
      {o.effects && (
        <Panel title="Эффекты и счётчики" cls="span">
          {effects.map((f) => (
            <div className="row" key={f.id}>
              <label className="grow">
                <input type="checkbox" checked={f.on} onChange={() => update(f.id, { on: !f.on })} /> {f.name}
                <small>
                  {f.kind === "counter" ? "Запас до " + f.cap : "Поправка d100"}{" "}
                  {f.left ? " · Раундов " + f.left : ""}
                </small>
              </label>
              <Step
                value={f.value}
                label={f.name}
                min={f.kind === "counter" ? 0 : -999}
                max={f.kind === "counter" ? f.cap : 999}
                onChange={(value) => update(f.id, { value })}
              />
              <button className="icon-btn" onClick={() => patch({ effects: effects.filter((z) => z !== f) })}>
                ×
              </button>
            </div>
          ))}
          <div className="form-grid blockspace">
            <Field label="Название" value={name} onChange={n} />
            <Field
              label="Тип"
              choices={[
                ["counter", "Запас"],
                ["bonus", "Поправка ко всем проверкам d100"],
              ]}
              value={kind}
              onChange={k}
            />
            <Field label="Значение" number min={-999} value={value} onChange={v} />
            <Field label="Раунды (0 — бессрочно)" number value={timer} onChange={t} />
          </div>
          <button
            className="btn ghost blockspace"
            disabled={!name.trim()}
            onClick={() => {
              patch({
                effects: [
                  ...effects,
                  {
                    id: uid(),
                    kind,
                    name,
                    on: true,
                    cap: num(value),
                    left: num(timer),
                    value: num(value, kind === "counter" ? 0 : -999, 9999),
                  },
                ],
              })
              n("")
            }}
          >
            Добавить эффект
          </button>
        </Panel>
      )}
    </>
  )
}
export function Equipped({ p, patch }) {
  const gear = p.gear
  const change = (x, data) => patch({ gear: gear.map((v) => (v === x ? { ...x, ...data } : v)) })
  return (
    <Panel title="Экипировка" cls="span">
      <p>Нагрузка · {gear.reduce((s, v) => s + num(v.weight) * num(v.value), 0)}</p>
      {gear.map((x) => (
        <div key={x.id} className="row slotrow">
          <span className="grow">{x.name}</span>
          <Field
            label="Ячейка"
            value={x.slot || "Рюкзак"}
            choices={pairs(["Рюкзак", "Голова", "Тело", "Руки", "Ноги", "Пояс", "Кольцо", "Амулет"])}
            onChange={(slot) => change(x, { slot })}
          />
          <Field
            label="Вес ед."
            value={x.weight || 0}
            number
            onChange={(v) => change(x, { weight: num(v) })}
          />
          <Step
            label={x.name}
            value={num(x.value)}
            min={x.worn ? 1 : 0}
            onChange={(v) => change(x, { value: String(v) })}
          />
        </div>
      ))}
    </Panel>
  )
}
import { Builder4 } from "./career4"
import { Catalog4 } from "./catalog4"
import { countTalent } from "./rules4"
import React, { useState } from "react"
import { attrs, stat, keys, uid, character, num, eds, itemTypes } from "./data"
import { Field, Modal, Panel, Step, Portrait, editionChoices, Die } from "./ui"
import { jobs, races, makeItem, catalogs } from "./library"
const random = (n) => 1 + Math.floor(Math.random() * n)
const choose = (a) => a[random(a.length) - 1]
const pairs = (arr) => arr.map((x) => [x, x])
const dmg = (e) => e === "3" || e === "ow"
function roll(e, race, job) {
  const mods =
    [
      {},
      { WS: 10, T: 10, Ag: -10, Dex: 10, WP: 20, Fel: -10 },
      { WS: -10, BS: 10, S: -10, Ag: 10, Dex: 10, WP: 10, Fel: 10 },
      { WS: 10, BS: 10, I: 20, Ag: 10, Dex: 10, Int: 10, WP: 10 },
      { WS: 10, BS: 10, I: 20, Ag: 10, Dex: 10, Int: 10, WP: 10 },
    ][races.indexOf(race)] || {}
  return Object.fromEntries(
    keys(e).map((k) => {
      let v = 20 + (mods[k] || 0) + random(10) + random(10)
      if (dmg(e)) v = 2 + (random(3) === 1 ? 1 : 0) + (jobs[job]?.[1] === k ? 1 : 0)
      if (e === "1") v = { M: 4, A: 1, W: 6 + random(4), S: 2 + random(2), T: 2 + random(2) }[k] ?? v
      return [k, [v, 0]]
    }),
  )
}
function wounds(e, stats, race) {
  const b = (k) => Math.floor(stat({ stats }, k) / 10)
  if (e === "1") return stats.W[0]
  if (e === "ow") return 3
  if (["2", "3"].includes(e)) return 12
  return (race === races[2] ? 0 : b("S")) + 2 * b("T") + b("WP")
}
export function Builder({ e: initial, close, add }) {
  const [step, go] = useState(0),
    [e, ed] = useState(initial),
    [name, n] = useState(""),
    [race, r] = useState(races[0]),
    [job, j] = useState("Ученик мага"),
    [face, f] = useState("0"),
    [stats, s] = useState(null),
    [max, m] = useState(""),
    [trained, t] = useState([]),
    [talent, a] = useState(""),
    [spell, l] = useState(""),
    [xp, x] = useState(0)
  if (e === "4")
    return (
      <Builder4
        add={add}
        close={close}
        change={(v) => {
          ed(v)
          go(0)
          s(null)
        }}
        roll={(race) => roll("4", race)}
      />
    )
  const h = character(e),
    p = h.pages[e],
    tmpl = jobs[job],
    cap = max === "" ? (stats ? wounds(e, stats, race) : 0) : num(max)
  const reroll = () => {
    s(roll(e, race, job))
    m("")
  }
  const reset = () => {
    t([])
    s(null)
    m("")
  }
  const finish = () => {
    Object.assign(h, { name: name.trim(), portrait: face, species: race })
    Object.assign(p, {
      career: job,
      group: tmpl[0],
      stats,
      xp: num(xp),
      max: cap,
      hp: dmg(e) ? 0 : cap,
      gear: ["Рюкзак", "Фляга", "Паёк", tmpl[3]].map((v) => makeItem("gear", v)),
      talents: talent ? [makeItem("talents", talent)] : [],
      spells: spell ? [makeItem("spells", spell)] : [],
    })
    for (const key of ["Судьба", "Удача", "Стойкость", "Решимость"])
      if (key in p.res) p.res[key] = key === "Судьба" || key === "Удача" ? 2 : 1
    if ("Движение" in p.extra) p.extra["Движение"] = [4, 3, 3, 5, 5][races.indexOf(race)]
    for (const sk of p.skills)
      if (trained.includes(sk.name)) {
        sk.trained = true
        sk.rank = e === "2" ? 0 : e === "3" ? 1 : e === "ow" ? 4 : 5
      }
    add(h)
  }
  return (
    <Modal title="Конструктор героя" wide close={close}>
      <div className="progressline">
        {["Облик", "Профиль", "Обучение", "Итог"].map((z, i) => (
          <span className={step >= i ? "lit" : ""} key={z}>
            {i + 1}. {z}
          </span>
        ))}
      </div>
      {step === 0 && (
        <>
          <div className="face-options">
            {["0", "1", "2", ""].map((v, i) => (
              <button
                key={i}
                aria-label={"Облик " + (i + 1)}
                className={face === v ? "picked" : ""}
                onClick={() => f(v)}
              >
                <Portrait value={v} />
              </button>
            ))}
          </div>
          <div className="form-grid">
            <Field
              label="Редакция"
              choices={editionChoices}
              value={e}
              onChange={(v) => {
                ed(v)
                reset()
              }}
            />
            <Field label="Имя" maxLength={54} value={name} onChange={n} />
            <Field
              label="Народ"
              choices={pairs(races)}
              value={race}
              onChange={(v) => {
                r(v)
                reset()
              }}
            />
            <Field
              label="Карьера"
              choices={pairs(Object.keys(jobs))}
              value={job}
              onChange={(v) => {
                j(v)
                reset()
              }}
            />
          </div>
          <button
            className="under"
            onClick={() => {
              n(
                choose(["Лоте", "Рупрехт", "Марта", "Йозеф", "Ильза", "Бруно", "Эмиль", "Хельга"]) +
                  " " +
                  choose(["Штольц", "Брандт", "Крамер", "Рот", "Келлер", "Гарт"]),
              )
              r(choose(races))
              j(choose(Object.keys(jobs)))
              reset()
            }}
          >
            Случайный герой
          </button>
          <p className="hint">{tmpl.filter((v, i) => i !== 1).join(" · ")}</p>
          <p className="hint">
            Авторские шаблоны для быстрого старта. Уточните значения у ведущего. Для своих вариантов доступен
            пустой лист.
          </p>
        </>
      )}
      {step === 1 && (
        <>
          <button className="btn ghost full" onClick={reroll}>
            <Die />
            Перебросить характеристики
          </button>
          <div className="form-grid blockspace">
            {keys(e).map((k) => (
              <Field
                key={k}
                label={attrs[k][0]}
                number
                value={stats[k][0]}
                onChange={(v) => s({ ...stats, [k]: [num(v, 0, 999), 0] })}
              />
            ))}
            {e !== "1" && <Field label="Максимум ран / порог" number value={cap} onChange={m} />}
            <Field label="Свободный опыт" number value={xp} onChange={x} />
          </div>
        </>
      )}
      {step === 2 && (
        <>
          <div className="form-grid">
            <Field
              label="Талант"
              choices={[["", "Нет"], ...pairs(catalogs.talents.map((v) => v.name))]}
              value={talent}
              onChange={a}
            />
            <Field
              label="Заклинание или молитва"
              choices={[["", "Нет"], ...pairs(catalogs.spells.map((v) => v.name))]}
              value={spell}
              onChange={l}
            />
          </div>
          <p className="hint">Стартовые навыки · {trained.length} из 4</p>
          <div className="wrap-buttons">
            {p.skills.map((v) => (
              <button
                className="btn ghost"
                aria-pressed={trained.includes(v.name)}
                key={v.name}
                disabled={trained.length >= 4 && !trained.includes(v.name)}
                onClick={() =>
                  t(trained.includes(v.name) ? trained.filter((y) => y !== v.name) : [...trained, v.name])
                }
              >
                {v.name}
              </button>
            ))}
          </div>
        </>
      )}
      {step === 3 && (
        <>
          <h3>
            {name} · {eds[e][1]}
          </h3>
          <p>
            {race} · {job} · {cap} ран · {xp || 0} ОП
          </p>
          <p className="hint">
            {keys(e)
              .map((k) => k + " " + stats[k][0])
              .join(" · ")}
          </p>
          <p>{[...trained, talent, spell].filter(Boolean).join(" · ")}</p>
          <p className="hint">Снаряжение — рюкзак, фляга, паёк и {tmpl[3].toLowerCase()}.</p>
        </>
      )}
      <div className="actions">
        <button className="btn ghost" onClick={() => (step ? go(step - 1) : close())}>
          {step ? "Назад" : "Отмена"}
        </button>
        <button
          className="btn primary"
          disabled={!name.trim() || (step === 1 && !cap)}
          onClick={() => {
            if (step === 0 && !stats) {
              reroll()
              a(tmpl[2])
              l(tmpl[4] || "")
            }
            step === 3 ? finish() : go(step + 1)
            document.querySelector("dialog")?.scrollTo(0, 0)
          }}
        >
          {step === 3 ? "Создать героя" : "Далее"}
        </button>
      </div>
    </Modal>
  )
}
export function Library(props) {
  return props.e === "4" ? <Catalog4 {...props} /> : <BasicLibrary {...props} />
}
function BasicLibrary({ p, patch, close, kind }) {
  const [q, set] = useState(""),
    [group, g] = useState(""),
    [fav, star] = useState(false)
  const all = catalogs[kind],
    stars = p.favorites || [],
    rows = all.filter(
      (v) =>
        (!group || v.group === group) &&
        (!fav || stars.includes(v.name)) &&
        (v.name + " " + v.note).toLowerCase().includes(q.trim().toLowerCase()),
    )
  return (
    <Modal wide title={kind === "spells" ? "Книга магии" : itemTypes[kind][0]} close={close}>
      <div className="form-grid">
        <Field label="Поиск" value={q} onChange={set} />
        <Field
          label="Раздел"
          choices={[["", "Все"], ...pairs([...new Set(all.map((v) => v.group))])]}
          value={group}
          onChange={g}
        />
      </div>
      <button className="under" onClick={() => star(!fav)}>
        {fav ? "Все записи" : "★ Избранное"} · {rows.length}
      </button>
      <p className="hint">
        Авторские заготовки. {kind === "spells" ? "Сложность и эффекты примерные. " : ""}После добавления
        запись можно изменить под свою редакцию.
      </p>
      {rows.map((v) => {
        const added = p[kind].some((a) => a.name === v.name),
          marked = stars.includes(v.name)
        return (
          <div key={v.name} className="row">
            <button
              className="star"
              aria-label={"В избранное · " + v.name}
              aria-pressed={marked}
              onClick={() =>
                patch({ favorites: marked ? stars.filter((z) => z !== v.name) : [...stars, v.name] })
              }
            >
              {marked ? "★" : "☆"}
            </button>
            <span className="grow">
              {v.name}
              {kind === "spells" ? " · " + v.value : ""}
              <small>{v.note}</small>
            </span>
            <button
              className="btn ghost"
              disabled={added}
              onClick={() => patch({ [kind]: [makeItem(kind, v.name), ...p[kind]] })}
            >
              {added ? "В листе" : "+ В лист"}
            </button>
          </div>
        )
      })}
      {!rows.length && <p>Записей нет</p>}
    </Modal>
  )
}
