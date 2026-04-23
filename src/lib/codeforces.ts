import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { chromium } from "playwright";

const CF_BASE_URL = "https://codeforces.com";
const SESSION_REFRESH_HOURS = 12;

function getEncryptionKey(): Buffer {
  const raw = process.env.CF_COOKIE_ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET || "";
  if (!raw) {
    throw new Error("CF_COOKIE_ENCRYPTION_KEY (or NEXTAUTH_SECRET) must be set");
  }
  return createHash("sha256").update(raw).digest();
}

export function encryptSecret(value: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${encrypted.toString("base64")}`;
}

export function decryptSecret(payload: string | null | undefined): string | null {
  if (!payload) return null;
  const [ivB64, tagB64, dataB64] = payload.split(".");
  if (!ivB64 || !tagB64 || !dataB64) {
    // Backward compatibility for previously stored plaintext values.
    return payload;
  }

  const key = getEncryptionKey();
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function serializeCookieHeader(
  cookies: { name: string; value: string; domain?: string }[],
  domain = "codeforces.com"
): string {
  return cookies
    .filter((cookie) => cookie.domain?.includes(domain))
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");
}

export function normalizeCookieHeader(rawCookie: string): string {
  const trimmed = rawCookie.trim();
  if (!trimmed) return "";
  // Legacy format support: we previously stored only the JSESSIONID value.
  if (!trimmed.includes("=")) {
    return `JSESSIONID=${trimmed}`;
  }
  return trimmed;
}

export function getEstimatedSessionExpiry(): Date {
  const expires = new Date();
  expires.setHours(expires.getHours() + SESSION_REFRESH_HOURS);
  return expires;
}

function isRedirectToEnter(status: number, location: string | null): boolean {
  if (!(status >= 300 && status < 400)) return false;
  return !!location && location.includes("/enter");
}

export async function verifyCodeforcesCookieHeader(cookieHeader: string): Promise<boolean> {
  try {
    const normalizedCookieHeader = normalizeCookieHeader(cookieHeader);
    if (!normalizedCookieHeader) return false;

    const response = await fetch(`${CF_BASE_URL}/problemset?locale=en`, {
      headers: {
        Cookie: normalizedCookieHeader,
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      redirect: "manual",
    });

    if (isRedirectToEnter(response.status, response.headers.get("location"))) {
      return false;
    }
    return response.status === 200;
  } catch {
    return false;
  }
}

export async function loginCodeforcesAndGetCookieHeader(
  handleOrEmail: string,
  password: string
): Promise<string> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(`${CF_BASE_URL}/enter`, { waitUntil: "domcontentloaded" });
    await page.fill('input[name="handleOrEmail"]', handleOrEmail);
    await page.fill('input[name="password"]', password);
    await page.click('input[type="submit"], .submit');
    await page.waitForURL(/codeforces\.com\/(?!enter)/, { timeout: 20000 });

    const cookies = await context.cookies();
    const cookieHeader = serializeCookieHeader(cookies);

    if (!cookieHeader.includes("JSESSIONID=")) {
      throw new Error("Codeforces login succeeded but no JSESSIONID cookie was returned");
    }

    const verified = await verifyCodeforcesCookieHeader(cookieHeader);
    if (!verified) {
      throw new Error("Codeforces session could not be verified");
    }

    return cookieHeader;
  } finally {
    await browser.close();
  }
}

export async function verifyCodeforcesHandleExists(handle: string): Promise<boolean> {
  const normalizedHandle = handle.trim();
  if (!normalizedHandle) return false;

  try {
    const response = await fetch(
      `${CF_BASE_URL}/api/user.info?handles=${encodeURIComponent(normalizedHandle)}`
    );
    const data = await response.json();
    return data?.status === "OK";
  } catch {
    return false;
  }
}
