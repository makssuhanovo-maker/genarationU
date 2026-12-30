const { sendJson, checkOrigin, clearSessionCookie } = require("./_lib/auth");

module.exports = (req, res) => {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }
  if (!checkOrigin(req)) {
    return sendJson(res, 403, { error: "Forbidden origin" });
  }
  clearSessionCookie(res, req);
  return sendJson(res, 200, { ok: true });
};
