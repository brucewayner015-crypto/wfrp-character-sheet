import { CombatPanel } from "./battle4"
import { Dress, Upgrade, castData } from "./catalog4"
import { track } from "./rules4"
import { Session, Equipped } from "./forge"
import React, { useState } from "react"
import { Plus, Check, Search, ShieldCheck } from "lucide-react"
import {
  attrs,
  keys,
  stat,
  uid,
  num,
  skillValue,
  resources,
  conditions,
  itemTypes,
  extraNotes,
  isPct,
} from "./data"
import { Die, Field, Modal, Step, Panel, Gold, IconBtn, Actions } from "./ui"
const addBtn = (open, txt = "Добавить") => (
  <button type="button" className="add-link" onClick={open}>
    <Plus size={16} />
    {txt}
  </button>
)
export function Overview(ctx) {
  const { e, p, patch, open } = ctx,
    ks = keys(e),
    dmg = e === "3" || e === "ow",
    wounds = dmg ? "Получено ран" : "Раны"
  const rows = resources[e]
  const change = (k, v) => patch({ res: { ...p.res, [k]: v } })
  return (
    <div className="columns">
      <Panel
        title="Характеристики"
        cls="stats-panel"
        tools={<IconBtn title="Изменить характеристики" onClick={() => open("stats")} />}
      >
        <div className={"stat-grid ed" + e}>
          {ks.map((k) => (
            <button
              type="button"
              className="stat"
              key={k}
              onClick={() =>
                isPct(e, k) || dmg
                  ? open("dice", {
                      target: e === "ow" ? 3 : stat(p, k),
                      name: attrs[k][0],
                      count: stat(p, k),
                    })
                  : open("stats")
              }
              title={attrs[k][0] + " (" + k + ") · " + (isPct(e, k) || dmg ? "Проверка" : "Изменить")}
            >
              <span className="abbr">{k}</span>
              <span className="hover-die">
                <Die size={16} />
              </span>
              <Gold id={attrs[k][1]} size={46} />
              <strong>{stat(p, k)}</strong>
              <span className="attr-label">{attrs[k][0]}</span>
            </button>
          ))}
        </div>
      </Panel>
      <Panel
        title="Ресурсы"
        cls="resources"
        tools={<IconBtn title="Изменить ресурсы" onClick={() => open("resources")} />}
      >
        <div className="res-list">
          {!ctx.phone && (
            <div className="health">
              <div className="resource-row">
                <Gold id={10} />
                <span>{wounds}</span>
                <Step
                  label={wounds}
                  value={p.hp}
                  max={dmg ? 9999 : p.max}
                  display={
                    <button className="hp-text" onClick={() => open("resources")}>
                      {p.hp} <small>/ {p.max}</small>
                    </button>
                  }
                  onChange={(hp) => patch({ hp })}
                />
              </div>
              <div
                role="meter"
                aria-label="Раны"
                aria-valuenow={p.hp}
                aria-valuemax={Math.max(p.hp, p.max)}
                className="hp-bar"
              >
                <div style={{ width: Math.min(100, (p.hp / (p.max || 1)) * 100) + "%" }} />
                <i style={{ "--ticks": Math.min(40, p.max || 1) }} />
              </div>
            </div>
          )}
          {rows.map(([k, g]) => (
            <div key={k} className="resource-row">
              <Gold id={g} size={31} />
              <span>{k}</span>
              <Step value={p.res[k]} label={k} onChange={(v) => change(k, v)} />
            </div>
          ))}
        </div>
      </Panel>
      <Movement {...ctx} />
      <Conditions {...ctx} />
      {e === "4" && !ctx.phone && (
        <Panel title="Карьера и улучшения" cls="span">
          <div className="line4">
            <span>
              {track(p)?.level.name || p.career || "Выберите карьеру"} · {p.xp} ОП
            </span>
            <button className="btn ghost" onClick={() => open("kit", "Развитие")}>
              Развитие
            </button>
          </div>
        </Panel>
      )}
      {e === "5" && <Tracker {...ctx} />}
    </div>
  )
}
function Tracker({ p, patch }) {
  return (
    <Panel title="Развитие карьеры" cls="span">
      <div className="tracker">
        {[2, 3, 4].map((t) => (
          <div key={t}>
            <b>Ступень {t}</b>
            <div>
              {Array.from({ length: 10 }, (_, i) => t * 10 + i).map((i) => (
                <button
                  type="button"
                  key={i}
                  aria-label={"Ступень " + t + ", отметка " + ((i % 10) + 1)}
                  aria-pressed={p.tracker.includes(i)}
                  onClick={() =>
                    patch({
                      tracker: p.tracker.includes(i) ? p.tracker.filter((v) => v !== i) : [...p.tracker, i],
                    })
                  }
                >
                  {p.tracker.includes(i) && <Check size={15} />}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  )
}
function Movement({ p, e, open }) {
  let m = p.extra["Движение"] ?? stat(p, "M"),
    fields = Object.entries(p.extra)
  if (["4", "5", "2"].includes(e)) fields.splice(1, 0, ["Шаг", m * 2], ["Бег", m * (e === "2" ? 6 : 4)])
  if (e === "2")
    fields.push(["Бонус силы", Math.floor(stat(p, "S") / 10)], ["Бонус вын.", Math.floor(stat(p, "T") / 10)])
  if (e === "ow") fields.push(["Стойкость", stat(p, "T") + p.res["Броня"]])
  return (
    <Panel
      title="Дополнительные показатели"
      cls="movement"
      tools={<IconBtn title="Изменить показатели" onClick={() => open("extra")} />}
    >
      <div className="minor-grid">
        {fields.map(([k, v]) => (
          <button
            type="button"
            key={k}
            onClick={() =>
              open(
                k === "Шаг" || k === "Бег"
                  ? e === "1"
                    ? "stats"
                    : "extra"
                  : k === "Стойкость"
                    ? "resources"
                    : k.startsWith("Бонус")
                      ? "stats"
                      : "extra",
              )
            }
          >
            <span>{k}</span>
            <strong>{v}</strong>
          </button>
        ))}
      </div>
    </Panel>
  )
}
function Conditions({ p, patch, open }) {
  return (
    <Panel
      title="Состояния"
      tools={
        <IconBtn title="Добавить состояние" onClick={() => open("condition")}>
          <Plus size={21} />
        </IconBtn>
      }
    >
      {!p.afflict.length ? (
        <div className="healthy">
          <ShieldCheck size={22} />
          Нет активных состояний
        </div>
      ) : (
        p.afflict.map((s) => (
          <div key={s.id} className="row">
            <span>{s.name}</span>
            <Step
              label={s.name}
              value={s.value}
              onChange={(value) =>
                patch({
                  afflict: p.afflict
                    .map((a) => (a.id === s.id ? { ...a, value } : a))
                    .filter((a) => a.value > 0),
                })
              }
            />
          </div>
        ))
      )}
    </Panel>
  )
}
export function ConditionForm({ p, patch, close }) {
  const [v, set] = useState("")
  const add = (name) => {
    if (!name.trim()) return
    const x = name.trim(),
      existing = p.afflict.find((a) => a.name === x)
    patch({
      afflict: existing
        ? p.afflict.map((a) => (a === existing ? { ...a, value: a.value + 1 } : a))
        : [...p.afflict, { name: x, id: uid(), value: 1 }],
    })
    close()
  }
  return (
    <Modal title="Добавить состояние" close={close}>
      <div className="wrap-buttons">
        {conditions.map((c) => (
          <button type="button" className="btn ghost" key={c} onClick={() => add(c)}>
            {c}
          </button>
        ))}
      </div>
      <hr />
      <form
        onSubmit={(ev) => {
          ev.preventDefault()
          add(v)
        }}
      >
        <Field label="Своё состояние" value={v} onChange={set} required />
        <Actions close={close} submit="Добавить" disabled={!v.trim()} />
      </form>
    </Modal>
  )
}
// Сохраняем поиск только до закрытия приложения, отдельно для каждого листа.
function useFilter({ phone, filters, hk }, field) {
  const key = hk + ":" + field
  const [value, set] = useState(() => (phone ? filters.current.get(key) || "" : ""))
  return [
    value,
    (next) => {
      set(next)
      if (phone) filters.current.set(key, next)
    },
  ]
}
export function Skills(ctx) {
  const { e, p, open } = ctx
  const [q, set] = useFilter(ctx, "skills")
  const skills = p.skills.filter((s) => s.name.toLowerCase().includes(q.trim().toLowerCase()))
  const ow = e === "ow"
  return (
    <Panel title="Навыки" tools={addBtn(() => open("item", { kind: "skills" }))}>
      {e === "4" && (
        <button className="btn ghost full tools-nav" onClick={() => open("library", "skills")}>
          Справочник навыков
        </button>
      )}
      <div className="skill-top">
        <label className="search">
          <Search size={17} />
          <input
            aria-label="Поиск навыка"
            placeholder="Найти навык"
            type="search"
            value={q}
            onChange={(ev) => set(ev.target.value)}
          />
        </label>
        <span className="hint">
          {ow
            ? "Характеристика задаёт число d10, навык — порог успеха."
            : e === "3"
              ? "В строке указаны характеристика и уровень обучения."
              : e === "2"
                ? "Для неизученных базовых навыков берётся половина характеристики."
                : "Выберите навык для проверки. Итог равен характеристике с учётом роста навыка."}
        </span>
      </div>
      <div className="skill-grid">
        {skills.map((s) => (
          <div key={s.id} className="row skill">
            <button
              className="skill-roll"
              onClick={() =>
                open("dice", {
                  name: s.name,
                  target: skillValue(p, e, s),
                  count: stat(p, s.key),
                  rank: s.rank,
                })
              }
            >
              <span>
                {s.name}
                <small>
                  {attrs[s.key][0]} {stat(p, s.key)}{" "}
                  {e === "2" && !s.trained
                    ? " · не изучен"
                    : ow
                      ? "d10"
                      : e === "3"
                        ? " · обучение " + s.rank
                        : " " + (s.rank < 0 ? "−" : "+") + " " + Math.abs(s.rank)}
                </small>
              </span>
              <b>{skillValue(p, e, s)}</b>
              <Die />
            </button>
            <IconBtn
              title={"Изменить навык «" + s.name + "»"}
              onClick={() => open("item", { kind: "skills", record: s })}
            />
          </div>
        ))}
      </div>
      {!skills.length && <p className="empty">{q ? "Совпадений нет" : "Добавьте первый навык"}</p>}
    </Panel>
  )
}
export function ItemForm({ e, p, patch, close, info }) {
  const { kind, record } = info,
    skill = kind === "skills",
    meta = itemTypes[kind],
    name = skill ? "Навык" : meta[1]
  const [v, set] = useState(
      record || {
        name: "",
        ...(skill ? { key: keys(e)[0], rank: e === "ow" ? 2 : 0, trained: true } : { value: "", note: "" }),
      },
    ),
    [removing, warn] = useState(false)
  const bind = (k) => ({ value: v[k], onChange: (x) => set({ ...v, [k]: x }) })
  const commit = (list) => {
    patch({ [kind]: list })
    close()
  }
  return (
    <Modal title={name} close={close}>
      {removing ? (
        <>
          <p>Удалить «{v.name}» из листа?</p>
          <div className="actions">
            <button type="button" className="ghost btn" onClick={() => warn(false)}>
              Отмена
            </button>
            <button
              type="button"
              className="primary btn"
              onClick={() => commit(p[kind].filter((x) => x.id !== v.id))}
            >
              Удалить
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(ev) => {
            ev.preventDefault()
            if (!v.name.trim()) return
            const item = {
              ...v,
              id: v.id || uid(),
              name: v.name.trim(),
              ...(skill ? { rank: Number(v.rank) } : {}),
            }
            commit(record ? p[kind].map((x) => (x.id === item.id ? item : x)) : [item, ...p[kind]])
          }}
        >
          <div className="form-grid">
            <Field label="Название" full required readOnly={!!record?.worn} {...bind("name")} />
            {!skill && <Field label="Группа" full {...bind("group")} />}
            {skill ? (
              <>
                <Field
                  label="Характеристика"
                  choices={keys(e).map((k) => [k, attrs[k][0]])}
                  {...bind("key")}
                />
                <Field
                  label={e === "ow" ? "Порог успеха" : e === "3" ? "Обучение" : "Рост / поправка"}
                  number
                  min={["ow", "3"].includes(e) ? 0 : -999}
                  max={e === "ow" ? 10 : 999}
                  {...bind("rank")}
                />
                {e === "2" && (
                  <label className="span">
                    <input
                      type="checkbox"
                      checked={v.trained}
                      onChange={(ev) => set({ ...v, trained: ev.target.checked })}
                    />{" "}
                    Навык изучен
                  </label>
                )}
              </>
            ) : (
              <>
                <Field label={meta[2]} readOnly={!!record?.worn} full {...bind("value")} />
                <Field label={meta[3]} multi full {...bind("note")} />
                {record?.worn && <small>Снимите броню перед удалением или переименованием.</small>}
                {e === "4" && ["weapons", "gear"].includes(kind) && (
                  <Upgrade v={v} kind={kind} onChange={bind("qualities").onChange} />
                )}
              </>
            )}
          </div>
          <Actions
            close={close}
            disabled={!v.name.trim()}
            remove={record && !record.worn ? () => warn(true) : null}
            submit={record ? "Сохранить" : "Добавить"}
          />
        </form>
      )}
    </Modal>
  )
}
export function Items(ctx) {
  const { kind, p, open, patch, e, o } = ctx
  const [q, setQ] = useFilter(ctx, kind),
    [savedGroup, groupSet] = useFilter(ctx, kind + "-group")
  const meta = itemTypes[kind],
    groups = [...new Set(p[kind].map((v) => v.group).filter(Boolean))],
    group = groups.includes(savedGroup) ? savedGroup : "",
    list = p[kind].filter(
      (v) =>
        !o.groups ||
        ((!group || v.group === group) && [v.name, v.note].join(" ").toLowerCase().includes(q.toLowerCase())),
    )
  return (
    <Panel title={meta[0]} tools={addBtn(() => open("item", { kind }))}>
      {(kind !== "weapons" || e === "4") && (
        <button className="btn ghost full tools-nav" onClick={() => open("library", kind)}>
          {kind === "weapons"
            ? "Каталог оружия"
            : kind === "spells"
              ? "Открыть книгу магии"
              : kind === "gear"
                ? "Каталог вещей"
                : "Справочник талантов"}
        </button>
      )}
      {o.groups && p[kind].length > 0 && (
        <div className="form-grid blockspace">
          <Field label="Поиск по листу" type="search" value={q} onChange={setQ} />
          <Field
            label="Группа"
            choices={[["", "Все"], ...groups.map((g) => [g, g])]}
            value={group}
            onChange={groupSet}
          />
        </div>
      )}
      {list.map((r) => (
        <div key={r.id} className="row item-row">
          <div>
            <b>{r.name}</b>
            {r.note && <small>{r.note}</small>}
            {r.qualities?.length > 0 && <small>{r.qualities.join(" · ")}</small>}
            {e === "4" && kind === "gear" && <Dress p={p} patch={patch} item={r} />}
            {kind === "weapons" && e === "4" && (
              <button className="under" onClick={() => open("attack", { weapon: r.id })}>
                Атака
              </button>
            )}
            {kind === "spells" && r.learned && <small>Изучено</small>}
            {kind === "spells" && (
              <div className="wrap-buttons">
                <button
                  className="under"
                  onClick={() =>
                    patch({ spells: p.spells.map((x) => (x === r ? { ...x, ready: !x.ready } : x)) })
                  }
                >
                  {r.ready ? "★ Подготовлено" : "Подготовить"}
                </button>
                <button
                  className="under"
                  onClick={() => {
                    if (e === "4") return open("dice", castData(p, r))
                    const val = stat(
                      p,
                      e === "ow" ? "Re" : r.group === "Молитвы" ? "Fel" : e === "3" ? "Int" : "WP",
                    )
                    open("dice", { name: r.name, target: e === "ow" ? 3 : val, count: val })
                  }}
                >
                  Проверка
                </button>
              </div>
            )}
          </div>
          {r.value && (
            <span>
              {meta[2]} <b>{r.value}</b>
            </span>
          )}
          <IconBtn title={"Изменить «" + r.name + "»"} onClick={() => open("item", { kind, record: r })} />
        </div>
      ))}
      {!list.length && p[kind].length > 0 && (
        <button
          className="empty"
          onClick={() => {
            setQ("")
            groupSet("")
          }}
        >
          Совпадений нет · Сбросить поиск
        </button>
      )}
      {!p[kind].length && (
        <button type="button" className="empty" onClick={() => open("item", { kind })}>
          <Plus />{" "}
          {
            {
              spells: "Записать заклинание или молитву",
              talents: "Добавить талант",
              weapons: "Добавить оружие",
              gear: "Записать предмет",
            }[kind]
          }
        </button>
      )}
    </Panel>
  )
}
export function Gear(ctx) {
  const { p, patch } = ctx
  return (
    <div className="columns">
      <Items kind="gear" {...ctx} />
      <Panel
        title="Кошелёк"
        cls="coins"
        tools={
          <button className="add-link" onClick={() => ctx.open("kit", "Калькулятор")}>
            Расчёт
          </button>
        }
      >
        {["Золото", "Серебро", "Медь"].map((l, i) => (
          <div className="row" key={i}>
            <label htmlFor={"coin" + i}>{l}</label>
            <input
              id={"coin" + i}
              className="coin"
              key={p.money[i]}
              type="number"
              defaultValue={p.money[i]}
              min="0"
              max="999999"
              onBlur={(ev) => {
                const n = num(ev.target.value, 0, 999999)
                ev.target.value = n
                patch({ money: p.money.map((v, j) => (j === i ? n : v)) })
              }}
            />
          </div>
        ))}
      </Panel>
      {ctx.o.gear && <Equipped {...ctx} />}
      <Note name="Имущество и нагрузка" {...ctx} />
    </div>
  )
}
export function Battle(ctx) {
  const { p, patch, e } = ctx
  return (
    <div className="columns">
      {e === "4" && <CombatPanel {...ctx} />}
      {!ctx.phone && <Session {...ctx} />}
      <Items kind="weapons" {...ctx} />
      {ctx.phone && <Session {...ctx} />}
      <Conditions {...ctx} />
      {["1", "2", "4", "5"].includes(e) && (
        <Panel title="Броня">
          <div className="armor-grid">
            {["Голова", "Левая рука", "Правая рука", "Торс", "Левая нога", "Правая нога"].map((l, i) => (
              <div className="row" key={l}>
                <span>{l}</span>
                <Step
                  value={p.armor[i]}
                  label={l}
                  onChange={(value) => patch({ armor: p.armor.map((v, j) => (j === i ? value : v)) })}
                />
              </div>
            ))}
          </div>
        </Panel>
      )}
      <Movement {...ctx} />
      <Note name="Боевые заметки" {...ctx} />
    </div>
  )
}
export function Note({ p, patch, name, o, onEdit }) {
  const ref = React.useRef(null),
    [preview, display] = useState(false)
  const format = (marker) => {
    const el = ref.current,
      start = el.selectionStart,
      end = el.selectionEnd
    const middle = el.value.slice(start, end) || "текст"
    if (el.value.length + 2 * marker.length + 5 > 20000) return
    patch({
      notes: {
        ...p.notes,
        [name]: el.value.slice(0, start) + marker + middle + marker + el.value.slice(end),
      },
    })
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + marker.length, start + marker.length + middle.length)
    })
  }
  return (
    <Panel title={name} cls="notes">
      {o.rich && (
        <div className="wrap-buttons tools-nav">
          {!preview && (
            <>
              <button className="icon-btn" onClick={() => format("**")}>
                <b>Ж</b>
              </button>
              <button className="icon-btn" onClick={() => format("__")}>
                <i>К</i>
              </button>
              <button className="icon-btn" onClick={() => format("==")}>
                ✦
              </button>
            </>
          )}
          <button className="add-link" onClick={() => display(!preview)}>
            {preview ? "Изменить" : "Читать"}
          </button>
        </div>
      )}
      {preview && o.rich ? (
        <div className="logbook">
          {(p.notes[name] || "Пока пусто")
            .split(/(\*\*.+?\*\*|__.+?__|==.+?==)/g)
            .map((text, i) =>
              i % 2
                ? React.createElement(
                    text[0] === "*" ? "b" : text[0] === "_" ? "i" : "mark",
                    { key: i },
                    text.slice(2, -2),
                  )
                : text,
            )}
        </div>
      ) : (
        <textarea
          ref={ref}
          aria-label={name}
          onFocus={() => onEdit?.(name)}
          value={p.notes[name] || ""}
          maxLength={20000}
          onChange={(ev) => patch({ notes: { ...p.notes, [name]: ev.target.value } })}
          placeholder="Сделать запись…"
        />
      )}
    </Panel>
  )
}
export function Notes(ctx) {
  const [q, find] = useFilter(ctx, "notes")
  const names = [
    ...new Set(["Дневник", "Биография", "Развитие", ...extraNotes[ctx.e], ...Object.keys(ctx.p.notes)]),
  ]
  const [editing, setEditing] = useState(null)
  const visible = names.filter(
    (n) =>
      !ctx.phone ||
      n === editing ||
      [n, ctx.p.notes[n]].join(" ").toLowerCase().includes(q.trim().toLowerCase()),
  )
  return (
    <div className="notes-grid">
      {ctx.phone && (
        <label className="search span">
          <Search size={17} />
          <input
            type="search"
            placeholder="Найти в заметках"
            aria-label="Поиск в заметках"
            value={q}
            onChange={(ev) => {
              setEditing(null)
              find(ev.target.value)
            }}
          />
        </label>
      )}
      <button
        className="btn ghost span"
        onClick={() => {
          const k = prompt("Название раздела")?.trim().slice(0, 60)
          if (k && !(k in ctx.p.notes)) {
            find(ctx.phone ? k : "")
            ctx.patch({ notes: { ...ctx.p.notes, [k]: "" } })
          }
        }}
      >
        + Новый раздел
      </button>
      {!visible.length && (
        <button className="empty span" onClick={() => find("")}>
          Совпадений нет · Сбросить поиск
        </button>
      )}
      {visible.map((n) => (
        <Note name={n} key={n} {...ctx} onEdit={setEditing} />
      ))}
    </div>
  )
}
export function Printable({ hero: h, e, p }) {
  return (
    <article className="print">
      <h1>{h.name}</h1>
      <p>
        {e === "ow" ? "The Old World" : "WFRP " + e + "e"} ·{" "}
        {[h.species, p.career, p.status, p.group, p.origin, h.age, h.place].filter(Boolean).join(" · ")}
      </p>
      <p>{h.appearance}</p>
      <p>
        Уровень {p.level} · Доступный опыт {p.xp} · Потрачено {p.spent}{" "}
        {e === "5" && " · Отметки карьеры " + p.tracker.length}
      </p>
      <h2>Характеристики</h2>
      <p>
        {keys(e)
          .map((k) => attrs[k][0] + " " + stat(p, k))
          .join("  ·  ")}
      </p>
      <h2>Ресурсы</h2>
      <p>
        Раны {p.hp} / {p.max} ·{" "}
        {Object.entries({ ...p.res, ...p.extra })
          .map(([k, v]) => k + " " + v)
          .join("  ·  ")}
      </p>
      <p>{p.afflict.map((a) => a.name + " × " + a.value).join(" · ")}</p>
      {["1", "2", "4", "5"].includes(e) && (
        <p>Броня (голова, левая и правая руки, торс, левая и правая ноги) — {p.armor.join(" · ")}</p>
      )}
      <p>
        Золото {p.money[0]} · Серебро {p.money[1]} · Медь {p.money[2]}
      </p>
      <h2>Навыки</h2>
      <p>
        {p.skills
          .map((s) => s.name + " " + skillValue(p, e, s) + (e === "3" ? " / " + s.rank : ""))
          .join("  ·  ")}
      </p>
      {Object.keys(itemTypes).map((k) =>
        p[k].length ? (
          <React.Fragment key={k}>
            <h2>{itemTypes[k][0]}</h2>
            {p[k].map((a) => (
              <p key={a.id}>
                {a.name} {a.value} {a.note}
              </p>
            ))}
          </React.Fragment>
        ) : null,
      )}
      {Object.entries(p.notes).map(([k, v]) =>
        v ? (
          <React.Fragment key={k}>
            <h2>{k}</h2>
            <p>{v}</p>
          </React.Fragment>
        ) : null,
      )}
    </article>
  )
}
