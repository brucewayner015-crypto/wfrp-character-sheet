import React, { useState, useEffect } from "react"
import {
  Calculator,
  Map,
  MessageCircle,
  Settings,
  ChevronDown,
  Pencil,
  ChevronUp,
  TrendingUp,
  Swords,
  UserRoundPlus,
} from "lucide-react"
import { Portrait, Die, Step, IconBtn, Field, Modal } from "./ui"
import { stat, format, num } from "./data"

export function usePhone(o) {
  const [narrow, set] = useState(() => matchMedia("(max-width: 760px)").matches)
  useEffect(() => {
    const query = matchMedia("(max-width: 760px)")
    const sync = () => set(query.matches)
    query.addEventListener("change", sync)
    return () => query.removeEventListener("change", sync)
  }, [])
  return narrow && o.phone !== "classic"
}
export const labels = ["Обзор", "Навыки", "Таланты", "Бой", "Вещи", "Магия", "Записи"]
export function PhoneHeader({ hero, p, e, open, patch }) {
  const damage = e === "3" || e === "ow"
  const [folded, fold] = useState(false)
  const move = p.extra.Движение ?? p.extra.Скорость ?? stat(p, "M")
  const hp = damage ? "Получено ран" : "Раны"
  return (
    <header className="phone-head">
      <div className="phone-line">
        <button
          title="Персонажи"
          aria-label="Персонажи"
          className="phone-portrait"
          onClick={() => open("heroes")}
        >
          <Portrait value={hero.portrait} />
          <ChevronDown size={14} />
        </button>
        <button className="phone-title" title="Изменить персонажа" onClick={() => open("edit")}>
          <h1>{hero.name}</h1>
          <small>
            {e === "ow" ? "TOW" : e + "e"} · {p.career || hero.species || "Профиль"} · {p.level}
          </small>
        </button>
        <IconBtn title="Чат" onClick={() => open("party")}>
          <MessageCircle size={20} />
        </IconBtn>
        <IconBtn title="Карта" onClick={() => open("kit", "Карта")}>
          <Map size={20} />
        </IconBtn>
        <IconBtn title="Калькулятор" onClick={() => open("kit", "Калькулятор")}>
          <Calculator size={19} />
        </IconBtn>
        <IconBtn title="Настройки" onClick={() => open("settings")}>
          <Settings size={21} />
        </IconBtn>
      </div>
      {!folded && (
        <div className="phone-quick">
          <div className="phone-hp">
            <Step
              label={hp}
              value={p.hp}
              max={damage ? 9999 : p.max}
              onChange={(v) => patch({ hp: v, previous: p.hp })}
              display={
                <button className="hp-text" title="Изменить раны" onClick={() => open("wounds")}>
                  <span>{hp}</span>
                  <strong className={Math.max(p.hp, p.max) > 99 ? "many" : ""}>
                    {p.hp} <small>/ {p.max}</small>
                  </strong>
                </button>
              }
            />
            <i
              role="meter"
              aria-label={hp}
              aria-valuenow={p.hp}
              aria-valuemin={0}
              aria-valuemax={Math.max(p.hp, p.max, 1)}
            >
              <b style={{ width: Math.min(100, (100 * p.hp) / (p.max || 1)) + "%" }} />
            </i>
          </div>
          <button title={e === "3" ? "Ранг" : "Движение"} onClick={() => open(e === "1" ? "stats" : "extra")}>
            <span>{e === "3" ? "Ранг" : "Скор."}</span>
            <b>{e === "3" ? p.extra.Ранг : move}</b>
          </button>
          {e === "4" ? (
            <button className="quick-strike" onClick={() => open("attack", {})}>
              <Swords size={19} />
              <span>Атака</span>
            </button>
          ) : (
            <button onClick={() => open("resources")}>
              <span>{e === "3" ? "Удача" : "Судьба"}</span>
              <b>{p.res.Судьба ?? p.res.Удача}</b>
            </button>
          )}
          <button
            title="Бросить кубики"
            aria-label="Бросить кубики"
            className="phone-dice"
            onClick={() => open("dice")}
          >
            <Die size={25} />
            <span>Кубики</span>
          </button>
        </div>
      )}
      <button
        className="phone-fold"
        aria-expanded={!folded}
        aria-label={folded ? "Показать показатели" : "Свернуть показатели"}
        onClick={() => fold(!folded)}
      >
        {folded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
      </button>
    </header>
  )
}
export function PhoneProfile({ p, hero, open }) {
  return (
    <div className="phone-profile">
      <button className="profile-line" onClick={() => open("edit")}>
        <span>
          {hero.species || "Народ"} · {p.status || "Статус"}
        </span>
        <small>{format(p.xp)} ОП</small>
        <Pencil size={14} />
      </button>
      <div>
        <button className="btn primary" onClick={() => open("kit", "Развитие")}>
          <TrendingUp size={18} />
          Развитие
        </button>
        <button className="btn ghost" onClick={() => open("builder")}>
          <UserRoundPlus size={17} />
          Конструктор
        </button>
      </div>
    </div>
  )
}

export function PhoneWounds({ e, p, patch, close, open }) {
  const countsUp = e === "3" || e === "ow"
  const [value, set] = useState("1")
  const change = num(value, 0, 9999) * (countsUp ? 1 : -1)
  const limit = (hp) => num(hp, 0, countsUp ? 9999 : p.max)
  const apply = (hp) => {
    patch({ hp: limit(hp), previous: p.hp })
    close()
  }
  return (
    <Modal title={(countsUp ? "Получено ран" : "Раны") + " · " + p.hp + " / " + p.max} close={close}>
      <div className="change-wounds">
        <Field
          number
          max={9999}
          label="Сколько ран"
          value={value}
          onChange={set}
          onFocus={(ev) => ev.target.select()}
        />
        <div className="choices">
          {[1, 2, 3, 5, 10].map((n) => (
            <button key={n} className="btn ghost" aria-pressed={+value === n} onClick={() => set(String(n))}>
              {n}
            </button>
          ))}
        </div>
        <div className="apply">
          <button
            className="btn primary"
            disabled={limit(p.hp + change) === p.hp}
            onClick={() => apply(p.hp + change)}
          >
            Урон → {limit(p.hp + change)}
          </button>
          <button
            className="btn ghost"
            disabled={limit(p.hp - change) === p.hp}
            onClick={() => apply(p.hp - change)}
          >
            Лечение → {limit(p.hp - change)}
          </button>
        </div>
        {p.previous != null && p.previous !== p.hp && (
          <button className="btn ghost full" onClick={() => apply(p.previous)}>
            Вернуть {limit(p.previous)} из {p.max}
          </button>
        )}
        <button className="under" onClick={() => open("resources")}>
          Изменить раны и ресурсы
        </button>
      </div>
    </Modal>
  )
}
