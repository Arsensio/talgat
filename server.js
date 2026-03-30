const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const HOST = "127.0.0.1";
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const GALLERY_DIR = path.join(PUBLIC_DIR, "images");

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml; charset=utf-8",
  ".webp": "image/webp",
};

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    "Content-Type": MIME_TYPES[".json"],
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(payload));
}

function sendFile(response, filePath) {
  const extension = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[extension] || "application/octet-stream";

  const stream = fs.createReadStream(filePath);
  stream.on("open", () => {
    response.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": extension === ".html" ? "no-cache" : "public, max-age=3600",
    });
  });
  stream.on("error", (error) => {
    if (error.code === "ENOENT") {
      sendJson(response, 404, { error: "File not found" });
      return;
    }

    sendJson(response, 500, { error: "Unable to read file" });
  });
  stream.pipe(response);
}

async function listImages() {
  const entries = await fs.promises.readdir(GALLERY_DIR, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => /\.(jpe?g|png|webp)$/i.test(name))
    .sort((left, right) => left.localeCompare(right, "ru"));
}

function safeGalleryPath(rawRelativePath) {
  const decodedPath = decodeURIComponent(rawRelativePath);
  const normalizedPath = path.normalize(decodedPath);

  if (normalizedPath.includes("..")) {
    return null;
  }

  return path.join(GALLERY_DIR, normalizedPath);
}

const server = http.createServer(async (request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host || `${HOST}:${PORT}`}`);
  const { pathname } = requestUrl;

  if (pathname === "/api/images") {
    try {
      const files = await listImages();
      const payload = files.map((name, index) => ({
        id: index + 1,
        name,
        src: `/gallery/${encodeURIComponent(name)}`,
      }));

      sendJson(response, 200, {
        images: payload,
      });
    } catch (error) {
      sendJson(response, 500, {
        error: "Unable to scan the image folder",
        details: error.code || "UNKNOWN",
      });
    }
    return;
  }

  if (pathname.startsWith("/gallery/")) {
    const relativePath = pathname.replace("/gallery/", "");
    const targetPath = safeGalleryPath(relativePath);

    if (!targetPath) {
      sendJson(response, 400, { error: "Invalid path" });
      return;
    }

    sendFile(response, targetPath);
    return;
  }

  const relativePublicPath = pathname === "/" ? "index.html" : pathname.slice(1);
  const targetPath = path.join(PUBLIC_DIR, relativePublicPath);

  if (!targetPath.startsWith(PUBLIC_DIR)) {
    sendJson(response, 400, { error: "Invalid path" });
    return;
  }

  sendFile(response, targetPath);
});

server.listen(PORT, HOST, () => {
  console.log(`Gallery running at http://${HOST}:${PORT}`);
  console.log(`Images are served from ${GALLERY_DIR}`);
});
