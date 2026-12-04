import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyAdminSessionSignature } from "../src/lib/admin-session-token";

const secret = "test-only-admin-session-signing-key";
const now = 1_800_000_000_000;

function signature(payload: string, key = secret) {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

test("admin session verification checks format, expiry and HMAC signature", async () => {
  const issuedAt = now - 1_000;
  const expiresAt = now + 60_000;
  const payload = `${issuedAt}.${expiresAt}`;
  const token = `${payload}.${signature(payload)}`;

  assert.deepEqual(
    await verifyAdminSessionSignature(token, secret, now),
    { issuedAt },
  );
  assert.equal(
    await verifyAdminSessionSignature(
      `${payload}.${signature(payload, "different-test-key")}`,
      secret,
      now,
    ),
    null,
  );
  assert.equal(
    await verifyAdminSessionSignature(`${payload}.${"A".repeat(43)}`, secret, now),
    null,
  );
  assert.equal(
    await verifyAdminSessionSignature(
      `${issuedAt}.${now - 1}.${signature(`${issuedAt}.${now - 1}`)}`,
      secret,
      now,
    ),
    null,
  );
  assert.equal(await verifyAdminSessionSignature("malformed", secret, now), null);
});

test("admin session verifier accepts the supported legacy signed token format", async () => {
  const expiresAt = now + 60_000;
  const token = `${expiresAt}.${signature(String(expiresAt))}`;
  assert.deepEqual(
    await verifyAdminSessionSignature(token, secret, now),
    { issuedAt: 0 },
  );
});
