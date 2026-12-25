import { describe, expect, it } from "vitest";
import { createSection } from "@/lib/content/sections";
import { cleanSections } from "@/server/clean";
import { cleanRich, renderRich } from "@/server/rich";

describe("cleaning rich text", () => {
  it.each([
    ["scripts", "<p>Hi</p><script>alert(1)</script>", "<p>Hi</p>"],
    ["event handlers", '<p onclick="x()">Hi</p>', "<p>Hi</p>"],
    ["script links", '<a href="javascript:alert(1)">Hi</a>', "<a>Hi</a>"],
    ["styles and classes", '<p style="position:fixed" class="evil">Hi</p>', "<p>Hi</p>"],
    ["embeds from elsewhere", '<iframe src="https://evil.example/"></iframe>', ""],
    ["image payloads", '<img src="data:image/svg+xml,x" onerror="x()" alt="A">', '<img alt="A" />'],
  ])("removes %s", (_, dirty, clean) => expect(cleanRich(dirty)).toBe(clean));

  it("keeps what the editor can make", () => {
    const html =
      '<h2>Title</h2><p><strong>Bold</strong> <a href="https://example.com" target="_blank" rel="noopener">link</a></p>' +
      '<pre><code class="language-css">a{}</code></pre><img src="/media/a/b.webp" alt="A" width="10" height="5" />' +
      '<div data-youtube-video><iframe src="https://www.youtube-nocookie.com/embed/abc"></iframe></div>';
    expect(cleanRich(html)).toBe(html);
  });

  it("keeps the language of code, by any of its names, and no other class", () => {
    for (const name of ["html", "ts", "typescript", "c"]) {
      const block = `<pre><code class="language-${name}">x</code></pre>`;
      expect(cleanRich(block)).toBe(block);
    }
    expect(cleanRich('<pre><code class="language-ts evil">x</code></pre>')).toBe('<pre><code class="language-ts">x</code></pre>');
    expect(cleanRich('<p class="language-ts">x</p>')).toBe("<p>x</p>");
  });

  it("reaches rich text inside sections", () => {
    const [section] = cleanSections([createSection("text", { body: "<p>Hi<script>x</script></p>" })]);
    expect(section.props).toMatchObject({ body: "<p>Hi</p>" });
  });

  it("drops a section that repeats an id", () => {
    const section = createSection("text");
    expect(cleanSections([section, section])).toHaveLength(1);
  });
});

describe("showing rich text", () => {
  it("highlights code and keeps it text", () => {
    const html = renderRich('<pre><code class="language-javascript">const a = "&lt;b&gt;";</code></pre>');
    expect(html).toContain('<span class="hljs-keyword">const</span>');
    expect(html).toContain("&lt;b&gt;");
    expect(html).not.toContain("<b>");
  });

  it("loads images and embeds only when they’re needed", () => {
    expect(renderRich('<img src="https://example.com/a.png" alt="A" />')).toContain('loading="lazy"');
    expect(renderRich('<iframe src="https://www.youtube-nocookie.com/embed/abc"></iframe>')).toContain('title="Embedded video"');
  });
});
