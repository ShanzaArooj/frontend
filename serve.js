const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname);
const port = process.env.PORT || 3000;

const mime = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

http
  .createServer((req, res) => {
    try {
      let reqPath = decodeURIComponent(req.url.split("?")[0]);
      if (reqPath === "/") reqPath = "/index.html";
      const filePath = path.join(root, reqPath);
      if (!filePath.startsWith(root)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      fs.stat(filePath, (err, stat) => {
        if (err) {
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        if (stat.isDirectory()) {
          res.writeHead(200, { "Content-Type": "text/html" });
          fs.createReadStream(path.join(filePath, "index.html")).pipe(res);
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        const type = mime[ext] || "application/octet-stream";
        res.writeHead(200, { "Content-Type": type });
        fs.createReadStream(filePath).pipe(res);
      });
    } catch (e) {
      res.writeHead(500);
      res.end("Server error");
    }
  })
  .listen(port, () =>
    console.log(`Fronted static server running at http://localhost:${port}`),
  );
