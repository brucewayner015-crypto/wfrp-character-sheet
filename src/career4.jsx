import React, { useState } from "react"
import { Field, Modal, Portrait, editionChoices, Die } from "./ui"
import { races } from "./library"
import { num, keys, attrs, character, stat } from "./data"
import {
  core,
  schema,
  pairs,
  entry,
  bumpSkill,
  addTalent,
  wounds,
  norm,
  same,
  definition,
  detail,
} from "./rules4"
export function Source({ v }) {
  if (!v?.ref) return null
  return (
    <a
      className="under"
      target={window.Sheet ? "_self" : "_blank"}
      rel="noopener noreferrer"
      href={"https://wfb.lol/#" + v.ref}
    >
      wfb.lol
    </a>
  )
}
export function Ladder({ job, current = 1 }) {
  const [view, set] = useState(current)
  const level = job.levels[view - 1]
  return (
    <div className="career4">
      <div className="line4">
        <b>
          {job.group} · {job.name}
        </b>{" "}
        <Source v={job} />
      </div>
      <div className="stages4">
        {job.levels.map((v, i) => (
          <button key={i} aria-pressed={i + 1 === view} onClick={() => set(i + 1)}>
            {i + 1}
            {i + 1 === current ? " •" : ""}
          </button>
        ))}
      </div>
      <strong>
        {level.name} · {level.status}
      </strong>
      <p>
        <b>Характеристики</b>{" "}
        {schema(job, view)
          .map((k) => attrs[k][0])
          .join(", ")}
      </p>
      <p>
        <b>{view === 1 ? "Навыки" : "Новые навыки"}</b> {level.skills.join(", ")}
      </p>
      <p>
        <b>Таланты</b> {level.talents.join(", ")}
      </p>
      <p>
        <b>Имущество</b> {level.kit}
      </p>
    </div>
  )
}
export function CareerChoice({ job, onChange, race }) {
  const [group, g] = useState(""),
    [query, q] = useState("")
  const matches = (a, b) =>
    core.careers.filter(
      (v) =>
        (!a || v.group === a) &&
        norm([v.name, v.en, ...v.levels.map((x) => x.name)].join(" ")).includes(norm(b)),
    )
  const listed = matches(group, query)
  const filter = (a, b) => {
    g(a)
    q(b)
    const next = matches(a, b)
    if (next.length && !next.includes(job)) onChange(next[0])
  }
  const roll = race && job?.roll[race.id]
  return (
    <>
      <div className="form-grid">
        <Field
          label="Класс"
          choices={[["", "Все 8 классов"], ...pairs(Object.keys(core.classGear))]}
          value={group}
          onChange={(v) => filter(v, query)}
        />
        <Field type="search" label="Поиск карьеры" value={query} onChange={(v) => filter(group, v)} />
      </div>
      {listed.length ? (
        <Field
          label="Карьера"
          value={job?.name || ""}
          choices={[
            ...(!job ? [["", "Выберите карьеру"]] : []),
            ...listed.map((c) => [c.name, c.name + " · " + c.group]),
          ]}
          onChange={(v) => onChange(core.careers.find((x) => x.name === v))}
        />
      ) : (
        <p className="hint">Совпадений нет. Текущая карьера сохранена.</p>
      )}
      <div className="line4">
        <small>Найдено {listed.length} из 64</small>
        {(group || query) && (
          <button className="under" onClick={() => filter("", "")}>
            Сбросить фильтры
          </button>
        )}
      </div>
      {roll && (
        <p className="hint">
          {roll === "-" ? "Вне таблицы народа. Согласуйте с ведущим." : "Для этого народа · d100 " + roll}
        </p>
      )}
    </>
  )
}
const die = (n) => 1 + Math.floor(Math.random() * n)
function randomJob(species) {
  const v = die(100)
  return (
    core.careers.find((t) => {
      const [a, b] = t.roll[species.id].split("-")
      return a && v >= +a && v <= +(b || a)
    }) || core.careers[0]
  )
}
function options(race) {
  let known = race.talents.map((a) => a[0])
  const n = race.id === "human" ? 3 : race.id === "halfling" ? 2 : 0
  for (let i = 0; i < n; i++) {
    let name
    do {
      const v = die(100)
      name = core.randomTalents.find(([max]) => v <= max)[1]
    } while (known.includes(name))
    known.push(name)
  }
  return known
}
const distribute = (names, total = 40) =>
  Object.fromEntries(
    names.map((s, i) => [s, Math.floor(total / names.length) + (i < total % names.length ? 1 : 0)]),
  )
