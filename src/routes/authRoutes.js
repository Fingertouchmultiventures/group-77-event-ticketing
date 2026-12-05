import * as authService from "../service/authService.js";
import * as passwordResetService from "../service/passwordResetService.js";
import { getAuthUser } from "../lib/auth.js";

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

export async function handleAuth(req, res, url, body) {
  try {
    if (req.method === "POST" && url.pathname === "/api/auth/signup") {
      return send(res, 201, authService.signup(body));
    }
    if (req.method === "POST" && url.pathname === "/api/auth/login") {
      return send(res, 200, authService.login(body));
    }
    if (req.method === "POST" && url.pathname === "/api/auth/password-reset") {
      return send(res, 200, await passwordResetService.requestPasswordReset(body.email));
    }
    if (req.method === "POST" && url.pathname === "/api/auth/password-reset/confirm") {
      return send(res, 200, passwordResetService.resetPassword(body.token, body.newPassword));
    }
    if (req.method === "GET" && url.pathname === "/api/auth/me") {
      const user = getAuthUser(req);
      if (!user) return send(res, 401, { error: "UNAUTHORIZED", message: "Please sign in first." });
      return send(res, 200, authService.getSession(user.userId));
    }
    if (req.method === "POST" && url.pathname === "/api/auth/password-change") {
      const user = getAuthUser(req);
      if (!user) return send(res, 401, { error: "UNAUTHORIZED", message: "Please sign in first." });
      return send(res, 200, authService.changePassword(user.userId, body.currentPassword, body.newPassword));
    }
  } catch (error) {
    const status = {
      VALIDATION_ERROR: 400,
      UNAUTHORIZED: 401,
      INVALID_CREDENTIALS: 401,
      INVALID_RESET_TOKEN: 400,
      EMAIL_NOT_CONFIGURED: 503,
      EMAIL_DELIVERY_FAILED: 502,
    }[error.code] || 500;
    return send(res, status, { error: error.code || "SERVER_ERROR", message: error.message });
  }
  return send(res, 404, { error: "NOT_FOUND", message: "Route not found." });
}
