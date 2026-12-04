import test from "node:test";
import assert from "node:assert/strict";
import {
  canCreateQikinkTestOrder,
  qikinkBaseUrl,
  resolveQikinkEnv,
} from "../src/lib/qikink-config";

test("Qikink uses sandbox unless live mode is explicitly selected", () => {
  assert.equal(resolveQikinkEnv(undefined), "sandbox");
  assert.equal(resolveQikinkEnv("test"), "sandbox");
  assert.equal(resolveQikinkEnv("typo"), "sandbox");
  assert.equal(resolveQikinkEnv("live"), "live");
  assert.equal(qikinkBaseUrl(resolveQikinkEnv(undefined)), "https://sandbox.qikink.com");
  assert.equal(qikinkBaseUrl(resolveQikinkEnv("live")), "https://api.qikink.com");
});

test("the Qikink admin test-order tool is enabled only for exact sandbox mode", () => {
  assert.equal(canCreateQikinkTestOrder("sandbox"), true);
  assert.equal(canCreateQikinkTestOrder("live"), false);
  assert.equal(canCreateQikinkTestOrder(undefined), false);
  assert.equal(canCreateQikinkTestOrder("typo"), false);
});
