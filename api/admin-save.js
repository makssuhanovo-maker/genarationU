const {
  CONTENT_FILES,
  REPO_OWNER,
  REPO_NAME,
  REPO_BRANCH,
  sendJson,
  checkOrigin,
  readSession,
  readJsonBody
} = require("./_lib/auth");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  if (!checkOrigin(req)) {
    return sendJson(res, 403, { error: "Forbidden origin" });
  }

  const session = readSession(req);
  if (!session) {
    return sendJson(res, 401, { error: "Сесія завершена. Увійдіть ще раз." });
  }

  const token = process.env.GITHUB_CONTENT_TOKEN;
  if (!token) {
    return sendJson(res, 503, { error: "Не додано змінну GITHUB_CONTENT_TOKEN у Vercel." });
  }

  let body;
  try {
    body = await readJsonBody(req, 200 * 1024);
  } catch {
    return sendJson(res, 400, { error: "Некоректний JSON або завеликий розмір файлу." });
  }

  const key = String(body.file || "");
  const repoPath = CONTENT_FILES[key];
  if (!repoPath) {
    return sendJson(res, 400, { error: "Невідомий файл контенту." });
  }

  if (body.data == null || typeof body.data !== "object") {
    return sendJson(res, 400, { error: "Некоректна структура даних." });
  }

  if (key === "quiz-politics") {
    if (!Array.isArray(body.data) || body.data.length === 0 || body.data.length > 50) {
      return sendJson(res, 400, { error: "Квіз має містити від 1 до 50 питань." });
    }
  }

  const sha = typeof body.sha === "string" ? body.sha : undefined;
  const serialized = JSON.stringify(body.data, null, 2) + "\n";

  try {
    const apiUrl = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${repoPath}`;
    const ghRes = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "generationu-admin"
      },
      body: JSON.stringify({
        message: `Admin update: ${key} (by ${session.u})`,
        content: Buffer.from(serialized, "utf8").toString("base64"),
        branch: REPO_BRANCH,
        sha
      })
    });

    if (!ghRes.ok) {
      const err = await ghRes.json().catch(() => ({}));
      return sendJson(res, ghRes.status, {
        error: err.message || "Не вдалося зберегти файл у GitHub."
      });
    }

    const result = await ghRes.json();
    return sendJson(res, 200, {
      ok: true,
      sha: result.content && result.content.sha,
      commit: result.commit && result.commit.sha
    });
  } catch (err) {
    return sendJson(res, 500, { error: "Помилка при збереженні контенту." });
  }
};
