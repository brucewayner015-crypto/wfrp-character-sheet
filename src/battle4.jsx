import React, { useState } from "react"
import { Field, Modal, Panel, Step, Die } from "./ui"
import { keys, num, stat, skillValue, attrs } from "./data"
import { core, definition, damage, resolve4, bonus, findSkill, zones, pairs, countTalent } from "./rules4"
import { Source } from "./career4"
const brawl = core.weapons.find((v) => v.name === "Безоружная атака")
const random = () => 1 + Math.floor(Math.random() * 100)
const sl = (t) => (t.sl > 0 ? "+" + t.sl : t.sl === 0 && t.ok ? "+0" : String(t.sl))
const exceptional = (t) => (!t?.double ? "" : t.ok ? " · Критическое попадание" : " · Неудачный промах")
const mods = [
  [0, "Обычная · 0"],
  [60, "Элементарная +60"],
  [40, "Лёгкая +40"],
  [20, "Заурядная +20"],
  [-10, "Трудная −10"],
  [-20, "Тяжёлая −20"],
  [-30, "Безумная −30"],
]
const styleOptions = [
  ["normal", "Обычная атака"],
  ["aim", "Прицельный удар −20"],
  ["charge", "С разгона · +1 преимущество"],
  ["off", "Второй рукой"],
  ["dual", "Двойная атака"],
  ["horse", "Верхом"],
  ["grab", "Захват"],
  ["hold", "Клинч · Сила"],
  ["custom", "Особая атака"],
]
const profileArmor = (enemy) => +(enemy?.traits.find((s) => s.startsWith("броня"))?.match(/\d+/)?.[0] || 0)
const attacks = (enemy) => enemy?.traits.filter((t) => /\+\d/.test(t)) || []
export function CombatPanel({ p, open, patch }) {
  return (
    <Panel title="Атаки и защита" cls="span">
      <div className="line4">
        <span>Преимущество · +{10 * p.extra.Преимущество}</span>
        <Step
          value={p.extra.Преимущество}
          label="Преимущество в бою"
          onChange={(v) => patch({ extra: { ...p.extra, Преимущество: v } })}
        />
      </div>
      <div className="wrap-buttons">
        <button className="btn primary" onClick={() => open("attack", {})}>
          <Die />
          Атаковать
        </button>
        <button className="btn ghost" onClick={() => open("attack", { incoming: true })}>
          Защититься
        </button>
        <button className="btn ghost" onClick={() => open("attack", { enemy: "Волки", incoming: true })}>
          Бестиарий · {core.creatures.length}
        </button>
        <button className="btn ghost" onClick={() => open("table", 0)}>
          Травмы и мутации
        </button>
        <button className="btn ghost" onClick={() => open("table", 9)}>
          Черты и свойства
        </button>
      </div>
    </Panel>
  )
}
export function Attack({ p, o, patch, close, initial, log }) {
  const [incoming, dir] = useState(!!initial.incoming),
    [foe, choose] = useState(initial.enemy || ""),
    [strike, pick] = useState(""),
    [weapon, arm] = useState(initial.weapon || p.weapons[0]?.id || "none")
  const [style, styleSet] = useState("normal"),
    [zone, z] = useState(3),
    [difficulty, level] = useState(0),
    [dodge, dod] = useState(false),
    [opposed, opp] = useState(null),
    [ranged, range] = useState(null)
  const [edits, set] = useState({}),
    [out, show] = useState(null),
    [applied, apply] = useState(false)
  const [second, chooseSecond] = useState("none")
  const enemy = core.creatures.find((v) => v.name === foe)
  const monster = strike || attacks(enemy)[0] || ""
  const w = p.weapons.find((t) => t.id === weapon),
    v = w ? definition("weapons", w.name) : brawl
  const shoot =
    !incoming && ["grab", "hold", "charge"].includes(style)
      ? false
      : incoming
        ? (ranged ?? /языком|дыхание|стрельба/.test(monster))
        : (ranged ?? !!v?.ranged)
  const grip = !incoming && style === "hold",
    grab = !incoming && style === "grab"
  const skill = grip
    ? "Сила"
    : incoming && dodge
      ? "Уклонение"
      : grab
        ? brawl.skill
        : !incoming && ranged !== null && shoot !== !!v?.ranged
          ? shoot
            ? "Стрельба"
            : "Рукопашный бой (основное)"
          : v?.skill || (shoot && !incoming ? "Стрельба" : "Рукопашный бой (основное)")
  const sk = findSkill(p, skill)
  const own = grip
    ? stat(p, "S")
    : sk
      ? skillValue(p, "4", sk)
      : stat(p, incoming && dodge ? "Ag" : !incoming && shoot ? "BS" : "WS")
  const enemyBase = Number(enemy?.stats[grip ? 3 : incoming && shoot ? 2 : 1]) || 30
  const amount = incoming
    ? Number(monster.match(/\+(\d+)/)?.[1] ?? 5)
    : damage(grip ? "РС" : w ? w.value : v.dmg, p)
  const props = [...(v?.q || []), ...(w?.qualities || [])].map((n) => n.toLowerCase())
  const prop = (n) => props.includes(n)
  const talentDamage =
    incoming || grip || grab
      ? 0
      : countTalent(p, shoot ? "Точный выстрел" : "Могучий удар") +
        (style === "charge" ? countTalent(p, "Целеустремлённость") : 0)
  const defaults = {
    own,
    enemyBase,
    mod: bonus(p, o) + (!incoming && prop("меткое") ? 10 : 0),
    dmg: amount === null ? "" : amount + talentDamage,
    tb: incoming ? Math.floor(stat(p, "T") / 10) : Math.floor((Number(enemy?.stats[4]) || 30) / 10),
    ap: incoming ? 0 : Math.max(0, profileArmor(enemy) - (shoot ? countTalent(p, "Верный выстрел") : 0)),
    roll: "",
    defRoll: "",
    roll2: "",
    defRoll2: "",
  }
  const val = { ...defaults, ...edits }
  const fields = (k, label, min = 0, max = 999) => (
    <Field
      label={label}
      number
      min={min}
      max={max}
      value={val[k]}
      onChange={(v) => {
        set({ ...edits, [k]: v })
        show(null)
      }}
    />
  )
  const attackStyle = incoming ? "normal" : style
  const contest = opposed ?? !shoot
  const advantage = p.extra.Преимущество + (attackStyle === "charge" ? 1 : 0)
  const extra =
    attackStyle === "aim"
      ? -20
      : attackStyle === "off"
        ? -Math.max(0, 20 - 10 * countTalent(p, "Амбидекстр"))
        : 0
  const heroTarget =
    +val.own + (incoming && !contest ? 0 : 10 * advantage) + extra + Number(val.mod) + Number(difficulty)
  const target = incoming ? +val.enemyBase : heroTarget
  const reset = () => {
    set({})
    show(null)
    apply(false)
    opp(null)
    range(null)
    level(0)
  }
  const resolve = () => {
    const roll = val.roll ? num(val.roll, 1, 100) : random(),
      defRoll = contest ? (val.defRoll ? num(val.defRoll, 1, 100) : random()) : 0
    const x = resolve4({
      roll,
      defRoll,
      target,
      rawDefense: incoming ? +val.own : +val.enemyBase,
      weak: !incoming && !grip && prop("щадящее"),
      accurate: !incoming && prop("точное"),
      defensive: incoming && !dodge && prop("защитное"),
      impact: !incoming && prop("сокрушающее"),
      raw: incoming ? +val.enemyBase : +val.own,
      defense: incoming ? heroTarget : +val.enemyBase,
      dmg: val.dmg === "" ? null : +val.dmg,
      tb: +val.tb,
      ap: grip ? 0 : incoming ? p.armor.map((n) => Math.max(0, n + Number(val.ap))) : +val.ap,
      zone: attackStyle === "aim" ? zone : -1,
      grab,
    })
    if (incoming && x.loss) x.loss = Math.max(0, x.loss - countTalent(p, "Живучесть"))
    const text = x.tie
      ? "Ничья"
      : !x.hit
        ? "Промах"
        : grab
          ? "Захват · цель обездвижена"
          : zones[x.i] + " · " + (val.dmg === "" ? "особый эффект" : "потеря " + x.loss + " ран")
    const dual = attackStyle === "dual"
    let extraHit = null,
      extraNote = ""
    if (dual) {
      const other = p.weapons.find((t) => t.id === second)
      const secondProfile = other ? definition("weapons", other.name) : brawl
      const secondarySkill = findSkill(p, secondProfile?.skill)
      const baseValue = secondarySkill
        ? skillValue(p, "4", secondarySkill)
        : stat(p, secondProfile?.ranged ? "BS" : "WS")
      const roll2 = val.roll2
        ? num(val.roll2, 1, 100)
        : (roll % 10) * 10 + Math.floor((roll % 100) / 10) || 100
      const defense2 = secondProfile?.ranged ? 0 : val.defRoll2 ? num(val.defRoll2, 1, 100) : random()
      const dmg2 = damage(other ? other.value : brawl.dmg, p)
      extraHit = resolve4({
        roll: roll2,
        defRoll: defense2,
        target:
          baseValue +
          10 * advantage +
          Number(val.mod) +
          Number(difficulty) -
          Math.max(0, 20 - 10 * countTalent(p, "Амбидекстр")),
        raw: baseValue,
        defense: +val.enemyBase,
        dmg: dmg2,
        tb: +val.tb,
        ap: +val.ap,
        zone: -1,
        weak: !!secondProfile?.q.includes("щадящее"),
      })
      extraNote =
        " · Вторая рука · " +
        (other?.name || brawl.name) +
        " · " +
        roll2 +
        " (УУ " +
        sl(extraHit.attack) +
        ")" +
        exceptional(extraHit.attack) +
        (defense2 ? " · Защита " + defense2 : "") +
        " · " +
        (extraHit.tie
          ? "Ничья"
          : !extraHit.hit
            ? "Промах"
            : zones[extraHit.i] +
              (dmg2 === null ? " · особый эффект" : " · потеря " + extraHit.loss + " ран"))
    }
    const note =
      "УУ " +
      sl(x.attack) +
      exceptional(x.attack) +
      (x.counter ? " · Защита " + defRoll + " (УУ " + sl(x.counter) + ")" + exceptional(x.counter) : "") +
      " · " +
      text +
      extraNote
    show({ ...x, extraHit, roll, defRoll, text, note })
    requestAnimationFrame(() => {
      const dialog = document.querySelector("dialog.combat4")
      if (dialog) dialog.scrollTop = dialog.scrollHeight
    })
    log({
      id: Date.now(),
      title: incoming
        ? "Защита · " + (monster || foe || "атака")
        : "Атака · " + (w?.name || v?.name || skill),
      big: roll,
      ok: incoming ? !x.hit : x.hit || !!extraHit?.hit,
      note,
    })
    apply(false)
  }
  const commit = () => {
    const lose = incoming && out.loss > 0
    const won = incoming ? !out.hit : out.hit || out.extraHit?.hit
    const next =
      out.tie && !out.extraHit?.hit
        ? advantage
        : won
          ? incoming && !contest
            ? advantage
            : advantage + 1
          : contest || lose
            ? 0
            : advantage
    patch({
      extra: { ...p.extra, Преимущество: next },
      ...(lose ? { hp: Math.max(0, p.hp - out.loss), previous: p.hp } : {}),
    })
    apply(true)
  }
  return (
    <Modal title={incoming ? "Защита и бестиарий" : "Атака"} close={close} wide skin="combat4">
      <div className="seg">
        {["Атаковать", "Защищаться"].map((n, i) => (
          <button
            key={i}
            className={+incoming === i ? "active" : ""}
            onClick={() => {
              dir(!!i)
              reset()
              styleSet("normal")
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="form-grid">
        <Field
          label="Противник"
          value={foe}
          choices={[["", "Свой противник"], ...pairs(core.creatures.map((t) => t.name))]}
          onChange={(n) => {
            choose(n)
            pick("")
            reset()
          }}
        />
        {incoming ? (
          <Field
            label="Атака противника"
            value={monster}
            choices={attacks(enemy).length ? pairs(attacks(enemy)) : [["", "Произвольная"]]}
            onChange={(v) => {
              pick(v)
              reset()
            }}
          />
        ) : (
          <Field
            label="Приём"
            value={style}
            choices={styleOptions}
            onChange={(v) => {
              styleSet(v)
              reset()
            }}
          />
        )}
      </div>
      {enemy && (
        <details className="career-info">
          <summary>
            {enemy.name} · {enemy.stats[11]} ран · КБ {profileArmor(enemy)}
          </summary>
          <div className="sum4">
            {keys("4").map((k, i) => (
              <span key={k}>
                {attrs[k][0]} <b>{enemy.stats[i + 1]}</b>
              </span>
            ))}
          </div>
          <p>{enemy.traits.join(" · ")}</p>
          <small>Дополнительно · {enemy.optional.join(", ")}</small> <Source v={enemy} />
        </details>
      )}
      <div className="form-grid">
        <Field
          label={incoming ? "Способ защиты" : "Профиль атаки"}
          value={incoming && dodge ? "dodge" : weapon}
          choices={[
            ...(incoming ? [["dodge", "Уклонение"]] : []),
            ["none", brawl.name],
            ...p.weapons.map((t) => [t.id, t.name]),
          ]}
          onChange={(s) => {
            dod(s === "dodge")
            if (s !== "dodge") arm(s)
            reset()
          }}
        />
        <Field
          label="Тип атаки"
          value={shoot ? "r" : "m"}
          choices={[
            ["m", "Ближняя"],
            ["r", "Дистанционная"],
          ]}
          onChange={(s) => {
            reset()
            range(s === "r")
          }}
        />
        {attackStyle === "dual" && (
          <Field
            label="Вторая рука"
            value={second}
            onChange={(v) => {
              chooseSecond(v)
              show(null)
            }}
            choices={[["none", brawl.name], ...p.weapons.map((t) => [t.id, t.name])]}
          />
        )}
        {attackStyle === "aim" && (
          <Field
            label="Зона"
            value={zone}
            choices={zones.map((v, i) => [i, v])}
            onChange={(v) => {
              z(+v)
              show(null)
            }}
          />
        )}
      </div>
      <p className="hint">
        {skill} · {own} {!sk?.rank && !grip ? " · Без шагов навыка, проверьте доступность" : ""}
        {!incoming && w ? " · " + w.note : ""} {w?.qualities?.join(" · ")}
      </p>
      {attackStyle === "dual" && (
        <p className="hint">
          {!countTalent(p, "Двойная атака") ? "Нужен талант «Двойная атака». " : ""}Второй бросок
          переворачивает цифры первого. При травме укажите бросок таблицы вручную. До следующего хода защита
          −10. За обе атаки даётся максимум одно преимущество.
        </p>
      )}
      {attackStyle === "horse" && (
        <p className="hint">
          Для боя верхом проверьте размер скакуна и ограничение навыком верховой езды. Поправки можно внести
          ниже.
        </p>
      )}
      <label>
        <input
          type="checkbox"
          checked={contest}
          onChange={() => {
            opp(!contest)
            show(null)
          }}
        />{" "}
        Встречная проверка
      </label>
      <div className="form-grid blockspace">
        {(!incoming || contest) && fields("own", incoming ? "Моя защита" : "Моя атака")}
        {(incoming || contest) &&
          fields("enemyBase", incoming ? "Атака противника · цель" : "Защита противника")}
        {(!incoming || contest) && (
          <>
            <Field
              label="Сложность"
              choices={mods}
              value={difficulty}
              onChange={(v) => {
                level(+v)
                show(null)
              }}
            />
            {fields("mod", "Моя поправка", -999)}
          </>
        )}
        {!grab && (
          <>
            {fields("dmg", "Базовый урон")}
            {fields("tb", "Рейтинг Выносливости цели")}
            {!grip && fields("ap", incoming ? "Поправка к моей броне" : "Броня цели", incoming ? -999 : 0)}
          </>
        )}
      </div>
      <p className="hint">
        Цель атаки {target}
        {contest ? " · Защита " + (incoming ? heroTarget : val.enemyBase) : ""} · Учитываются преимущества.
        Особые свойства, таланты и условия укажите в поправках.
      </p>
      <details>
        <summary>Ввести свои броски d100</summary>
        <div className="form-grid">
          {fields("roll", "Кубик атаки", 1, 100)}
          {contest && fields("defRoll", "Кубик защиты", 1, 100)}
          {attackStyle === "dual" && (
            <>
              {fields("roll2", "Вторая атака", 1, 100)}
              {fields("defRoll2", "Вторая защита", 1, 100)}
            </>
          )}
        </div>
      </details>
      {out && (
        <div className="roll-result" role="status">
          <strong>{out.roll}</strong>
          <b>{out.note}</b>
          {out.loss > 0 && (
            <small>
              Урон {out.dmg} + УУ {out.margin} − Выносливость {val.tb} − КБ {out.protection}{" "}
              {incoming && countTalent(p, "Живучесть") > 0 ? " · Учтена живучесть" : ""}
            </small>
          )}
          <button className="btn ghost" disabled={applied} onClick={commit}>
            {applied ? "Учтено" : incoming && out.loss ? "Учесть раны и преимущество" : "Учесть преимущество"}
          </button>
        </div>
      )}
      <button className="btn primary full blockspace" onClick={resolve}>
        <Die />
        {out ? "Повторить" : "Рассчитать атаку"}
      </button>
    </Modal>
  )
}
