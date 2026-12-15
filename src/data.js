export const eds = {
  4: ["4-я редакция", "WFRP 4e", "d100 · Судьба, удача, стойкость и решимость"],
  5: ["5-я редакция", "WFRP 5e", "d100 · Карьера, языки, судьба и удача"],
  3: ["3-я редакция", "WFRP 3e", "Особые кубики · Стресс, усталость и стойка"],
  2: ["2-я редакция", "WFRP 2e", "d100 · Основной и дополнительный профили"],
  1: ["1-я редакция", "WFRP 1e", "d100 · Классический профиль, лидерство и хладнокровие"],
  ow: ["The Old World", "The Old World", "Пул d10 · Происхождение, знания и связи"],
}
export const order = ["4", "5", "3", "2", "1", "ow"]
export const attrs = {
  WS: ["Ближний бой", 0, 42],
  BS: ["Стрельба", 1, 38],
  S: ["Сила", 2, 35],
  T: ["Выносливость", 3, 41],
  I: ["Инициатива", 4, 36],
  Ag: ["Проворство", 5, 33],
  Dex: ["Ловкость", 6, 31],
  Int: ["Интеллект", 7, 37],
  WP: ["Сила воли", 8, 44],
  Fel: ["Обаяние", 9, 29],
  M: ["Движение", 5, 4],
  W: ["Раны", 10, 12],
  A: ["Атаки", 0, 1],
  Ld: ["Лидерство", 11, 30],
  Cl: ["Хладнокровие", 13, 39],
  Re: ["Разум", 7, 3],
}
const modern = "WS BS S T I Ag Dex Int WP Fel"
export const profiles = {
  1: "M WS BS S T W I A Dex Ld Int Cl WP Fel",
  2: "WS BS S T Ag Int WP Fel",
  3: "S T Ag Int WP Fel",
  4: modern,
  5: modern,
  ow: "WS BS S T I Ag Re Fel",
}
export const keys = (e) => profiles[e].split(" ")
export const stat = (p, k) => p.stats[k]?.reduce((a, b) => a + b, 0) || 0
export const isPct = (e, k) =>
  e !== "ow" && e !== "3" && !(e === "1" && ["A", "M", "S", "T", "W"].includes(k))
export const num = (v, min = 0, max = 99999) => Math.max(min, Math.min(max, Math.trunc(Number(v)) || 0))
export const format = (v) => Number(v).toLocaleString("ru-RU")
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
export const resources = {
  1: [
    ["Судьба", 11, 3],
    ["Безумие", 14, 0],
    ["Магия", 12, 0],
  ],
  2: [
    ["Судьба", 11, 3],
    ["Удача", 12, 2],
    ["Безумие", 14, 0],
    ["Магия", 7, 0],
  ],
  3: [
    ["Удача", 12, 3],
    ["Стресс", 14, 0],
    ["Усталость", 13, 0],
    ["Порча", 15, 0],
  ],
  4: [
    ["Судьба", 11, 3],
    ["Удача", 12, 2],
    ["Стойкость", 13, 2],
    ["Решимость", 14, 1],
  ],
  5: [
    ["Судьба", 11, 3],
    ["Удача", 12, 2],
    ["Порча", 15, 1],
    ["Грех", 14, 0],
  ],
  ow: [
    ["Судьба", 11, 3],
    ["Броня", 13, 1],
    ["Защита", 12, 2],
    ["Уровень мага", 14, 0],
  ],
}
export const secondary = {
  1: [
    ["Уровень магии", 0],
    ["Броня", 0],
  ],
  2: [
    ["Движение", 4],
    ["Атаки", 1],
  ],
  3: [
    ["Защита", 1],
    ["Поглощение", 2],
    ["Осторожность", 1],
    ["Безрассудство", 2],
    ["Ранг", 1],
  ],
  4: [
    ["Движение", 4],
    ["Преимущество", 0],
    ["Порча", 1],
    ["Грех", 0],
  ],
  5: [
    ["Движение", 4],
    ["Щит", 0],
    ["Стойкий", 0],
  ],
  ow: [
    ["Скорость", 4],
    ["Кубики осечки", 0],
  ],
}
export const conditions = [
  "Кровотечение",
  "В огне",
  "Оглушение",
  "Истощение",
  "Отравление",
  "Ослепление",
  "Оглохший",
  "Без сознания",
  "Сбит с ног",
  "Испуг",
  "Связан",
  "Застигнут врасплох",
]
const basicSkills =
  "Атлетика:Ag|Ближний бой (основное):WS|Верховая езда:Ag|Вождение:Ag|Выживание: Int|Гребля:S|Запугивание:S|Интуиция:I|Кутёж:T|Лазание:S|Лидерство:Fel|Навигация:Int|Наблюдательность:I|Обаяние:Fel|Обращение с животными:WP|Подкуп:Fel|Развлечение:Fel|Скрытность:Ag|Сплетни:Fel|Стойкость:T|Торговля:Fel|Уклонение:Ag|Хладнокровие:WP|Азартные игры:Int|Искусство:Dex"
