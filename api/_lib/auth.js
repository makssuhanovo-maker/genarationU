const crypto = require("crypto");

const COOKIE_NAME = "gen_u_session";
const SESSION_TTL_SEC = 60 * 60 * 24; // 24 hours
const ALLOWED_ORIGIN = "https://www.generationu.space";

const REPO_OWNER = "makssuhanovo-maker";
const REPO_NAME = "genarationU";
const REPO_BRANCH = "main";

const CONTENT_FILES = {
  site: "content/site.json",
  courses: "content/courses.json",
  reports: "content/reports.json",
  "quiz-politics": "content/quiz-politics.json"
};

function parseCookies(req) {
  return Object.fromEntries(
    (req.headers.cookie || "")
      .split(";")
      .map((part) => {
        const idx = part.indexOf("=");
        if (idx === -1) return [];
        return [part.slice(0, idx).trim(), part.slice(idx + 1).trim()];
      })
      .filter((entry) => entry.length === 2 && entry[0])
  );
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function isHttpsRequest(req) {
  if (!req) return true;
  const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
  if (proto) return proto === "https";
  return Boolean(req.secure || (req.socket && req.socket.encrypted));
}

function checkOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // same-origin navigation or non-browser client
  if (origin === ALLOWED_ORIGIN) return true;
  try {
    const originHost = new URL(origin).host;
    const reqHost = String(req.headers["x-forwarded-host"] || req.headers.host || "")
      .split(",")[0]
      .trim();
    return Boolean(reqHost && originHost === reqHost);
  } catch {
    return false;
  }
}

function safeEqualString(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPassword(password, storedHash) {
  if (!password || !storedHash || !storedHash.includes(":")) return false;
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signSession(username) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("Missing ADMIN_SESSION_SECRET");
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const payload = Buffer.from(JSON.stringify({ u: username, exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function readSession(req) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) return null;
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (!safeEqualString(sig, expectedSig)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.u || !data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}

function setSessionCookie(res, token, req) {
  const secureAttr = isHttpsRequest(req) ? " Secure;" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; HttpOnly;${secureAttr} SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_SEC}`
  );
}

function clearSessionCookie(res, req) {
  const secureAttr = isHttpsRequest(req) ? " Secure;" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; HttpOnly;${secureAttr} SameSite=Strict; Path=/; Max-Age=0`
  );
}

function readJsonBody(req, maxBytes = 250 * 1024) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === "object") {
      resolve(req.body);
      return;
    }
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

module.exports = {
  CONTENT_FILES,
  REPO_OWNER,
  REPO_NAME,
  REPO_BRANCH,
  sendJson,
  checkOrigin,
  safeEqualString,
  verifyPassword,
  signSession,
  readSession,
  setSessionCookie,
  clearSessionCookie,
  readJsonBody
};
