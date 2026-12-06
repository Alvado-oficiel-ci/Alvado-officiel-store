const encoder = new TextEncoder();

async function sign(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(value)
  );

  return btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function createSession(secret) {
  const expires = Date.now() + 8 * 60 * 60 * 1000;
  const payload = btoa(JSON.stringify({ expires }));
  const signature = await sign(payload, secret);

  return `${payload}.${signature}`;
}

export async function verifySession(token, secret) {
  if (!token || !secret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, signature] = parts;
  const expected = await sign(payload, secret);

  if (signature !== expected) return false;

  try {
    const data = JSON.parse(atob(payload));
    return Number.isFinite(data.expires) && data.expires > Date.now();
  } catch {
    return false;
  }
}
