const {
  sendJson,
  checkOrigin,
  safeEqualString,
  verifyPassword,
  signSession,
  setSessionCookie,
  readJsonBody
} = require("./_lib/auth");

// Basic in-memory brute-force throttling per serverless instance
const attempts = new Map();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  return (Array.isArray(fwd) ? fwd[0] : String(fwd || "unknown")).split(",")[0].trim();
}

function isRateLimited(ip) {
  const entry = attempts.get(ip);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    attempts.delete(ip);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(ip) {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now > entry.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  if (!checkOrigin(req)) {
    return sendJson(res, 403, { error: "Forbidden origin" });
  }

  const adminUser = process.env.ADMIN_USER;
  const adminHash = process.env.ADMIN_PASSWORD_HASH;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;

  if (!adminUser || !adminHash || !sessionSecret) {
    return sendJson(res, 500, { error: "Адмінку ще не доналаштовано (відсутні змінні Vercel)." });
  }

  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    return sendJson(res, 429, { error: "Забагато невдалих спроб. Спробуйте через 15 хвилин." });
  }

  let body;
  try {
    body = await readJsonBody(req, 8192);
  } catch {
    return sendJson(res, 400, { error: "Некоректний запит." });
  }

  const username = String(body.username || "").trim();
  const password = String(body.password || "");

  const userOk = safeEqualString(username, adminUser);
  const passOk = verifyPassword(password, adminHash);

  if (!userOk || !passOk) {
    recordFailure(ip);
    await new Promise((resolve) => setTimeout(resolve, 600));
    return sendJson(res, 401, { error: "Невірний логін або пароль." });
  }

  attempts.delete(ip);
  const token = signSession(adminUser);
  setSessionCookie(res, token, req);
  return sendJson(res, 200, { ok: true, user: adminUser });
};
