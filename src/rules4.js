import core from "./core4.json"
import { attrs, keys, num, stat, uid } from "./data"
export { core }
export const pairs = (a) => a.map((x) => [x, x])
export const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replaceAll("ё", "е")
    .trim()
const alias = {
  "ближний бой (основное)": "рукопашный бой (основное)",
  сплетни: "сплетничество",
  развлечение: "артистизм",
  навигация: "ориентирование",
}
const canonical = (s) => (Object.hasOwn(alias, norm(s)) ? alias[norm(s)] : norm(s))
export const same = (a, b) => canonical(a) === canonical(b)
export const base = (s) => canonical(s).split(" (")[0]
export const findSkill = (p, n) => p.skills.find((x) => same(x.name, n))
export const definition = (kind, n) =>
  core[kind].find((t) => same(t.name, n)) ||
  (["skills", "talents"].includes(kind) && core[kind].find((t) => base(t.name) === base(n)))
export const boost = {
  "Прирождённый воин": "WS",
  Меткость: "BS",
  Силач: "S",
  Закалка: "T",
  Проницательность: "I",
  "Молниеносная реакция": "Ag",
  "Ловкие пальцы": "Dex",
  Смекалка: "Int",
  Самообладание: "WP",
  Учтивость: "Fel",
}
const abbreviations = {
  ББ: "WS",
  ДБ: "BS",
  С: "S",
  В: "T",
  И: "I",
  Пр: "Ag",
  Л: "Dex",
  Инт: "Int",
  СВ: "WP",
  Х: "Fel",
}
const extra = {
  Живучесть: "Снижает получаемый урон на уровень.",
  Фортуна: "Запас удачи увеличивается на уровень.",
  Здоровяк: "К максимуму ран добавляется рейтинг Выносливости за уровень.",
  Грамотность: "Можно читать и писать на известных языках.",
  "Простейшая магия": "Открывает простейшие заклинания.",
  "Второе зрение": "Позволяет воспринимать Ветра магии.",
  Амбидекстр: "Снижает штраф за вторую руку.",
  "Двойная атака": "Позволяет провести парную атаку.",
  "Сумеречное зрение": "Видимость при скудном освещении.",
  "Школа магии (школа)": "Изучение заклинаний выбранной школы.",
  Небольшой: "При расчёте ран исключается рейтинг Силы.",
}
export function talentMax(p, n) {
  const limit = definition("talents", n)?.limit
  return abbreviations[limit] ? Math.floor(stat(p, abbreviations[limit]) / 10) : Number(limit) || Infinity
}
export function detail(kind, v) {
  if (kind === "skills") return [attrs[v.key][0], v.group, v.spec].filter(Boolean).join(" · ")
  if (kind === "talents")
    return [
      boost[v.name] ? attrs[boost[v.name]][0] + " +5 к базе" : extra[v.name] || v.effect,
      "Предел " +
        (abbreviations[v.limit]
          ? "по рейтингу " + abbreviations[v.limit]
          : v.limit === "нет"
            ? "отсутствует"
            : v.limit),
      v.tests !== "—" && "Проверки · " + v.tests,
    ]
      .filter(Boolean)
      .join(" · ")
  if (kind === "spells")
    return [
      v.group,
      v.cv != null ? "Сложность " + v.cv : "Молитвословие",
      v.range,
      "Цель " + v.target,
      v.duration,
      v.effect,
      v.gods,
    ]
      .filter(Boolean)
      .join(" · ")
  return [
    v.price,
    v.weight && "Вес " + v.weight,
    v.availability,
    v.ap && v.location + " · КБ " + v.ap,
    v.penalty !== "—" && v.penalty,
    v.skill,
    v.two && "2Р",
    v.reach && (v.ranged ? "Дальность " : "Длина ") + v.reach,
    v.dmg && "Урон " + v.dmg,
    v.q?.join(", "),
    v.detail,
  ]
    .filter(Boolean)
    .join(" · ")
}
export function entry(kind, name) {
  const v = definition(kind, name)
  if (kind === "skills") return { name, id: uid(), key: v?.key || "Int", rank: 0, trained: false }
  return {
    name,
    id: uid(),
    group: v?.group || "",
    value: String(v?.dmg ?? v?.cv ?? (kind === "spells" ? "Молитва" : 1)),
    note: v ? detail(kind, v) : "",
    ...(kind === "gear" ? { weight: num(v?.weight) } : {}),
  }
}
export const jobFor = (n) =>
  core.careers.find((v) => same(v.name, n)) || core.careers.find((v) => v.levels.some((l) => same(l.name, n)))
