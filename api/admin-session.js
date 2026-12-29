const { sendJson, readSession } = require("./_lib/auth");

module.exports = (req, res) => {
  const session = readSession(req);
  if (!session) {
    return sendJson(res, 200, { authenticated: false });
  }
  return sendJson(res, 200, {
    authenticated: true,
    user: session.u,
    hasGithubToken: Boolean(process.env.GITHUB_CONTENT_TOKEN)
  });
};
