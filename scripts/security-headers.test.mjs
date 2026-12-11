import assert from "node:assert/strict";
import { test } from "node:test";
import nextConfig from "../next.config.js";

function toHeaderMap(rules, source) {
  const match = rules.find((rule) => rule.source === source);
  assert.ok(match, `Missing header rule for ${source}`);
  return Object.fromEntries(
    match.headers.map((entry) => [entry.key, entry.value]),
  );
}

void test("headers() enforces baseline security headers in production and exempts /_next/image from frame-ancestors override", async () => {
  const prevEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = "production";
    const prodRules = await nextConfig.headers();
    const globalHeaders = toHeaderMap(prodRules, "/(.*)");
    assert.equal(globalHeaders["X-Content-Type-Options"], "nosniff");
    assert.equal(globalHeaders["X-Frame-Options"], "DENY");
    assert.equal(
      globalHeaders["Referrer-Policy"],
      "strict-origin-when-cross-origin",
    );
    assert.equal(
      globalHeaders["Permissions-Policy"],
      "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    );
    assert.equal(
      globalHeaders["Strict-Transport-Security"],
      "max-age=31536000; includeSubDomains",
    );

    const cspHeaders = toHeaderMap(prodRules, "/((?!_next/image).*)");
    assert.equal(
      cspHeaders["Content-Security-Policy"],
      "frame-ancestors 'none'",
    );

    process.env.NODE_ENV = "development";
    const devRules = await nextConfig.headers();
    const devGlobal = toHeaderMap(devRules, "/(.*)");
    assert.equal(devGlobal["Strict-Transport-Security"], undefined);
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});
