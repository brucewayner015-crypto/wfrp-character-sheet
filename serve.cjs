const http = require("node:http"),
  fs = require("node:fs")
http
  .createServer((req, res) => {
    const path = req.url.split("?")[0].slice(1) || "index.html"
    if (
      !/^(index\.html|WFRP\.html|manifest\.webmanifest|sw\.js|icon-(180|192|512)\.png)$/.test(
        path,
      )
    ) {
      res.writeHead(404)
      res.end()
      return
    }
    const types = {
      html: "text/html; charset=utf-8",
      js: "text/javascript",
      webmanifest: "application/manifest+json",
      png: "image/png",
    }
    res.setHeader("Content-Type", types[path.split(".").pop()])
    res.setHeader("Cache-Control", "no-cache")
    if (path === "WFRP.html")
      res.setHeader("Content-Disposition", "attachment; filename=WFRP.html")
    res.end(fs.readFileSync("docs/" + path))
  })
  .listen(Number(process.env.PORT) || 3000, "0.0.0.0")
