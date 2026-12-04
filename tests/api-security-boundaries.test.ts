import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

test("the public catalogue returns only the storefront projection", () => {
  const route = read("src/app/api/products/route.ts");
  assert.match(route, /getStoreProducts/);
  assert.doesNotMatch(route, /tryFetchCatalogue|ping\(|createOrder\(/);
  assert.doesNotMatch(route, /SUPABASE_SERVICE_ROLE_KEY|QIKINK_CLIENT_SECRET/);
});

test("integration health is available only to a signed-in admin", () => {
  const route = read("src/app/api/status/route.ts");
  assert.match(route, /requireAdmin\(\)/);
  assert.doesNotMatch(route, /error\.message/);
  assert.match(route, /Cache-Control.*no-store/);
});

test("the admin Qikink test-order endpoint refuses live mode before sending", () => {
  const route = read("src/app/api/admin/qikink/route.ts");
  const sandboxGuard = route.indexOf(
    "canCreateQikinkTestOrder(process.env.QIKINK_ENV)",
  );
  const createOrder = route.indexOf("await createOrder(");
  assert.ok(sandboxGuard >= 0);
  assert.ok(createOrder > sandboxGuard);
  assert.match(route, /requireAdmin\(\)/);
});

test("environment files stay out of Git except for the blank example", () => {
  const ignore = read(".gitignore");
  assert.match(ignore, /^\.env\.\*$/m);
  assert.match(ignore, /^!\.env\.example$/m);
});