export const schema = (job, lv) => keys("4").filter((k, i) => Number(job.schema[i]) <= lv)
export function track(p) {
  const job = jobFor(p.career)
  if (!job) return null
  const lv = num(p.level, 1, 4),
    level = job.levels[lv - 1],
    threshold = 5 * lv
  const stats = schema(job, lv),
    skills = [...new Set(job.levels.slice(0, lv).flatMap((x) => x.skills))]
  const match = (a, b) => same(a, b) || (base(a) === base(b) && (/[(]люб/i.test(a) || !a.includes("(")))
  const hasSkill = (n) => skills.some((s) => match(s, n)),
    hasTalent = (n) => level.talents.some((s) => match(s, n))
  const numStats = stats.filter((k) => p.stats[k][1] >= threshold).length
  const numSkills = new Set(
    p.skills.filter((s) => hasSkill(s.name) && s.rank >= threshold).map((s) => canonical(s.name)),
  ).size
  const trained = p.talents.some((t) => num(t.value) > 0 && hasTalent(t.name))
  return {
    job,
    lv,
    level,
    stats,
    skills,
    hasSkill,
    hasTalent,
    numStats,
    numSkills,
    trained,
    threshold,
    done: numStats === stats.length && numSkills >= 8 && trained,
  }
}
export function price(kind, rank) {
  const band = Math.min(Math.floor(num(rank) / 5), 14)
  return kind === "talents"
    ? 100 * (num(rank) + 1)
    : kind === "skills"
      ? [10, 15, 20, 30, 40, 60, 80, 110, 140, 180, 220, 270, 320, 380, 440][band]
      : [25, 30, 40, 50, 70, 90, 120, 150, 190, 230, 280, 330, 390, 450, 520][band]
}
export const bumpSkill = (list, name, delta) => {
  const existing = findSkill({ skills: list }, name)
  return existing
    ? list.map((t) => (t === existing ? { ...t, rank: t.rank + delta, trained: true } : t))
    : [...list, { ...entry("skills", name), rank: delta, trained: true }]
}
export const countTalent = (p, name) => num(p.talents.find((t) => same(t.name, name))?.value)
export const addTalent = (p, name) => {
  const current = p.talents.find((t) => same(t.name, name))
  const k = Object.hasOwn(boost, name) && boost[name]
  const talents = current
    ? p.talents.map((v) => (v === current ? { ...v, value: String(num(v.value) + 1) } : v))
    : [...p.talents, entry("talents", name)]
  const change = { talents }
  if (k && !current) change.stats = { ...p.stats, [k]: [p.stats[k][0] + 5, p.stats[k][1]] }
  if (name === "Быстрые ноги") change.extra = { ...p.extra, Движение: p.extra.Движение + 1 }
  if (name === "Твёрдость духа") change.res = { ...p.res, Решимость: p.res.Решимость + 1 }
  if (name === "Фортуна") change.res = { ...p.res, Удача: p.res.Удача + 1 }
  return change
}
export function wounds(p, small = false) {
  const b = (k) => Math.floor(stat(p, k) / 10)
  return (
    (small || countTalent(p, "Небольшой") ? 0 : b("S")) + (2 + countTalent(p, "Здоровяк")) * b("T") + b("WP")
  )
}
export function hitZone(roll) {
  const v = (roll % 10) * 10 + Math.floor((roll % 100) / 10) || 100
  return v < 10 ? 0 : v < 25 ? 1 : v < 45 ? 2 : v < 80 ? 3 : v < 90 ? 4 : 5
}
export const zones = ["Голова", "Левая рука", "Правая рука", "Торс", "Левая нога", "Правая нога"]
export const cover = (loc) =>
  zones.map(
    (_, i) =>
      /все части/i.test(loc) ||
      new RegExp(["голов", "руки", "руки", "торс", "ноги", "ноги"][i], "i").test(loc),
  )
export function damage(v, p) {
  const s = String(v).replace(/\s/g, "")
  if (!/^(РС([+-]\d+)?|[+-]?\d+)$/.test(s)) return null
  return (s.includes("РС") ? Math.floor(stat(p, "S") / 10) : 0) + Number(s.replace("РС", ""))
}
export const bonus = (p, o) =>
  o.auto && o.effects
    ? (p.effects || []).reduce((s, v) => s + (v.on && v.kind === "bonus" ? v.value : 0), 0)
    : 0

export function test4(roll, target) {
  const ok = roll <= 5 || (roll < 96 && roll <= target)
  let sl = Math.floor(target / 10) - Math.floor(roll / 10)
  if (roll <= 5) sl = Math.max(1, sl)
  if (roll >= 96) sl = Math.min(-1, sl)
  return { ok, sl, double: roll === 100 || roll % 11 === 0 }
}
export function resolve4({
  roll,
  defRoll,
  target,
  raw,
  defense,
  rawDefense = defense,
  dmg,
  tb,
  ap,
  zone,
  grab,
  weak = false,
  accurate = false,
  defensive = false,
  impact = false,
}) {
  const attack = test4(roll, target)
  const counter = defRoll ? test4(defRoll, defense) : null
  if (accurate && attack.ok) attack.sl++
  if (defensive && counter) counter.sl++
  if (impact && dmg !== null) dmg += roll % 10
  const margin = attack.sl - (counter?.sl || 0)
  const tie = !!counter && margin === 0 && raw === rawDefense
  const hit = counter ? margin > 0 || (margin === 0 && raw > rawDefense) : attack.ok
  const i = zone >= 0 ? zone : hitZone(roll)
  const protection = Array.isArray(ap) ? ap[i] : ap
  const loss = hit && !grab && dmg !== null ? Math.max(weak ? 0 : 1, dmg + margin - tb - protection) : 0
  return { attack, counter, dmg, margin, tie, hit, i, protection, loss }
}

export function pennies(text) {
  const m = /^(?:(\d+)КР\s*)?(?:(\d+)\/([0-9]+|–)|(\d+)п)?$/.exec(text)
  if (!text || !m) return null
  return num(m[1]) * 240 + num(m[2]) * 12 + num(m[3]) + num(m[4])
}
export function payCoins(money, cost) {
  const left = money[0] * 240 + money[1] * 12 + money[2] - cost
  return left < 0 ? null : [Math.floor(left / 240), Math.floor((left % 240) / 12), left % 12]
}
export const outcome = (table, n) =>
  table.rows.find(([r]) => r.includes("+") || n <= (Number(r.split("–").at(-1)) || 100))
