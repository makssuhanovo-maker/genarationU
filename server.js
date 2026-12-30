const path = require("path");
const express = require("express");

const adminSession = require("./api/admin-session");
const adminLogin = require("./api/admin-login");
const adminLogout = require("./api/admin-logout");
const adminContent = require("./api/admin-content");
const adminSave = require("./api/admin-save");

const app = express();
const ROOT_DIR = __dirname;
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";

app.disable("x-powered-by");
app.set("trust proxy", 1);

// Preserve compatible security headers from vercel.json without X-Frame-Options
// so the site can render inside preview iframes.
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  next();
});

// Mount existing Vercel-style API handlers
app.all("/api/admin-session", adminSession);
app.all("/api/admin-login", adminLogin);
app.all("/api/admin-logout", adminLogout);
app.all("/api/admin-content", adminContent);
app.all("/api/admin-save", adminSave);

// Prevent exposing server code, config files, dotfiles, or unmapped /api paths
const BLOCKED_PATH_RE =
  /^\/(?:api(?:\/|$)|server\.js$|package(?:-lock)?\.json$|vercel\.json$|metadata\.json$|\.env|\.git)/i;

app.use((req, res, next) => {
  let decodedPath = req.path;
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch {
    return res.status(400).send("Bad Request");
  }
  const normalized = path.posix.normalize(decodedPath);
  if (BLOCKED_PATH_RE.test(normalized) || normalized.split("/").some((seg) => seg.startsWith("."))) {
    return res.status(404).send("Not Found");
  }
  next();
});

app.use(
  express.static(ROOT_DIR, {
    dotfiles: "ignore",
    index: ["index.html"],
    extensions: ["html"]
  })
);

// Fallback 404 for unmatched routes
app.use((req, res) => {
  res.status(404).sendFile(path.join(ROOT_DIR, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
