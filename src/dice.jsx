import { test4 } from "./rules4"
import React, { useState } from "react"
import { Die, Field, Modal, Step } from "./ui"
import { eds } from "./data"
import { History } from "lucide-react"
const random = (sides) => {
  const r = new Uint32Array(1)
  do {
    crypto.getRandomValues(r)
  } while (r[0] >= Math.floor(4294967296 / sides) * sides)
  return (r[0] % sides) + 1
}
export function Dice({ e, close, check, history, log }) {
  const [difficulty, level] = useState(0)
  const context = check || {}
  const [channel, setChannel] = useState(0)
  const [kind, pick] = useState(
    context.free
      ? "free"
      : check
        ? e === "3"
          ? "symbols"
          : e === "ow"
            ? "pool"
            : "test"
        : e === "3"
          ? "symbols"
          : e === "ow"
            ? "pool"
            : "free",
  )
  const [sides, setSides] = useState(context.sides || "100"),
    [amount, setAmount] = useState(1),
    [mod, setMod] = useState(context.mod || 0),
    [goal, setGoal] = useState(context.target ?? 40)
  const [count, setCount] = useState(context.count || 3),
    [threshold, setThreshold] = useState(context.target ?? 3),
    [needed, setNeeded] = useState(1)
  const [out, setOut] = useState(null),
    [symbols, setSym] = useState([0, 0, 0, 0, 0, 0])
  const kinds = [
    ["free", "Кубики"],
    e === "3" ? ["symbols", "Символы"] : e === "ow" ? ["pool", "Пул d10"] : ["test", "Проверка"],
  ]
  const title = kind === "free" ? "Бросок кубиков" : context.name || "Проверка · " + eds[e][1]
  const roll = (ev) => {
    ev.preventDefault()
    const result = { id: Date.now(), title }
    if (kind === "symbols") {
      const [s, f, b, n, c, h] = symbols
      const net = s + c - f
      result.big = net > 0 ? "Успех" : "Провал"
      result.note =
        "Успехи за вычетом неудач — " +
        net +
        " · Баланс благ и бед — " +
        (b - n) +
        " · Кометы — " +
        c +
        " · Хаос — " +
        h
      result.ok = net > 0
    } else if (kind === "test") {
      const v = random(100),
        target = Number(goal) + Number(mod) + difficulty
      const success = e === "4" || e === "5" ? v <= 5 || (v <= target && v < 96) : v <= target
      result.big = v
      result.note = (success ? "Успех" : "Провал") + " · Цель " + target
      if (["4", "5"].includes(e)) {
        let sl = Math.floor(target / 10) - Math.floor(v / 10)
        if ((success && sl < 0) || (!success && sl > 0)) sl = 0
        if (e === "4") sl = test4(v, target).sl
        result.note += " · Уровень успеха " + (sl > 0 ? "+" : "") + sl
        if (context.cast) {
          const { prayer, cv, sin } = context.cast
          if (prayer && (v % 10 <= sin || (!success && v % 11 === 0)))
            result.note += " · Проверьте божественный гнев"
          const cast = success && (prayer || sl + Number(channel) >= cv)
          result.ok = cast
          result.note +=
            " · " +
            (prayer
              ? cast
                ? "Молитва услышана"
                : "Нет ответа"
              : (cast ? "Сотворено" : "Не сотворено") + " · Нужно " + cv + " УУ")
          if ((v === 100 || v % 11 === 0) && !prayer)
            result.note += success ? " · Критическое сотворение" : " · Магическая отдача"
        }
      }
      result.ok ??= success
    } else {
      const pool = kind === "pool"
      const arr = Array.from({ length: pool ? count : amount }, () => random(pool ? 10 : Number(sides)))
      const total = arr.reduce((s, v) => s + v, 0) + Number(mod)
      const hits = arr.filter((x) => x <= threshold).length
      result.big = pool ? hits : total
      result.note = pool
        ? (hits >= needed ? "Успех" : "Провал") +
          " · Успехов " +
          hits +
          " из " +
          count +
          " при цели ≤ " +
          threshold
        : amount + "d" + sides + (+mod ? " " + (+mod > 0 ? "+ " : "− ") + Math.abs(mod) : "")
      if (pool) result.ok = hits >= needed
      if (arr.length > 1 || pool || +mod) result.dice = arr.join(" · ")
    }
    setOut(result)
    log(result)
  }
  return (
    <Modal title={title} close={close}>
      <div className="seg">
        {kinds.map(([k, t]) => (
          <button
            type="button"
            className={kind === k ? "active" : ""}
            key={k}
            onClick={() => {
              pick(k)
              setOut(null)
              setMod(0)
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <form onSubmit={roll}>
        {kind === "free" && (
          <>
            <div className="die-grid">
              {["4", "6", "8", "10", "12", "20", "100"].map((v) => (
                <button
                  type="button"
                  key={v}
                  onClick={() => setSides(v)}
                  className={sides === v ? "picked" : ""}
                >
                  d{v}
                </button>
              ))}
            </div>
            <div className="form-grid">
              <Field label="Количество" number max={50} min={1} value={amount} onChange={setAmount} />
              <Field label="Модификатор суммы" number min={-999} max={999} value={mod} onChange={setMod} />
            </div>
          </>
        )}
        {kind === "test" && context.cast && (
          <>
            <p className="hint">
              {context.cast.skill} ·{" "}
              {context.cast.trained ? "Обучен" : "Нет шагов навыка. Согласуйте с ведущим."}{" "}
              {context.cast.effect}
            </p>
            {!context.cast.prayer && (
              <Field
                label={"Накоплено УУ · нужно " + context.cast.cv}
                number
                value={channel}
                onChange={(v) => {
                  setChannel(v)
                  setOut(null)
                }}
              />
            )}
          </>
        )}
        {kind === "test" && (
          <>
            <div className="form-grid">
              <Field label="Значение" number value={goal} max={9999} onChange={setGoal} />
              <Field label="Модификатор" number min={-999} max={999} value={mod} onChange={setMod} />
            </div>
            {e === "4" && (
              <div className="blockspace">
                <Field
                  label="Сложность проверки"
                  choices={[
                    [60, "Элементарная +60"],
                    [40, "Лёгкая +40"],
                    [20, "Заурядная +20"],
                    [0, "Серьёзная +0"],
                    [-10, "Трудная −10"],
                    [-20, "Тяжёлая −20"],
                    [-30, "Безумная −30"],
                  ]}
                  value={difficulty}
                  onChange={(v) => {
                    level(+v)
                    setOut(null)
                  }}
                />
                <small>
                  Шпаргалка WFRP 4 ·{" "}
                  {window.Sheet ? (
                    "wfb.lol"
                  ) : (
                    <a href="https://wfb.lol/#wfrp-qref" target="_blank" rel="noopener noreferrer">
                      wfb.lol ↗
                    </a>
                  )}
                </small>
              </div>
            )}
            <p className="hint">Проверка d100 · Цель с учётом модификатора {+goal + +mod + difficulty}</p>
          </>
        )}
        {kind === "pool" && (
          <>
            <div className="form-grid">
              <Field
                label="Характеристика (число d10)"
                number
                min={1}
                max={50}
                value={count}
                onChange={setCount}
              />
              <Field label="Навык (порог)" number max={10} value={threshold} onChange={setThreshold} />
              <Field label="Нужно успехов" number full min={1} max={50} value={needed} onChange={setNeeded} />
            </div>
            <p className="hint">Каждый результат не выше значения навыка даёт успех.</p>
          </>
        )}
        {kind === "symbols" && (
          <>
            <p className="hint">
              {check ? "Характеристика " + context.count + " · Обучение " + (context.rank || 0) + ". " : ""}
              Бросьте особые кубики за столом и внесите символы. Комета здесь считается успехом. Остальные
              эффекты карты учитывайте вручную.
            </p>
            {["Успехи", "Неудачи", "Блага", "Беды", "Кометы", "Звёзды Хаоса"].map((l, i) => (
              <div className="row" key={l}>
                {l}
                <Step
                  label={l}
                  value={symbols[i]}
                  onChange={(v) => setSym(symbols.map((s, j) => (i === j ? v : s)))}
                />
              </div>
            ))}
          </>
        )}
        {out && (
          <div className={"roll-result " + (out.ok === false ? "fail" : "")} key={out.id} role="status">
            <strong>{out.big}</strong>
            <b>{out.note}</b>
            {out.dice && <small>{out.dice}</small>}
          </div>
        )}
        <button type="submit" className="btn primary full roll-button">
          <Die />
          {kind === "symbols"
            ? "Подсчитать"
            : (out ? "Бросить ещё раз" : "Бросить") +
              (kind === "test"
                ? " d100"
                : kind === "free"
                  ? " " + amount + "d" + sides
                  : " " + count + "d10")}
        </button>
      </form>
      {history.length > 0 && (
        <>
          <hr />
          <h3>
            <History size={17} /> История бросков
          </h3>
          {history.slice(0, 40).map((x) => (
            <div className="row history" key={x.id}>
              <span>
                {x.title}
                <small>{x.note}</small>
              </span>
              <b>{x.big}</b>
            </div>
          ))}
        </>
      )}
    </Modal>
  )
}
