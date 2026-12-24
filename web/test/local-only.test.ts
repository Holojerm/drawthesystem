import { expect, test } from "bun:test";
import { isLocalRequest } from "../../scripts/local-only.mjs";

const host = "localhost:7788";

test("allows the CLI, which sends no browser headers", () => {
  expect(isLocalRequest({ host, remoteAddress: "127.0.0.1" })).toBe(true);
});

test("allows the bridge's own page", () => {
  expect(isLocalRequest({ host, origin: "http://localhost:7788", secFetchSite: "same-origin" })).toBe(true);
  expect(isLocalRequest({ host: "127.0.0.1:7788", origin: "http://127.0.0.1:7788" })).toBe(true);
  expect(isLocalRequest({ host: "workbench.localhost:1355", origin: "http://workbench.localhost:1355" })).toBe(true);
});

test("refuses another website, port or opaque origin", () => {
  expect(isLocalRequest({ host, origin: "https://example.com" })).toBe(false);
  expect(isLocalRequest({ host, origin: "http://localhost:3000" })).toBe(false);
  expect(isLocalRequest({ host, origin: "null" })).toBe(false);
  expect(isLocalRequest({ host, secFetchSite: "cross-site" })).toBe(false);
});

test("refuses a foreign hostname that resolves here", () => {
  expect(isLocalRequest({ host: "example.com:7788", origin: "http://example.com:7788" })).toBe(false);
  expect(isLocalRequest({ host: "localhost.example.com" })).toBe(false);
  expect(isLocalRequest({})).toBe(false);
});

test("refuses another machine", () => {
  expect(isLocalRequest({ host, remoteAddress: "192.168.1.20" })).toBe(false);
});
