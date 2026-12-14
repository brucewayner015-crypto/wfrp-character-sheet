const fs = require("node:fs"),
  path = require("node:path")
const esbuild = require("esbuild")
const js = esbuild.buildSync({
  entryPoints: ["src/main.jsx"],
  write: false,
  bundle: true,
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  jsx: "automatic",
  legalComments: "inline",
  target: ["chrome104", "safari16", "firefox110"],
}).outputFiles[0].text
const image = (n) =>
  'url("data:image/webp;base64,' +
  fs.readFileSync("assets/" + n + ".webp").toString("base64") +
  '")'
let fonts = "",
  licenses = ""
for (const [family, file, weights] of [
  ["Golos", "@fontsource-variable/golos-text", ["wght"]],
  ["Display", "@fontsource/cormorant-garamond", [600, 700]],
  ["Alegreya", "@fontsource/alegreya", [500, 600]],
]) {
  for (const set of ["latin", "cyrillic"])
    for (const w of weights) {
      const f =
        "node_modules/" +
        file +
        "/files/" +
        path.basename(file) +
        "-" +
        set +
        "-" +
        w +
        "-normal.woff2"
      fonts +=
        "@font-face{font-family:" +
        family +
        ";font-weight:" +
        (w === "wght" ? "400 900" : w) +
        ";font-display:swap;src:url(data:font/woff2;base64," +
        fs.readFileSync(f).toString("base64") +
        ");unicode-range:" +
        (set === "latin"
          ? "U+0000-024F,U+2000-206F,U+20AC,U+2212"
          : "U+0400-052F,U+2116") +
        "}"
    }
  licenses +=
    fs.readFileSync("node_modules/" + file + "/LICENSE", "utf8") + "\n"
}
for (const file of ["lucide-react", "react", "react-dom", "scheduler"])
  licenses +=
    fs.readFileSync("node_modules/" + file + "/LICENSE", "utf8") + "\n"
const css = fs
  .readFileSync("src/style.css", "utf8")
  .replace("GLYPH_URL", image("glyphs"))
  .replace("ART_URL", image("atmosphere"))
fs.mkdirSync("dist", { recursive: true })
const html =
  '<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#141311"><title>Лист персонажа · Warhammer Fantasy Roleplay</title><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'%3E%3Cpath fill=\'%23852626\' stroke=\'%23e2bd73\' stroke-width=\'2\' d=\'M16 2L30 7V18L16 30 2 18V7Z\'/%3E%3C/svg%3E"><style>' +
  fonts +
  css +
  '</style></head><body><div id="root"></div><script>' +
  js +
  "</script><!--" +
  licenses.replaceAll("--", "–") +
  "--></body></html>"
fs.writeFileSync("dist/index.html", html)
fs.copyFileSync("dist/index.html", "dist/WFRP.html")
console.log("Portable HTML", html.length)

const pwaHead = `
<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="./icon-180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Старый Свет">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
`
const hosted = html.replace("</head>", pwaHead + "</head>")
const hash = require("node:crypto").createHash("sha256").update(hosted)
for (const name of fs.readdirSync("pwa").sort())
  hash.update(fs.readFileSync("pwa/" + name))
fs.cpSync("pwa", "docs", { recursive: true })
fs.writeFileSync("docs/index.html", hosted)
fs.writeFileSync("docs/WFRP.html", html)
fs.writeFileSync(
  "docs/sw.js",
  fs
    .readFileSync("pwa/sw.js", "utf8")
    .replace("BUILD_ID", hash.digest("hex").slice(0, 16)),
)
