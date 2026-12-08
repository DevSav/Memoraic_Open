const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

// Explicit allowlist: never serve Git metadata, environment files, or arbitrary paths.
const files = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/style.css", "style.css"],
  ["/core.js", "core.js"],
  ["/app.js", "app.js"],
  ["/README.md", "README.md"],
  ["/CONTRIBUTING.md", "CONTRIBUTING.md"],
  ["/LICENSE", "LICENSE"],
  ["/NOTICE", "NOTICE"],
]);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

http
  .createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" });
      res.end("Method not allowed");
      return;
    }
    let pathname;
    try {
      pathname = new URL(req.url, "http://localhost").pathname;
    } catch {
      res.writeHead(400);
      res.end("Bad request");
      return;
    }
    const file = files.get(pathname);
    if (!file) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    fs.readFile(path.join(__dirname, file), (error, data) => {
      if (error) {
        res.writeHead(500);
        res.end("Could not read file");
        return;
      }
      res.writeHead(200, {
        "Content-Type":
          types[path.extname(file)] || "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(req.method === "HEAD" ? undefined : data);
    });
  })
  .listen(Number(process.env.PORT ?? 4173), "127.0.0.1", function () {
    console.log(`Memoraic: http://127.0.0.1:${this.address().port}`);
  });
