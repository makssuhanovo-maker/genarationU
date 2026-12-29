const {
  CONTENT_FILES,
  REPO_OWNER,
  REPO_NAME,
  REPO_BRANCH,
  sendJson,
  readSession
} = require("./_lib/auth");

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  const session = readSession(req);
  if (!session) {
    return sendJson(res, 401, { error: "Необхідна авторизація." });
  }

  const url = new URL(req.url, "https://www.generationu.space");
  const key = url.searchParams.get("file") || "";
  const repoPath = CONTENT_FILES[key];
  if (!repoPath) {
    return sendJson(res, 400, { error: "Невідомий файл контенту." });
  }

  const token = process.env.GITHUB_CONTENT_TOKEN;
  if (!token) {
    return sendJson(res, 503, { error: "Не додано змінну GITHUB_CONTENT_TOKEN у Vercel." });
  }

  try {
    const apiUrl = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${repoPath}?ref=${REPO_BRANCH}`;
    const ghRes = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "generationu-admin"
      }
    });

    if (!ghRes.ok) {
      const errText = await ghRes.text();
      return sendJson(res, ghRes.status, { error: "Не вдалося прочитати файл із GitHub.", details: errText.slice(0, 200) });
    }

    const fileData = await ghRes.json();
    const contentText = Buffer.from(fileData.content, "base64").toString("utf8");
    const parsed = JSON.parse(contentText);

    return sendJson(res, 200, {
      file: key,
      sha: fileData.sha,
      data: parsed
    });
  } catch (err) {
    return sendJson(res, 500, { error: "Помилка при завантаженні контенту." });
  }
};
