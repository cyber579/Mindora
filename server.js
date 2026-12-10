/* ==========================================================================
   MINDORA — SIMPLE LOCAL STATIC FILE SERVER
   Serves the frontend HTML, CSS, JS, and asset files locally over HTTP.
   This is NOT a backend API; all app data stays in the browser's LocalStorage.
   Run with: node server.js
   ========================================================================== */

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT) || 8080;
const ROOT_DIR = __dirname;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".json": "application/json; charset=utf-8"
};

const server = http.createServer((request, response) => {
  const urlPath = (request.url || "/").split("?")[0];
  const relativePath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const filePath = path.resolve(ROOT_DIR, relativePath);

  // Prevent directory traversal outside the Mindora folder.
  if (!filePath.startsWith(ROOT_DIR)) {
    response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === "ENOENT" ? 404 : 500, {
        "Content-Type": "text/plain; charset=utf-8"
      });
      response.end(error.code === "ENOENT" ? "Not Found" : "Server Error");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    response.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream"
    });
    response.end(content);
  });
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.log(`Mindora is already running at http://localhost:${PORT}`);
    process.exit(0);
  }
  console.error("Failed to start server:", error);
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`Mindora is running at http://localhost:${PORT}`);
});