const sum = (d) => Object.values(d).reduce((a, b) => a + num(b), 0)
function Allocation({ names, values, set, min = 0, max = 10, total }) {
  return (
    <>
      <div className="line4">
        <b>
          Распределено {sum(values)} из {total}
        </b>
        <button className="under" onClick={() => set(distribute(names, total))}>
          Поровну
        </button>
      </div>
      {names.map((n) => (
        <div className="line4 alloc4" key={n}>
          <span>{attrs[n]?.[0] || n}</span>
          <input
            aria-label={"Рост · " + (attrs[n]?.[0] || n)}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={values[n] ?? 0}
            onChange={(ev) =>
              set({ ...values, [n]: ev.target.value === "" ? "" : num(ev.target.value, min, max) })
            }
          />
        </div>
      ))}
    </>
  )
}
export function kitList(str) {
  return str
    .split(/, (?!но |а |[^()]*\))/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      const n = t === "баклер" ? "Щит (баклер)" : t
      const w = definition("weapons", n),
        g = definition("gear", n)
      return w ? ["weapons", w.name] : ["gear", g?.name || n[0].toUpperCase() + n.slice(1)]
    })
}
export function applyKit(p, list) {
  const gear = [...p.gear],
    weapons = [...p.weapons]
  for (const [k, n] of list) {
    const arr = k === "weapons" ? weapons : gear
    const found = arr.findIndex((x) => same(x.name, n))
    if (found < 0) arr.push(entry(k, n))
    else if (k === "gear") arr[found] = { ...arr[found], value: String(num(arr[found].value) + 1) }
  }
  return { gear, weapons }
}
const fresh = [5, 5, 5, 3, 3, 3, 0, 0, 0, 0, 0, 0]
export function Builder4({ add, close, change, roll }) {
  const [i, go] = useState(0),
    [name, n] = useState(""),
    [face, f] = useState("0"),
    [race, r] = useState(0),
    [job, j] = useState(core.careers.find((v) => v.name === "Маг"))
  const [stats, s] = useState(() => roll(races[0])),
    [xp, x] = useState(0),
    [fate, fa] = useState(1),
    [origin, ori] = useState(fresh),
    [gifts, gift] = useState(() => options(core.species[0]))
  const level = job.levels[0],
    primary = schema(job, 1),
    folk = core.species[race]
  const [skills, sk] = useState(() => distribute(level.skills)),
    [adv, ad] = useState(() => distribute(primary, 5)),
    [talent, a] = useState(level.talents[0]),
    [spell, sp] = useState(""),
    [money, m] = useState(() => Array.from({ length: 12 }, () => die(10)))
  const [randomId, rerandom] = useState(0)
  const chooseJob = (c) => {
    j(c)
    sk(distribute(c.levels[0].skills))
    ad(distribute(schema(c, 1), 5))
    a(c.levels[0].talents[0])
    sp("")
    m(Array.from({ length: 12 }, () => die(10)))
  }
  const changeRace = (idx) => {
    r(idx)
    ori(fresh)
    gift(options(core.species[idx]))
    s(roll(races[idx]))
    fa(1)
  }
  const h = character("4"),
    p = h.pages["4"]
  p.skills = core.skills
    .filter((t) => t.group === "Общие")
    .map((t) => entry("skills", t.name === "Рукопашный бой" ? "Рукопашный бой (основное)" : t.name))
  Object.assign(h, { name: name.trim(), species: races[race], portrait: face })
  const status = level.status.split(" "),
    cash = +status[1]
  Object.assign(p, {
    career: job.name,
    group: job.group,
    status: level.status,
    xp: num(xp),
    stats: Object.fromEntries(keys("4").map((k) => [k, [num(stats[k][0]), num(adv[k])]])),
    res: {
      Судьба: folk.fate + fate,
      Удача: folk.fate + fate,
      Стойкость: folk.res + folk.extra - fate,
      Решимость: folk.res + folk.extra - fate,
    },
    money:
      status[0] === "Медь"
        ? [0, 0, sum(money.slice(0, 2 * cash))]
        : status[0] === "Серебро"
          ? [0, sum(money.slice(0, cash)), 0]
          : [cash, 0, 0],
  })
  p.extra.Движение = [4, 3, 3, 5, 5][race]
  for (const t of new Set([...gifts, talent])) Object.assign(p, addTalent(p, t))
  for (const [idx, d] of origin.entries()) if (d) p.skills = bumpSkill(p.skills, folk.skills[idx], d)
  for (const [v, d] of Object.entries(skills)) if (+d) p.skills = bumpSkill(p.skills, v, num(d))
  p.max = p.hp = wounds(p)
  if (spell) p.spells = [{ ...entry("spells", spell), learned: true }]
  const kit = core.classGear[job.group] + ", " + level.kit
  Object.assign(p, applyKit(p, kitList(kit)))
  const filled = origin.filter((v) => v === 5).length === 3 && origin.filter((v) => v === 3).length === 3
  const reasons = [
    !name.trim() && "Укажите имя",
    sum(adv) !== 5 ? "Распределите 5 шагов" : !p.hp && "Проверьте характеристики",
    !filled
      ? "Выберите по три навыка на +5 и +3"
      : sum(skills) !== 40
        ? "Распределите 40 шагов"
        : new Set([...gifts, talent]).size !== gifts.length + 1 &&
          "Таланты совпали. Выберите другой или перебросьте случайные.",
    false,
  ]
  return (
    <Modal title="Конструктор героя" wide close={close} skin="builder4">
      <div className="progressline">
        {["Облик", "Профиль", "Обучение", "Итог"].map((t, k) => (
          <span key={t} className={k <= i ? "lit" : ""}>
            {k + 1}. {t}
          </span>
        ))}
      </div>
      {i === 0 && (
        <>
          <div className="face-options">
            {["0", "1", "2", ""].map((v, k) => (
              <button
                key={k}
                aria-label={"Облик " + (k + 1)}
                className={face === v ? "picked" : ""}
                onClick={() => f(v)}
              >
                <Portrait value={v} />
              </button>
            ))}
          </div>
          <div className="form-grid">
            <Field label="Редакция" choices={editionChoices} value="4" onChange={change} />
            <Field label="Имя" maxLength={54} value={name} onChange={n} />
          </div>
          <Field
            label="Народ"
            choices={races.map((v, k) => [k, v])}
            value={race}
            onChange={(v) => changeRace(+v)}
          />
          <CareerChoice key={race + "." + randomId} job={job} race={folk} onChange={chooseJob} />
          <button
            className="under"
            onClick={() => {
              const v = die(5) - 1
              rerandom(randomId + 1)
              changeRace(v)
              chooseJob(randomJob(core.species[v]))
              n(["Лоте", "Эмиль", "Марта", "Хельга", "Бруно"][die(5) - 1])
            }}
          >
            <Die /> Случайный герой
          </button>
          <Ladder key={job.name} job={job} />
        </>
      )}
      {i === 1 && (
        <>
          <button className="btn ghost full" onClick={() => s(roll(races[race]))}>
            <Die />
            Перебросить характеристики
          </button>
          <div className="form-grid blockspace">
            {keys("4").map((k) => (
              <Field
                key={k}
                label={attrs[k][0]}
                number
                value={stats[k][0]}
                onChange={(v) => s({ ...stats, [k]: [v === "" ? "" : num(v, 0, 999), 0] })}
              />
            ))}
            <Field label="Свободный опыт" number value={xp} onChange={x} />
            <Field
              label="Доп. очки судьбы"
              choices={Array.from({ length: folk.extra + 1 }, (_, i) => [i, "+" + i + " из " + folk.extra])}
              value={fate}
              onChange={(v) => fa(+v)}
            />
          </div>
          <p className="hint">
            Судьба {p.res.Судьба} · Стойкость {p.res.Стойкость} · Раны {p.hp}. Бонусы талантов учтены в итоге.
          </p>
          <h3>Характеристики карьеры</h3>
          <Allocation names={primary} values={adv} set={ad} max={5} total={5} />
        </>
      )}
      {i === 2 && (
        <>
          <h3>Обучение · {level.name}</h3>
          <Field label="Талант карьеры" choices={pairs(level.talents)} value={talent} onChange={a} />
          <p className="hint">{detail("talents", definition("talents", talent))}</p>
          <Field
            label="Заклинание или молитва"
            choices={[["", "Нет"], ...core.spells.map((v) => [v.name, v.name + " · " + v.group])]}
            value={spell}
            onChange={sp}
          />
          <Allocation names={level.skills} values={skills} set={sk} total={40} />
          <h3 className="blockspace">Народ · {races[race]}</h3>
          <div className="form-grid">
            {gifts.map((v, k) => (
              <Field
                key={k}
                label={(folk.talents[k] ? "Талант народа " : "Случайный талант ") + (k + 1)}
                value={v}
                choices={pairs(folk.talents[k] || core.randomTalents.map((t) => t[1]))}
                onChange={(u) => gift(gifts.map((t, z) => (z === k ? u : t)))}
              />
            ))}
          </div>
          {gifts.length > folk.talents.length && (
            <button
              className="under"
              onClick={() =>
                gift([...gifts.slice(0, folk.talents.length), ...options(folk).slice(folk.talents.length)])
              }
            >
              Перебросить случайные таланты
            </button>
          )}
          <p className="hint">
            Три навыка по +5, ещё три по +3. При совпадении с карьерой шаги складываются.
          </p>
          {folk.skills.map((v, k) => (
            <div className="line4" key={v}>
              <span>{v}</span>
              <select
                aria-label={"Народ · " + v}
                value={origin[k]}
                onChange={(e) => ori(origin.map((n, j) => (j === k ? +e.target.value : n)))}
              >
                {[0, 3, 5].map((d) => (
                  <option key={d} value={d}>
                    +{d}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </>
      )}
      {i === 3 && (
        <>
          <h3>
            {name} · {races[race]}
          </h3>
          <p>
            {job.name} · {level.name} · {level.status}
          </p>
          <p className="hint">
            {p.hp} ран · {p.xp} ОП · {p.money.join(" / ")} (золото, серебро, медь)
          </p>
          <div className="sum4">
            {keys("4").map((k) => (
              <span key={k}>
                {attrs[k][0]} <b>{stat(p, k)}</b>
              </span>
            ))}
          </div>
          <p>{[...gifts, talent, spell].filter(Boolean).join(" · ")}</p>
          <p className="hint">
            {p.skills
              .filter((v) => v.rank)
              .map((v) => v.name + " +" + v.rank)
              .join(" · ")}
          </p>
          <p>Имущество · {kit}</p>
          <p className="hint">
            Уточните варианты с «или», количества d10 и специализации в листе после создания.
          </p>
        </>
      )}
      {reasons[i] && (
        <p role="status" className="hint">
          {reasons[i]}
        </p>
      )}
      <div className="actions">
        <button className="btn ghost" onClick={() => (i ? go(i - 1) : close())}>
          {i ? "Назад" : "Отмена"}
        </button>
        <button
          className="btn primary"
          disabled={!!reasons[i]}
          onClick={() => {
            if (i === 3) return add(h)
            go(i + 1)
            document.querySelector("dialog")?.scrollTo(0, 0)
          }}
        >
          {i === 3 ? "Создать героя" : "Далее"}
        </button>
      </div>
    </Modal>
  )
}
