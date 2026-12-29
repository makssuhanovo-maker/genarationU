function renderResult(status, payload) {
  const content = JSON.stringify(payload);
  const message = `authorization:github:${status}:${content}`;
  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <title>Авторизація GitHub</title>
</head>
<body>
  <script>
    (function () {
      var message = ${JSON.stringify(message)};
      function receiveMessage(event) {
        window.opener.postMessage(message, event.origin);
        window.removeEventListener("message", receiveMessage, false);
        window.close();
      }
      if (!window.opener) {
        document.body.textContent = "Готово. Закрийте це вікно та поверніться до /admin.";
        return;
      }
      window.addEventListener("message", receiveMessage, false);
      window.opener.postMessage("authorizing:github", "*");
    })();
  </script>
</body>
</html>`;
}

module.exports = async (req, res) => {
  const clientId = process.env.OAUTH_GITHUB_CLIENT_ID;
  const clientSecret = process.env.OAUTH_GITHUB_CLIENT_SECRET;

  res.setHeader("Content-Type", "text/html; charset=utf-8");

  if (!clientId || !clientSecret) {
    res.statusCode = 500;
    res.end(renderResult("error", { error: "Missing OAuth environment variables on Vercel." }));
    return;
  }

  const url = new URL(req.url, "https://www.generationu.space");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!code) {
    res.statusCode = 400;
    res.end(renderResult("error", { error: "Missing authorization code from GitHub." }));
    return;
  }

  const cookies = Object.fromEntries(
    (req.headers.cookie || "")
      .split(";")
      .map((part) => part.trim().split("="))
      .filter(([k]) => k)
  );

  if (cookies.decap_oauth_state && state && cookies.decap_oauth_state !== state) {
    res.statusCode = 403;
    res.end(renderResult("error", { error: "Invalid OAuth state." }));
    return;
  }

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code
      })
    });

    const data = await tokenResponse.json();

    if (!data.access_token) {
      res.statusCode = 401;
      res.end(renderResult("error", { error: data.error_description || data.error || "Token exchange failed." }));
      return;
    }

    res.statusCode = 200;
    res.setHeader("Set-Cookie", "decap_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/api/callback; Max-Age=0");
    res.end(renderResult("success", { token: data.access_token, provider: "github" }));
  } catch (error) {
    res.statusCode = 500;
    res.end(renderResult("error", { error: "Failed to contact GitHub OAuth." }));
  }
};