const skillSets = {
  4: basicSkills,
  5: basicSkills.replace(
    "Скрытность:Ag",
    "Скрытность (город):Ag|Скрытность (подземелья):Ag|Скрытность (природа):Ag",
  ),
  2: "Восприятие:Int|Выживание:Int|Верховая езда:Ag|Вождение:S|Гребля:S|Запугивание:S|Кутёж:T|Лазание:S|Обаяние:Fel|Плавание:S|Поиск:Int|Скрытность:Ag|Сплетни:Fel|Торговля:Fel|Уход за животными:Int",
  1: "Верховая езда: I|Внимательность:I|Запугивание:Fel|Ориентирование:Int|Поиск:I|Скрытность:I|Торговля:Fel",
  3: "Атлетика:S|Внимательность:Int|Выносливость:T|Дисциплина:WP|Запугивание:S|Координация:Ag|Обаяние:Fel|Рукопашная:S|Скрытность:Ag|Стрельба:Ag|Уход за животными:Fel",
  ow: "Ближний бой:WS|Оборона:WS|Стрельба:BS|Метание:BS|Мощь:S|Труд:S|Выживание:T|Стойкость:T|Внимательность:I|Ловкость рук:I|Атлетика:Ag|Скрытность:Ag|Сила воли:Re|Память:Re|Лидерство:Fel|Обаяние:Fel",
}
export function defaultPage(e, demo = false) {
  const stats = Object.fromEntries(
    keys(e).map((k, i) => {
      let v = attrs[k][2]
      if (e === "1" && ["S", "T"].includes(k)) v = Math.floor(v / 10)
      if (["3", "ow"].includes(e)) v = [4, 3, 3, 4, 3, 3, 3, 2][i]
      const a = demo && ["4", "5"].includes(e) ? [10, 5, 5, 5, 0, 0, 0, 5, 10, 0][i] : 0
      return [k, [demo ? v - a : ["ow", "3"].includes(e) ? 2 : 0, a]]
    }),
  )
  const init = (arr) => Object.fromEntries(arr.map((a) => [a[0], demo ? a.at(-1) : 0]))
  const cap = e === "ow" ? 3 : e === "1" || e === "2" || e === "3" ? 12 : 15
  return {
    stats,
    res: init(resources[e]),
    extra: init(secondary[e]),
    max: demo ? cap : 0,
    hp: demo ? (e === "ow" || e === "3" ? 1 : cap - 3) : 0,
    xp: demo ? 350 : 0,
    spent: demo ? 850 : 0,
    level: demo ? 2 : 1,
    career: demo ? "Охотник на ведьм" : "",
    status: demo ? "Серебро 3" : "",
    group: demo ? "Следопыты" : "",
    origin: demo ? "Рейкланд" : "",
    tracker: [],
    armor: [0, 0, 0, demo ? 1 : 0, 0, 0],
    money: demo ? [2, 12, 8] : [0, 0, 0],
    afflict: [],
    skills: skillSets[e].split("|").map((x, i) => {
      let [name, key] = x.trim().split(":")
      const rank =
        e === "ow"
          ? demo
            ? 3 + (i % 3)
            : 2
          : demo && [0, 1, 7, 9, 12, 22].includes(i)
            ? e === "3"
              ? 1
              : e === "2"
                ? 0
                : 5
            : 0
      return { id: uid(), name, key: key.trim(), rank, trained: e === "2" && demo && i % 2 === 0 }
    }),
    talents: demo
      ? [
          { name: "Острый слух", note: "Особенно хорошо различаю тихие звуки.", value: "1" },
          { name: "Чтение и письмо", note: "Грамотность на родном языке.", value: "1" },
        ].map((i) => ({ ...i, id: uid() }))
      : [],
    gear: demo
      ? [
          { name: "Дорожный плащ", value: "1", note: "Тёплый, с капюшоном" },
          { name: "Фонарь", value: "1", note: "Масляный" },
          { name: "Паёк", value: "3", note: "" },
        ].map((i) => ({ ...i, id: uid() }))
      : [],
    weapons: [],
    spells: [],
    notes: {},
  }
}
export function character(e = "4", demo = false) {
  return {
    id: uid(),
    name: demo ? "Конрад Вальд" : "",
    species: demo ? "Человек" : "",
    portrait: demo ? "0" : "",
    age: demo ? "36" : "",
    place: demo ? "Альтдорф" : "",
    appearance: "",
    demo,
    ed: e,
    pages: { [e]: defaultPage(e, demo) },
  }
}
export const extraNotes = {
  1: ["Мировоззрение", "Религия", "Прошлые профессии", "Травмы и расстройства"],
  2: ["Вера", "Знак звёзд", "Предыдущие карьеры", "Расстройства и мутации"],
  3: ["Листы действий", "Особенности группы", "Критические раны", "Болезни и мутации"],
  4: ["Мотивация", "Личные цели", "Цели группы", "Психология и мутации", "Критические раны"],
  5: ["Языки", "Личные цели", "Цели группы", "Мутации", "Травмы"],
  ow: [
    "Знания",
    "Контакты",
    "Мрачное предзнаменование",
    "Улики и догадки",
    "Долги и услуги",
    "Раны и лечение",
  ],
}
export const itemTypes = {
  talents: ["Таланты", "Талант", "Уровень", "Описание"],
  gear: ["Снаряжение", "Предмет", "Количество", "Свойства и вес"],
  weapons: ["Оружие", "Оружие", "Урон", "Группа, дистанция и свойства"],
  spells: ["Заклинания и молитвы", "Заклинание или молитва", "Сложность", "Дистанция, длительность и эффект"],
}
export function skillValue(p, e, s) {
  if (e === "ow") return s.rank
  const b = stat(p, s.key)
  if (e === "3") return b
  if (e === "2" && !s.trained) return Math.floor(b / 2)
  return b + s.rank
}
export function preparePage(c, e) {
  return (
    c.pages[e] || {
      ...defaultPage(e, c.demo),
      career: c.pages[c.ed].career,
      status: c.pages[c.ed].status,
      origin: c.pages[c.ed].origin,
      group: c.pages[c.ed].group,
    }
  )
}
export function readCharacter(str) {
  let x = JSON.parse(str)
  const check = (b) => {
    if (!b) throw Error("Файл персонажа повреждён или имеет другой формат")
  }
  const string = (v, n = 25000) => typeof v === "string" && v.length <= n
  check(x?.format === "wfrp-sheet-1" && x.character)
  const c = x.character
  check(order.includes(c.ed) && c.pages?.[c.ed] && typeof c.demo === "boolean")
  for (const k of ["name", "age", "place", "species", "appearance", "portrait"])
    check(string(c[k], k === "portrait" ? 900000 : 25000))
  check(
    c.name.trim() &&
      (["", "0", "1", "2"].includes(c.portrait) ||
        /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+\/=]+$/.test(c.portrait)),
  )
  for (const [e, p] of Object.entries(c.pages)) {
    check(order.includes(e))
    const n = (v) => Number.isSafeInteger(v) && v >= 0 && v <= 99999999
    for (const k of ["xp", "spent", "level", "hp", "max"]) check(n(p[k]))
    for (const k of ["career", "group", "origin", "status"]) check(string(p[k]))
    for (const k of keys(e))
      check(Array.isArray(p.stats[k]) && p.stats[k].length === 2 && p.stats[k].every(n))
    for (const [k, v] of [
      ["res", resources],
      ["extra", secondary],
    ])
      check(v[e].every((a) => n(p[k][a[0]])))
    for (const [k, len] of [
      ["armor", 6],
      ["money", 3],
      ["tracker", null],
    ])
      check(Array.isArray(p[k]) && (len === null || p[k].length === len) && p[k].every(n))
    for (const k of ["skills", "gear", "talents", "weapons", "spells", "afflict"]) {
      check(Array.isArray(p[k]) && p[k].length < 2000)
      for (const a of p[k]) {
        check(string(a.name) && string(a.id) && (a.group === undefined || string(a.group)))
        if (a.qualities !== undefined)
          check(Array.isArray(a.qualities) && a.qualities.every((s) => string(s, 100)))
        if (a.worn !== undefined) check(typeof a.worn === "boolean")
        if (a.learned !== undefined) check(typeof a.learned === "boolean")
        if (k === "skills")
          check(
            keys(e).includes(a.key) &&
              Number.isSafeInteger(a.rank) &&
              Math.abs(a.rank) <= 9999 &&
              typeof a.trained === "boolean",
          )
        else if (k === "afflict") check(n(a.value))
        else check(string(a.note) && string(a.value))
      }
    }
    if (p.favorites !== undefined) check(Array.isArray(p.favorites) && p.favorites.every((v) => string(v)))
    if (p.effects !== undefined)
      check(
        Array.isArray(p.effects) &&
          p.effects.every(
            (v) =>
              string(v.name) &&
              string(v.id) &&
              n(v.left) &&
              n(v.cap) &&
              Number.isSafeInteger(v.value) &&
              typeof v.on === "boolean",
          ),
      )
    if (p.round !== undefined) check(n(p.round))
    if (p.previous !== undefined) check(n(p.previous))
    for (const v of p.gear) {
      if (v.slot !== undefined) check(string(v.slot))
      if (v.weight !== undefined) check(n(v.weight))
    }
    check(
      p.notes &&
        typeof p.notes === "object" &&
        !Array.isArray(p.notes) &&
        Object.values(p.notes).every((v) => string(v)),
    )
  }
  return { ...c, id: uid() }
}
