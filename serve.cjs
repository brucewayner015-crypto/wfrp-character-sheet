const http = require("node:http"),
  fs = require("node:fs")
http
  .createServer((req, res) => {
    let path = req.url.split("?")[0]
    if (!["/", "/index.html", "/WFRP.html"].includes(path)) {
      res.writeHead(404)
      res.end()
      return
    }
    let app = fs.readFileSync("dist/index.html")
    res.setHeader("content-type", "text/html; charset=utf-8")
    res.setHeader("cache-control", "no-store")
    res.setHeader("content-length", app.length)
    if (path === "/WFRP.html") res.setHeader("content-disposition", "attachment; filename=WFRP.html")
    res.end(app)
  })
  .listen(3000, "0.0.0.0", () => console.log("Listening on 3000"))
