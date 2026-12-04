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

test("order tracking queries Qikink only after finding a matching local order", () => {
  const route = read("src/app/api/orders/track/route.ts");
  const lookup = route.indexOf("await listOrders(");
  const localGate = route.indexOf("local &&");
  assert.ok(localGate >= 0 && lookup > localGate);
  assert.doesNotMatch(route.slice(localGate, lookup), /!local\s*\|\|/);
});

test("admin product pages verify their own session before reading product data", () => {
  const listPage = read("src/app/admin/(dash)/products/page.tsx");
  const detailPage = read("src/app/admin/(dash)/products/[id]/page.tsx");
  const listAuth = listPage.indexOf("await isAdminSignedIn()");
  const listRead = listPage.indexOf("await getAllProducts()");
  const detailAuth = detailPage.indexOf("await isAdminSignedIn()");
  const detailRead = detailPage.indexOf("await getProductById(id)");
  assert.ok(listAuth >= 0 && listRead > listAuth);
  assert.ok(detailAuth >= 0 && detailRead > detailAuth);
});

test("middleware validates admin session signatures and sensitive endpoints are throttled", () => {
  const middleware = read("src/middleware.ts");
  assert.match(middleware, /verifyAdminSessionSignature/);
  assert.doesNotMatch(middleware, /cookies\.has\(/);
  for (const path of [
    "src/app/api/admin/login/route.ts",
    "src/app/api/order-access/route.ts",
    "src/app/api/orders/track/route.ts",
  ]) {
    assert.match(read(path), /consumeRateLimit/);
  }
});

test("environment files stay out of Git except for the blank example", () => {
  const ignore = read(".gitignore");
  assert.match(ignore, /^\.env\.\*$/m);
  assert.match(ignore, /^!\.env\.example$/m);
});
