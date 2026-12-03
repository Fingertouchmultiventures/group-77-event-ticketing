import * as authService from "../service/authService.js";

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

export function handleAuth(req, res, url, body) {
  try {
    if (req.method === "POST" && url.pathname === "/api/auth/signup") {
      return send(res, 201, authService.signup(body));
    }
    if (req.method === "POST" && url.pathname === "/api/auth/login") {
      return send(res, 200, authService.login(body));
    }
  } catch (error) {
    const status = { VALIDATION_ERROR: 400, UNAUTHORIZED: 401 }[error.code] || 500;
    return send(res, status, { error: error.code, message: error.message });
  }
  return send(res, 404, { error: "NOT_FOUND", message: "Route not found." });
}
