import test from "node:test";
import assert from "node:assert/strict";
import { consumeRateLimit } from "../src/lib/rate-limit";

function request(ip: string) {
  return new Request("https://example.test", {
    headers: { "x-real-ip": ip },
  });
}

test("per-IP throttling blocks excess requests, isolates addresses, and resets after its window", () => {
  const scope = `rate-limit-test-${Date.now()}`;
  const firstIp = request("192.0.2.10");
  const secondIp = request("192.0.2.11");

  assert.deepEqual(consumeRateLimit(firstIp, scope, 2, 60_000, 1_000), {
    allowed: true,
  });
  assert.deepEqual(consumeRateLimit(firstIp, scope, 2, 60_000, 2_000), {
    allowed: true,
  });
  assert.deepEqual(consumeRateLimit(firstIp, scope, 2, 60_000, 3_000), {
    allowed: false,
    retryAfterSeconds: 58,
  });
  assert.deepEqual(consumeRateLimit(secondIp, scope, 2, 60_000, 3_000), {
    allowed: true,
  });
  assert.deepEqual(consumeRateLimit(firstIp, scope, 2, 60_000, 61_000), {
    allowed: true,
  });
});
