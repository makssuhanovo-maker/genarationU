const ALLOWED_ORIGIN = "https://www.generationu.space";

function renderResult(status, payload) {
  const content = JSON.stringify(payload);
  const message = `authorization:github:${status}:${content}`;
  const isSuccess = status === "success" && payload && payload.token;
  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <title>Авторизація GitHub</title>
</head>
<body>
  <p>Завершуємо вхід в адмінку...</p>
  <script>
    (function () {
      var allowedOrigin = ${JSON.stringify(ALLOWED_ORIGIN)};
      var message = ${JSON.stringify(message)};
      var isSuccess = ${JSON.stringify(Boolean(isSuccess))};
      var token = ${JSON.stringify(isSuccess ? payload.token : null)};
      var errorText = ${JSON.stringify(!isSuccess && payload && payload.error ? payload.error : "")};

      function receiveMessage(event) {
        if (event.origin !== allowedOrigin) return;
        window.opener.postMessage(message, allowedOrigin);
        window.removeEventListener("message", receiveMessage, false);
        window.close();
      }

      if (window.opener) {
        window.addEventListener("message", receiveMessage, false);
        window.opener.postMessage("authorizing:github", allowedOrigin);
        return;
      }

      if (isSuccess && token) {
        try {
          var user = JSON.stringify({
            token: token,
            backendName: "github",
            useOpenAuthoring: false
          });
          localStorage.setItem("decap-cms-user", user);
          localStorage.setItem("netlify-cms-user", user);
        } catch (err) {}
        window.location.replace(allowedOrigin + "/admin/");
        return;
      }

      document.body.textContent = "Помилка входу: " + (errorText || "не вдалося завершити авторизацію GitHub.");
    })();
  </script>
</body>
</html>`;
}

module.exports = async (req, res) => {
  const clientId = process.env.OAUTH_GITHUB_CLIENT_ID;
  const clientSecret = process.env.OAUTH_GITHUB_CLIENT_SECRET;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  if (!clientId || !clientSecret) {
    res.statusCode = 500;
    res.end(renderResult("error", { error: "Missing OAuth environment variables on Vercel." }));
    return;
  }

  const url = new URL(req.url, ALLOWED_ORIGIN);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!code || !state) {
    res.statusCode = 400;
    res.end(renderResult("error", { error: "Missing authorization code or state from GitHub." }));
    return;
  }

  const cookies = Object.fromEntries(
    (req.headers.cookie || "")
      .split(";")
      .map((part) => {
        const idx = part.indexOf("=");
        if (idx === -1) return [];
        return [part.slice(0, idx).trim(), part.slice(idx + 1).trim()];
      })
      .filter((entry) => entry.length === 2 && entry[0])
  );

  if (!cookies.decap_oauth_state || cookies.decap_oauth_state !== state) {
    res.statusCode = 403;
    res.end(renderResult("error", { error: "Invalid or missing OAuth state." }));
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
        code,
        redirect_uri: `${ALLOWED_ORIGIN}/api/callback`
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
