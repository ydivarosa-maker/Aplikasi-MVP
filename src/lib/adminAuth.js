import { createHmac, createHash, scryptSync, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_COOKIE = "safiranaila_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 8;

const SESSION_ISSUER = "safiranaila-batik";

function safeEqual(left, right) {
  const leftDigest = createHash("sha256").update(String(left)).digest();
  const rightDigest = createHash("sha256").update(String(right)).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

function getSessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || "";
}

export function verifyConfiguredAdminCredentials(username, password) {
  const configuredIdentity =
    process.env.ADMIN_USERNAME || process.env.ADMIN_EMAIL || "";
  const encodedHash = process.env.ADMIN_PASSWORD_HASH || "";
  const [algorithm, saltText, hashText] = encodedHash.split("$");

  if (
    !configuredIdentity ||
    algorithm !== "scrypt" ||
    !saltText ||
    !hashText
  ) {
    return false;
  }

  const salt = Buffer.from(saltText, "base64url");
  const expectedHash = Buffer.from(hashText, "base64url");
  if (salt.length < 16 || expectedHash.length < 32) return false;

  const identityMatches = safeEqual(
    String(username || "").trim().toLowerCase(),
    configuredIdentity.trim().toLowerCase(),
  );
  const submittedHash = scryptSync(String(password || ""), salt, expectedHash.length);
  const passwordMatches = timingSafeEqual(submittedHash, expectedHash);

  return identityMatches && passwordMatches;
}

export function createAdminSessionToken() {
  const secret = getSessionSecret();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured");

  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      iss: SESSION_ISSUER,
      sub: "admin",
      iat: now,
      exp: now + ADMIN_SESSION_MAX_AGE,
    }),
  ).toString("base64url");
  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

export function verifyAdminSessionToken(token) {
  const secret = getSessionSecret();
  if (!secret || typeof token !== "string") return false;

  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return false;

  const expectedSignature = createHmac("sha256", secret)
    .update(payload)
    .digest();
  const actualSignature = Buffer.from(signature, "base64url");
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return false;
  }

  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const now = Math.floor(Date.now() / 1000);
    return (
      claims.iss === SESSION_ISSUER &&
      claims.sub === "admin" &&
      Number.isInteger(claims.exp) &&
      Number.isInteger(claims.iat) &&
      claims.iat <= now + 60 &&
      claims.exp > now &&
      claims.exp - claims.iat <= ADMIN_SESSION_MAX_AGE
    );
  } catch {
    return false;
  }
}
