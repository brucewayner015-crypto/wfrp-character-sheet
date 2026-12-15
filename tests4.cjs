const { chromium } = require("playwright"),
  assert = require("node:assert/strict")
const compiled = require("esbuild").buildSync({
  stdin: {
    contents: 'export * from "./src/rules4.js";export {readCharacter,character} from "./src/data.js";',
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: "cjs",
  write: false,
  platform: "node",
}).outputFiles[0].text
const lib = {}
new Function("module", compiled)(lib)
const { core, schema, track, definition, price, resolve4, entry, character, readCharacter, hitZone } =
  lib.exports
assert.equal(core.careers.length, 64)
for (const table of core.tables) for (let i = 1; i <= 100; i++) assert.ok(lib.exports.outcome(table, i))
assert.deepEqual(lib.exports.payCoins([1, 0, 0], lib.exports.pennies("1/6")), [0, 18, 6])
assert.equal(lib.exports.pennies("1КР 1/6"), 258)
assert.equal(lib.exports.pennies("3п"), 3)
assert.equal(lib.exports.pennies("разная"), null)
assert.equal(lib.exports.test4(5, 9).sl, 1)
assert.equal(lib.exports.test4(96, 99).sl, -1)
for (const name of Object.keys(core.classGear))
  assert.equal(core.careers.filter((c) => c.group === name).length, 8)
for (const job of core.careers) {
  assert.equal(job.levels.length, 4)
  job.levels.forEach((v, i) => {
    assert.equal(v.talents.length, 4)
    assert.ok(v.status && !v.status.includes("undefined"))
    assert.equal(schema(job, i + 1).length, i + 3, job.name)
    for (const k of ["skills", "talents"]) for (const n of v[k]) assert.ok(definition(k, n), n)
  })
}
for (const [k, count] of Object.entries({
  skills: 45,
  spells: 214,
  gear: 211,
  weapons: 52,
  talents: 167,
  creatures: 56,
  traits: 81,
  qualities: 38,
})) {
  assert.equal(core[k].length, count)
  assert.equal(new Set(core[k].map((x) => x.name)).size, count)
}
for (const v of core.spells) assert.ok(v.effect && v.range && v.target && v.duration, v.name)
for (const s of core.skills) assert.ok(s.key)
for (const [k, v] of [
  ["skills", 10],
  ["stats", 25],
])
  assert.equal(price(k, 0), v)
assert.equal(price("stats", 5), 30)
assert.equal(price("skills", 70), 440)
assert.equal(price("talents", 2), 300)
assert.deepEqual([10, 1, 42, 52, 54, 8, 100].map(hitZone), [0, 1, 1, 2, 3, 4, 5])
const fixed = resolve4({
  roll: 12,
  defRoll: 65,
  raw: 45,
  target: 45,
  defense: 37,
  dmg: 7,
  tb: 3,
  ap: 2,
  zone: -1,
})
assert.equal(fixed.loss, 8)
assert.equal(fixed.i, 1)
let c = character("4", true)
for (let k of ["skills", "gear", "weapons", "spells", "talents"])
  c.pages[4][k] = core[k].map((v) => entry(k, v.name))
readCharacter(JSON.stringify({ format: "wfrp-sheet-1", character: c }))
console.log("Profiles, costs, combat and full JSON import OK")
;(async () => {
  let b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  let p = await b.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true })
  const shot = async (n) => {
    if (process.env.SHOTS) await p.waitForTimeout(300)
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + n + ".png" })
  }
  let errors = []
  p.on("pageerror", (e) => {
    errors.push(e.message)
    console.log(String(e).slice(0, 200))
  })
  p.setDefaultTimeout(7500)
  const click = (name) => p.getByRole("button", { name, exact: true }).last().click()
  const label = (n) => p.getByLabel(n, { exact: true }).first()
  const close = () => click("Закрыть")
  const data = () => p.evaluate(() => JSON.parse(localStorage["old-world-sheets.v1"]).heroes.at(-1).pages[4])
  try {
    await p.goto(process.env.APP_URL || "http://127.0.0.1:3000/")

    const tabRow = p.locator(".phone .tabs button")
    const checkMobile = async () => {
      await tabRow.first().waitFor()
      assert.equal(await tabRow.count(), 7)
      assert.ok(
        await tabRow.evaluateAll((buttons) =>
          buttons.every((b) => {
            const r = b.getBoundingClientRect()
            return (
              r.left >= 0 &&
              r.right <= innerWidth + 0.5 &&
              r.bottom <= innerHeight &&
              r.top > innerHeight - 85
            )
          }),
        ),
      )
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    await checkMobile()
    await p.getByTitle("Изменить раны").click()
    await click("5")
    await click("Урон → 7")
    await click("Навыки")
    await click("Раны +1")
    assert.equal((await data()).hp, 8)
    await p.getByTitle("Изменить раны").click()
    await click("Вернуть 7 из 15")
    assert.equal((await data()).hp, 7)
    await p.evaluate(() => window.scrollTo(0, 330))
    await checkMobile()
    await click("Бой")
    await p.waitForFunction(() => scrollY === 0)
    await click("Навыки")
    await p.waitForFunction(() => scrollY === 330)
    await click("Навыки")
    await p.waitForFunction(() => scrollY === 0)
    await label("Поиск навыка").fill("Лазание")
    await click("Заметки")
    await label("Дневник").fill("Встреча у башни")
    await label("Поиск в заметках").fill("башни")
    assert.equal(await p.locator("main textarea").count(), 1)
    await click("Навыки")
    assert.equal(await label("Поиск навыка").inputValue(), "Лазание")
    await click("Свернуть показатели")
    assert.equal(await p.locator(".phone-quick").count(), 0)
    await click("Показать показатели")
    for (const name of ["Карта", "Калькулятор", "Чат"]) {
      await p.getByTitle(name, { exact: true }).click()
      await p.locator("dialog[open]").waitFor()
      await close()
    }
    await p.locator(".quick-strike").click()
    await label("Моя атака").waitFor()
    await close()
    await click("Обзор")
    const view = async (mode) => {
      await click("Настройки")
      await p.getByRole("tab", { name: "Экран" }).click()
      await label("Вид на телефоне").selectOption(mode)
      await close()
    }
    await view("classic")
    await p.reload()
    await p.locator(".banner").waitFor()
    assert.equal((await data()).hp, 7)
    await view("dark")
    await checkMobile()
    assert.equal(await p.locator(".paper").count(), 0)
    await view("paper")
    await p.locator(".paper").waitFor()
    await p.setViewportSize({ width: 320, height: 640 })
    await checkMobile()
    await p.setViewportSize({ width: 375, height: 812 })
    console.log("Phone layout, navigation, wounds, search, shortcuts and preferences OK")

    await p.getByTitle("Персонажи", { exact: true }).click()
    await click("Конструктор героя")
    await shot("builder")
    assert.equal(await label("Карьера").locator("option").count(), 64)
    await label("Имя").fill("Тест Маг")
    await label("Класс").selectOption("Книгочеи")
    assert.equal(await label("Карьера").locator("option").count(), 8)
    await label("Карьера").selectOption("Маг")
    await label("Народ").selectOption("1")
    await p.locator(".stages4 button").last().click()
    await click("Далее")
    await label("Свободный опыт").fill("1200")
    await click("Далее")
    await label("Талант карьеры").selectOption("Простейшая магия")
    await shot("train")
    await click("Далее")
    await click("Создать героя")
    await p.getByText("Тест Маг", { exact: true }).first().waitFor()
    const first = await data()
    assert.equal(first.career, "Маг")
    assert.equal(
      first.skills.reduce((a, s) => a + s.rank, 0),
      64,
    )
    assert.equal(
      Object.values(first.stats).reduce((a, s) => a + s[1], 0),
      5,
    )
    await click("Развитие")
    await label("Изменение").selectOption("stats")
    await label("Улучшение").selectOption("WS")
    await click("Купить улучшение")
    assert.equal((await data()).xp, 1175)
    await label("Изменение").selectOption("spells")
    await label("Улучшение").selectOption("Дротик")
    await click("Купить улучшение")
    assert.equal((await data()).spells[0].learned, true)
    await label("Изменение").selectOption("career")
    await shot("growth")
    await click("Подтвердить переход")
    assert.equal((await data()).level, 2)
    await close()
    console.log("New career, skills, XP and magic OK")
    async function take(title, name) {
      await click(title)
      await label("Поиск").fill(name)
      const row = p.locator(".bookrow4").filter({ hasText: name }).first()
      await row.locator(".title4").click()
      await shot("catalog" + name)
      await row.getByRole("button", { name: "+ В лист", exact: true }).click()
      await close()
    }
    await click("Магия")
    await take("Открыть книгу магии", "Комета Касандоры")
    await label("Поиск по листу").fill("Комета")
    await click("Подготовить")
    assert.equal((await data()).spells.length, 2)
    await click("Проверка")
    await click("Бросить d100")
    await p
      .getByRole("status")
      .filter({ hasText: /отворено/ })
      .waitFor()
    await close()
    await click("Снаряжение")
    await label("Золото").fill("1")
    await label("Золото").blur()
    const before = (await data()).money
    await click("Каталог вещей")
    await label("Поиск").fill("Кожаная куртка")
    await p.locator(".title4").first().click()
    p.once("dialog", (d) => d.accept())
    await click("Купить за 12/–")
    const after = (await data()).money
    assert.equal(
      before[0] * 240 + before[1] * 12 + before[2] - after[0] * 240 - after[1] * 12 - after[2],
      144,
    )
    await close()
    await p
      .getByRole("button", { name: /^Надеть/ })
      .first()
      .click()
    assert.deepEqual((await data()).armor, [0, 1, 1, 1, 0, 0])
    await click("Бой")
    await take("Каталог оружия", "Шпага")
    await click("Атаковать")
    await label("Моя атака").fill("45")
    await label("Защита противника").fill("37")
    await p.getByText("Ввести свои броски d100").click()
    await label("Кубик атаки").fill("12")
    await label("Кубик защиты").fill("65")
    await click("Рассчитать атаку")
    await shot("fight")
    await label("Приём").selectOption("dual")
    await label("Моя атака").fill("45")
    await label("Защита противника").fill("37")
    await label("Кубик атаки").fill("12")
    await label("Кубик защиты").fill("65")
    await click("Рассчитать атаку")
    assert.match(await p.locator(".roll-result").innerText(), /Вторая рука.*21/)
    await click("Учесть преимущество")
    assert.equal((await data()).extra.Преимущество, 1)
    await close()
    await click("Травмы и мутации")
    await label("d100").fill("24")
    await click("В боевые заметки")
    assert.match((await data()).notes["Боевые заметки"], /Травмы головы/)
    await close()
    await click("Защититься")
    await label("Противник").selectOption("Драконы")
    await shot("beast")
    await click("Рассчитать атаку")
    await close()
    await p.reload()
    assert.equal((await data()).career, "Маг")
    assert.deepEqual(errors, [])
    console.log("Equipment, magic, armor, combat, bestiary and reload OK")
  } catch (e) {
    await shot("failed")
    throw e
  } finally {
    await b.close()
  }
})()
