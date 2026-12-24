import { expect, test } from "bun:test";
import { renderInline, renderMarkdown } from "../app/composables/useMarkdown";

test("shows raw HTML as text", () => {
  expect(renderMarkdown("<img src=x onerror=alert(1)>")).not.toContain("<img");
  expect(renderInline("a <script>alert(1)</script>")).not.toContain("<script");
});

test("drops the target of an unsafe link or image", () => {
  expect(renderInline("[x](javascript:alert(1))")).toBe("x");
  expect(renderInline("[x](java&#9;script:alert(1))")).not.toContain("href");
  expect(renderInline("![x](data:text/html,hi)")).toBe("x");
});

test("keeps ordinary markdown", () => {
  expect(renderInline("**b** [x](https://example.com)")).toBe('<strong>b</strong> <a href="https://example.com">x</a>');
  expect(renderMarkdown("# T")).toContain("<h1>T</h1>");
});
