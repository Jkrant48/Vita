import {
  createHash,
  createHmac,
  timingSafeEqual,
} from "node:crypto";

const SESSION_TTL_SECONDS = 8 * 60 * 60;

function sessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 characters.");
  }
  return secret;
}

function signatureFor(timestamp) {
  return createHmac("sha256", sessionSecret())
    .update(`${process.env.ADMIN_USERNAME}:${timestamp}`)
    .digest("base64url");
}

function safeEqual(left, right) {
  const leftHash = createHash("sha256").update(left).digest();
  const rightHash = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

function readCookie(request, name) {
  const cookies = request.headers.cookie?.split(";") ?? [];
  const cookie = cookies.find((item) => item.trim().startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.trim().slice(name.length + 1)) : "";
}

export function authenticateAdmin(request, response, next) {
  try {
    const [timestamp, signature, extra] = readCookie(request, "vita_admin").split(".");
    const issuedAt = Number(timestamp);
    const now = Math.floor(Date.now() / 1000);
    if (
      extra !== undefined ||
      !Number.isInteger(issuedAt) ||
      issuedAt > now ||
      now - issuedAt > SESSION_TTL_SECONDS ||
      !signature ||
      !safeEqual(signature, signatureFor(timestamp))
    ) {
      return response.status(401).json({ error: "Admin login required." });
    }

    next();
  } catch (error) {
    next(error);
  }
}

export function createAdminSession(request, response) {
  const { username, password } = request.body ?? {};
  const configuredUsername = process.env.ADMIN_USERNAME;
  const configuredPassword = process.env.ADMIN_PASSWORD;

  if (!configuredUsername || !configuredPassword) {
    return response.status(503).json({
      error: "Admin login is not configured on the server.",
    });
  }

  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    !safeEqual(username, configuredUsername) ||
    !safeEqual(password, configuredPassword)
  ) {
    return response.status(401).json({ error: "Invalid username or password." });
  }

  const timestamp = String(Math.floor(Date.now() / 1000));
  const token = `${timestamp}.${signatureFor(timestamp)}`;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `vita_admin=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${SESSION_TTL_SECONDS}${secure}`,
  );
  return response.json({ authenticated: true });
}

export function clearAdminSession(_request, response) {
  response.setHeader(
    "Set-Cookie",
    "vita_admin=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0",
  );
  return response.status(204).end();
}

export function isAdminAuthenticated(request) {
  try {
    const [timestamp, signature, extra] = readCookie(request, "vita_admin").split(".");
    const issuedAt = Number(timestamp);
    const now = Math.floor(Date.now() / 1000);
    return (
      extra === undefined &&
      Number.isInteger(issuedAt) &&
      issuedAt <= now &&
      now - issuedAt <= SESSION_TTL_SECONDS &&
      Boolean(signature) &&
      safeEqual(signature, signatureFor(timestamp))
    );
  } catch {
    return false;
  }
}
