import React, { useState } from "react"
import { Modal, Field, Die } from "./ui"
import { Source } from "./career4"
import { num } from "./data"
import { core, outcome, norm } from "./rules4"
export function Table4({ p, patch, close, initial = 0, log }) {
  const [idx, change] = useState(initial),
    [v, set] = useState(""),
    [saved, save] = useState(false),
    [q, search] = useState("")
  const table = core.tables[idx],
    extra = idx === 4 ? p.extra.Грех * 10 : 0
  const number = num(v, 1, 100) + extra,
    row = table && outcome(table, number)
  const result = row && [row[1], row[2] && "Урон · " + row[2]].filter(Boolean).join(" · ")
  const record = () => {
    const note = table.name + " · " + number + " · " + result
    patch({
      notes: {
        ...p.notes,
        "Боевые заметки": (note + "\n" + (p.notes["Боевые заметки"] || "")).slice(0, 20000),
      },
      ...(idx === 4 ? { extra: { ...p.extra, Грех: Math.max(p.extra.Грех - 1, 0) } } : {}),
    })
    log({ title: table.name, id: Date.now(), big: number, note: result })
    save(true)
  }
  return (
    <Modal title="Игровые таблицы" close={close} wide>
      <Field
        label="Таблица"
        choices={[
          ...core.tables.map((t, i) => [i, t.name]),
          [9, "Черты существ · 81"],
          [10, "Достоинства и изъяны · 38"],
        ]}
        value={idx}
        onChange={(i) => {
          change(+i)
          set("")
          search("")
          save(false)
        }}
      />
      {table ? (
        <>
          <div className="line4">
            <Field
              label={"d100" + (extra ? " +" + extra + " за грехи" : "")}
              number
              min={1}
              max={100}
              value={v}
              onChange={(s) => {
                set(s === "" ? "" : num(s, 1, 100))
                save(false)
              }}
            />
            <button
              className="btn primary"
              onClick={() => {
                set(1 + Math.floor(Math.random() * 100))
                save(false)
              }}
            >
              <Die />
              Бросить
            </button>
          </div>
          {v !== "" && (
            <div className="career4">
              <b>{result}</b>
              <p>Эффект и урон применяются вручную.</p>
              <button className="btn ghost" disabled={saved} onClick={record}>
                {saved ? "Записано" : idx === 4 ? "Записать в заметки и снять 1 грех" : "В боевые заметки"}
              </button>
            </div>
          )}
          <Source v={table} />
          {table.rows.map(([range, name, dmg]) => (
            <div className="row" key={range}>
              <small>{range}</small>
              <span className="grow">{name}</span>
              {dmg && <b>{dmg}</b>}
            </div>
          ))}
        </>
      ) : (
        <>
          <Field label="Поиск по свойствам" value={q} type="search" onChange={search} />
          {(idx === 9 ? core.traits : core.qualities)
            .filter((v) => norm(v.name + " " + v.en).includes(norm(q)))
            .map((v) => (
              <div className="row" key={v.name}>
                <span className="grow">
                  {v.name}
                  <small>{v.effect || v.en}</small>
                </span>
                <Source v={v} />
              </div>
            ))}
        </>
      )}
    </Modal>
  )
}
