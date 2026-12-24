import { Marked } from "marked";

// Session files, imported bundles and researched profiles can carry text from
// anywhere, so raw HTML is shown as text and a link or image keeps its target
// only for a safe scheme.
const SAFE_URL = /^(https?:|mailto:|\/(?!\/)|#|\.{1,2}\/)/i;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isSafeUrl(href: string): boolean {
  // Browsers drop tabs and newlines inside a URL, which would let `java\tscript:` through.
  return SAFE_URL.test(href.replace(/[\u0000- ]/g, ""));
}

const markdown = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    html({ text }) {
      return escapeHtml(text);
    },
    link(token) {
      return isSafeUrl(token.href) ? false : this.parser.parseInline(token.tokens);
    },
    image(token) {
      return isSafeUrl(token.href) ? false : escapeHtml(token.text);
    },
  },
});

export function renderMarkdown(md: string | null | undefined) {
  if (!md) return "";
  return markdown.parse(md) as string;
}
/** Inline-only markdown (bold, code, links) for list items rendered outside a prose block. */
export function renderInline(md: string | null | undefined) {
  if (!md) return "";
  return markdown.parseInline(md) as string;
}
