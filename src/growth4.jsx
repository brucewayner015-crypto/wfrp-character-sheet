import React, { useState } from "react"
import { Field } from "./ui"
import { attrs, keys, num, stat } from "./data"
import { CareerChoice, Ladder, kitList, applyKit } from "./career4"
import {
  core,
  price,
  pairs,
  track,
  bumpSkill,
  addTalent,
  talentMax,
  entry,
  definition,
  findSkill,
  countTalent,
  wounds,
  same,
  base,
  detail,
} from "./rules4"

function spellCost(p, v) {
  const owned = p.spells.filter((t) => definition("spells", t.name)?.group === v.group && t.learned).length
  if (v.group.startsWith("Чудеса")) return owned * 100
  if (v.group === "Благословения") return 0
  if (v.group === "Простейшие заклинания") {
    const band = Math.max(1, Math.floor(stat(p, "WP") / 10))
    return owned < band ? 0 : 50 * Math.ceil(owned / band)
  }
  return 100 * (1 + Math.floor(owned / Math.max(1, Math.floor(stat(p, "Int") / 10))))
}
const modes = [
  ["earn", "Начислить опыт"],
  ["stats", "Характеристики"],
  ["skills", "Навыки"],
  ["talents", "Таланты"],
  ["spells", "Заклинания и чудеса"],
  ["career", "Ступень или карьера"],
  ["other", "Другой расход"],
]
export function Growth4({ p, patch, hero }) {
  const path = track(p)
  const [mode, select] = useState("earn"),
    [name, set] = useState(""),
    [paid, pay] = useState(""),
    [note, n] = useState(""),
    [allow, grant] = useState(false),
    [spec, s] = useState(""),
    [dest, d] = useState(path?.job || null),
    [lv, l] = useState(Math.min(4, (path?.lv || 0) + 1)),
    [kit, want] = useState(false),
    [message, msg] = useState("")
  const clear = () => {
    pay("")
    grant(false)
    s("")
    msg("")
  }
  const change = (v) => {
    select(v)
    set("")
    clear()
    d(path?.job || null)
    l(Math.min(4, (path?.lv || 0) + 1))
    want(false)
  }
  const earn = mode === "earn",
    career = mode === "career",
    magic = mode === "spells",
    talent = mode === "talents",
    skill = mode === "skills",
    attribute = mode === "stats"
  let choices = [],
    cost = 25,
    label = modes.find((v) => v[0] === mode)[1],
    data = {},
    warning = "",
    block = "",
    rank = 0
  const avail = attribute ? path?.stats : skill ? path?.skills : talent ? path?.level.talents : null
  if (attribute || skill || talent || magic) {
    let pool = attribute ? keys("4") : core[mode].map((v) => v.name)
    if (skill) pool = [...p.skills.map((t) => t.name), ...pool]
    if (talent) pool = [...p.talents.map((t) => t.name), ...pool]
    choices = [...new Set([...(avail || []), ...pool])].map((v) => [
      v,
      (avail?.includes(v) ? "◆ " : "") + (attribute ? attrs[v][0] : v),
    ])
  }
  const value = name || choices[0]?.[0],
    target = spec.trim() ? value.split(" (")[0] + " (" + spec.trim() + ")" : value
  const item = (skill || talent || magic) && definition(mode, value)
  if (attribute || skill || talent) {
    const inside =
      path &&
      (attribute ? path.stats.includes(target) : skill ? path.hasSkill(target) : path.hasTalent(target))
    rank = attribute ? p.stats[target][1] : skill ? findSkill(p, target)?.rank || 0 : countTalent(p, target)
    cost = price(mode, rank)
    if (talent && base(target) === "магия хаоса") cost = 100
    if (!inside && path) {
      if (!talent) cost *= 2
      warning = talent ? "Вне ступени. Требуются «Необычные штудии»." : "Вне карьеры. Цена удвоена."
    }
    if (!path) warning = "Укажите карьеру или согласуйте стоимость с ведущим."
    label = (attribute ? attrs[target][0] : target) + " · " + rank + " → " + (rank + 1)
    if (attribute) data.stats = { ...p.stats, [target]: [p.stats[target][0], rank + 1] }
    if (skill) data.skills = bumpSkill(p.skills, target, 1)
    if (talent) {
      if (rank >= talentMax(p, target)) block = "Достигнут предел таланта"
      data = addTalent(p, target)
      if (base(target) === "магия хаоса") data.extra = { ...p.extra, Порча: p.extra.Порча + 1 }
    }
    const small = /халфлинг|полурослик/i.test(hero.species)
    const diff = wounds({ ...p, ...data }, small) - wounds(p, small)
    if (diff) {
      data.max = Math.max(0, p.max + diff)
      data.hp = Math.max(0, Math.min(data.max, p.hp + diff))
    }
  }
  if (magic) {
    label = "Изучено · " + value
    const old = p.spells.find((t) => t.name === value)
    if (old?.learned) block = "Уже изучено"
    cost = spellCost(p, item)
    const required =
      item.group === "Благословения"
        ? "Благословение"
        : item.cv == null
          ? "Божественное вмешательство"
          : item.group === "Простейшие заклинания"
            ? "Простейшая магия"
            : "Школа магии"
    if (!p.talents.some((v) => base(v.name) === base(required)))
      warning = "Нужен талант «" + required + "» или разрешение ведущего."
    data.spells = old
      ? p.spells.map((t) => (t === old ? { ...t, learned: true } : t))
      : [{ ...entry("spells", value), learned: true }, ...p.spells]
  }
  if (career) {
    if (!dest) block = "Выберите карьеру"
    else {
      const level = dest.levels[lv - 1],
        newJob = path?.job !== dest
      if (!newJob && lv === path.lv) block = "Текущая ступень"
      if (path && ((newJob && lv !== 1) || (!newJob && lv > path.lv + 1)))
        warning = "Особый переход с разрешения ведущего."
      cost = path ? (path.done ? 100 : 200) + (path.job.group === dest.group ? 0 : 100) : 0
      label = dest.name + " · " + level.name + " · " + level.status
      data = { career: dest.name, level: lv, status: level.status, group: dest.group }
      if (kit) Object.assign(data, applyKit(p, kitList(level.kit)))
    }
  }
  const amount = paid === "" ? cost : num(paid)
  if (!amount && (earn || mode === "other")) block = "Укажите количество ОП"
  if (!earn && amount > p.xp) block = "Не хватает опыта"
  const commit = () => {
    if (block || (warning && !allow)) return
    const line =
      new Date().toLocaleDateString("ru-RU") +
      " · " +
      (earn ? "+" : "−") +
      amount +
      " ОП · " +
      label +
      (note ? " · " + note : "")
    patch({
      ...data,
      xp: p.xp + (earn ? amount : -amount),
      spent: p.spent + (earn ? 0 : amount),
      notes: { ...p.notes, Развитие: (line + "\n" + (p.notes.Развитие || "")).slice(0, 20000) },
    })
    if (career) change("earn")
    n("")
    pay("")
    grant(false)
    msg(line)
  }
  return (
    <div className="growth4">
      <h3>Развитие · {p.xp} ОП</h3>
      {path && (
        <details className="career-info">
          <summary>
            {path.job.name} · {path.lv}. {path.level.name}
          </summary>
          <Ladder key={p.career + p.level} job={path.job} current={path.lv} />
        </details>
      )}
      {path ? (
        <p className="hint">
          Для завершения · по {path.threshold} шагов
          <br />
          Характеристики {path.numStats}/{path.stats.length} · Навыки {path.numSkills}/8 · Талант{" "}
          {path.trained ? "✓" : "0/1"}
        </p>
      ) : (
        <p className="hint">Привяжите карьеру через «Ступень или карьера». Первичная привязка бесплатна.</p>
      )}
      <Field label="Изменение" value={mode} choices={modes} onChange={change} />
      {choices.length > 0 && (
        <>
          <Field
            label="Улучшение"
            value={value}
            choices={choices}
            onChange={(v) => {
              set(v)
              clear()
            }}
          />
          {avail && <small>◆ Доступно по карьере</small>}
          {((skill && item?.spec) || (talent && item?.name.includes("("))) && (
            <Field
              label="Специализация"
              placeholder="Уточнить при необходимости"
              value={spec}
              onChange={(v) => {
                s(v)
                pay("")
                grant(false)
              }}
            />
          )}
          {item && <p className="hint">{detail(mode, item)}</p>}
          {magic && (
            <p className="hint">
              При расчёте учитываются отмеченные как изученные записи того же раздела. Первые простейшие
              заклинания по рейтингу Силы воли бесплатны. Уточните школу и особые условия у ведущего.
            </p>
          )}
        </>
      )}
      {career && (
        <>
          <CareerChoice
            job={dest}
            onChange={(c) => {
              d(c)
              l(c === path?.job ? Math.min(4, path.lv + 1) : 1)
              clear()
            }}
          />
          {dest && (
            <>
              <Field
                label="Ступень"
                choices={dest.levels.map((v, i) => [i + 1, i + 1 + ". " + v.name])}
                value={lv}
                onChange={(v) => {
                  l(+v)
                  clear()
                }}
              />
              <Ladder key={dest.name + lv} job={dest} current={lv} />
              <label>
                <input type="checkbox" checked={kit} onChange={() => want(!kit)} /> Внести имущество ступени в
                лист
              </label>
            </>
          )}
        </>
      )}
      {warning && (
        <div className="hint">
          <p>{warning}</p>
          <label>
            <input type="checkbox" checked={allow} onChange={() => grant(!allow)} /> Согласовано с ведущим
          </label>
        </div>
      )}
      {!earn && mode !== "other" && (
        <p className="hint">
          {label} · Расчёт {cost} ОП
        </p>
      )}
      <div className="form-grid blockspace">
        <Field
          number
          label={earn ? "Награда" : "Стоимость в ОП"}
          value={paid === "" ? cost : paid}
          onChange={pay}
        />
        <Field label="Причина" value={note} onChange={n} />
      </div>
      <button
        className="btn primary full blockspace"
        disabled={!!block || (!!warning && !allow)}
        onClick={commit}
      >
        {block || (earn ? "Начислить" : career ? "Подтвердить переход" : "Купить улучшение")}
      </button>
      {message && (
        <p className="hint" role="status">
          {message}
        </p>
      )}
      <details>
        <summary>История · потрачено {p.spent} ОП</summary>
        <p className="hint logbook">{p.notes.Развитие || "Покупок пока нет"}</p>
      </details>
    </div>
  )
}
