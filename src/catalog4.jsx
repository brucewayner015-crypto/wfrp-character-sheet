import React, { useState } from "react"
import { Modal, Field } from "./ui"
import { itemTypes, num, stat, skillValue } from "./data"
import {
  pennies,
  payCoins,
  core,
  pairs,
  norm,
  entry,
  detail,
  same,
  definition,
  cover,
  findSkill,
} from "./rules4"
import { Source } from "./career4"
export function Catalog4({ kind, p, patch, close }) {
  const all = core[kind]
  const [group, g] = useState(""),
    [query, q] = useState(""),
    [fav, star] = useState(false),
    [selected, select] = useState("")
  const favorites = p.favorites || []
  const rows = all.filter(
    (v) =>
      (!group || v.group === group) &&
      (!fav || favorites.includes(v.name)) &&
      norm([v.name, v.en, v.group, detail(kind, v)].join(" ")).includes(norm(query)),
  )
  return (
    <Modal
      title={
        kind === "skills" ? "Справочник навыков" : kind === "spells" ? "Книга магии" : itemTypes[kind][0]
      }
      wide
      close={close}
      skin="catalog4"
    >
      <div className="filters4">
        <div className="form-grid">
          <Field label="Поиск" type="search" placeholder="Название или эффект" value={query} onChange={q} />
          {kind !== "talents" && (
            <Field
              label="Раздел"
              choices={[["", "Все"], ...pairs([...new Set(all.map((v) => v.group))])]}
              value={group}
              onChange={g}
            />
          )}
        </div>
        <div className="line4">
          <button className="under" onClick={() => star(!fav)}>
            {fav ? "Показать все" : "★ Избранное"}
          </button>
          <small>
            {rows.length} из {all.length}
          </small>
        </div>
      </div>
      {kind === "spells" && (
        <p className="hint">
          БСВ — десятки Силы воли, БХ — Харизмы, БИ — Инициативы. Для покупки за опыт откройте «Развитие».
        </p>
      )}
      {kind === "talents" && (
        <p className="hint">
          Добавление вручную не расходует опыт. Бонусы к базе автоматически применяются в конструкторе и при
          покупке за ОП.
        </p>
      )}
      {rows.map((v) => (
        <CatalogRow
          key={v.name}
          {...{ v, p, kind, patch, favorites }}
          expanded={selected === v.name}
          toggle={() => select(selected === v.name ? "" : v.name)}
        />
      ))}
      {!rows.length && <p>Записей нет</p>}
    </Modal>
  )
}
function CatalogRow({ v, p, kind, patch, favorites, expanded, toggle }) {
  const [spec, set] = useState("")
  const name = v.name + (spec.trim() ? " (" + spec.trim() + ")" : ""),
    chosen = p[kind].find((t) => same(t.name, name)),
    marked = favorites.includes(v.name)
  const countable = kind === "gear"
  const cost = pennies(v.price)
  const money = cost === null ? null : payCoins(p.money, cost)
  const add = (buy = false) =>
    patch({
      ...(buy === true && money ? { money } : {}),
      [kind]:
        chosen && countable
          ? p[kind].map((t) => (t === chosen ? { ...t, value: String(num(t.value) + 1) } : t))
          : [entry(kind, name), ...p[kind]],
    })
  return (
    <div className="bookrow4">
      <div className="line4">
        <button
          className="star"
          aria-label={"В избранное · " + v.name}
          aria-pressed={marked}
          onClick={() =>
            patch({ favorites: marked ? favorites.filter((n) => n !== v.name) : [...favorites, v.name] })
          }
        >
          {marked ? "★" : "☆"}
        </button>
        <button className="title4" aria-expanded={expanded} onClick={toggle}>
          {v.name}
          <small>
            {[
              v.group,
              v.cv != null && "СЛ " + v.cv,
              v.price,
              v.dmg && "Урон " + v.dmg,
              v.ap && "КБ " + v.ap,
              kind === "talents" && "Предел " + v.limit,
            ]
              .filter(Boolean)
              .join(" · ")}{" "}
            {expanded ? "▴" : "▾"}
          </small>
        </button>
        <button className="btn ghost" disabled={!!chosen && !countable} onClick={add}>
          {chosen ? (countable ? "+1 · " + chosen.value : "В листе") : "+ В лист"}
        </button>
      </div>
      {expanded && (
        <div className="more4">
          <p>{detail(kind, v)}</p>
          {kind === "skills" && v.spec && (
            <Field label="Специализация" placeholder="Уточнить навык" value={spec} onChange={set} />
          )}
          {kind === "skills" && v.spec && (
            <div className="wrap-buttons">
              {v.spec.split(", ").map((n) => (
                <button key={n} className="under" onClick={() => set(n)}>
                  {n}
                </button>
              ))}
            </div>
          )}
          {v.q?.map((n) => {
            const t = core.qualities.find((t) => norm(n).startsWith(norm(t.name.split(" (")[0])))
            return t ? (
              <p key={n}>
                {n} · {t.effect}
              </p>
            ) : null
          })}
          {cost !== null && (!chosen || countable) && (
            <button
              className="btn ghost"
              disabled={!money}
              onClick={() => {
                if (confirm("Добавить «" + name + "» за " + v.price + "? Будет выполнен размен.")) add(true)
              }}
            >
              {money ? "Купить за " + v.price : "Не хватает монет"}
            </button>
          )}{" "}
          <Source v={v} />
        </div>
      )}
    </div>
  )
}
export function Dress({ p, patch, item }) {
  const v = definition("gear", item.name)
  if (!v?.ap) return null
  const mask = cover(v.location)
  return (
    <button
      className="under"
      disabled={!item.worn && !num(item.value)}
      onClick={() => {
        const gear = p.gear.map((t) => (t === item ? { ...item, worn: !item.worn } : t))
        const armor = p.armor.map((n, i) => (mask[i] ? Math.max(0, n + (item.worn ? -v.ap : v.ap)) : n))
        patch({ gear, armor })
      }}
    >
      {item.worn ? "Снять" : "Надеть"} · {v.location} {item.worn ? "−" : "+"}
      {v.ap}
    </button>
  )
}
export function Upgrade({ v, kind, onChange }) {
  const list = v.qualities || []
  const options = core.qualities.filter(
    (t) =>
      t.type === "item" ||
      t.type === (kind === "weapons" ? "weapon" : definition("gear", v.name)?.ap ? "armour" : ""),
  )
  return (
    <details className="span">
      <summary>Достоинства и изъяны · {list.length}</summary>
      <p className="hint">Дополнительные свойства предмета. Учитывайте их при выборе поправки к броску.</p>
      {options.map((t) => (
        <div key={t.name} className="line4">
          <label>
            <input
              type="checkbox"
              checked={list.includes(t.name)}
              onChange={() => {
                const next = list.includes(t.name) ? list.filter((n) => n !== t.name) : [...list, t.name]
                onChange(next)
              }}
            />{" "}
            {t.kind === "q" ? "+" : "−"} {t.name}
            <small>{t.effect}</small>
          </label>
          <Source v={t} />
        </div>
      ))}
    </details>
  )
}
export function castData(p, r) {
  const v = definition("spells", r.name)
  const prayer = v ? v.cv == null : r.group === "Молитвы"
  const skill = prayer ? "Молитвословие" : "Язык (магический)"
  const found = findSkill(p, skill)
  return {
    name: r.name,
    target: found ? skillValue(p, "4", found) : stat(p, prayer ? "Fel" : "Int"),
    cast: { prayer, skill, trained: found?.rank > 0, sin: p.extra.Грех, cv: num(r.value), effect: v?.effect },
  }
}
