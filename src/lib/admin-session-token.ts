const encoder = new TextEncoder();

type VerifiedToken = { issuedAt: number };

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function constantTimeEqual(left: string, right: string) {
  const a = encoder.encode(left);
  const b = encoder.encode(right);
  let difference = a.length ^ b.length;
  for (let index = 0; index < Math.max(a.length, b.length); index++)
    difference |= (a[index] ?? 0) ^ (b[index] ?? 0);
  return difference === 0;
}

export async function signAdminSessionPayload(payload: string, secret?: string) {
  if (!secret) throw new Error("Admin session secret is not configured.");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return base64url(
    new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload))),
  );
}

/** Verify the token shape, expiry, and HMAC without accessing server-only data. */
export async function verifyAdminSessionSignature(
  token: string | undefined,
  secret: string | undefined,
  now = Date.now(),
): Promise<VerifiedToken | null> {
  if (!token || token.length > 512 || !secret) return null;

  const parts = token.split(".");
  let issuedAt = 0;
  let expiresAt: string | undefined;
  let payload: string | undefined;
  let signature: string | undefined;

  if (parts.length === 2) {
    // Older sessions signed only the expiry; preserve their existing format.
    [expiresAt, signature] = parts;
    payload = expiresAt;
  } else if (parts.length === 3) {
    const [issuedAtText, expiryText, tokenSignature] = parts;
    if (!/^\d+$/.test(issuedAtText ?? "")) return null;
    issuedAt = Number(issuedAtText);
    expiresAt = expiryText;
    signature = tokenSignature;
    payload = `${issuedAtText}.${expiryText}`;
  } else {
    return null;
  }

  const expiry = Number(expiresAt);
  if (
    !/^\d+$/.test(expiresAt ?? "") ||
    !Number.isSafeInteger(expiry) ||
    expiry <= now ||
    !Number.isSafeInteger(issuedAt) ||
    issuedAt > now ||
    !/^[A-Za-z0-9_-]{43}$/.test(signature ?? "") ||
    !payload
  ) {
    return null;
  }

  try {
    const expected = await signAdminSessionPayload(payload, secret);
    return constantTimeEqual(signature!, expected) ? { issuedAt } : null;
  } catch {
    return null;
  }
}
