import { describe, expect, it } from "vitest";
import { cleanPath, fillIn, followsTitle, isBlankHtml, isTimeZone, readableName, safeHref, slugFrom, slugify, stripHtml, textDirection, truncate } from "@/lib/text";
import { embedFor, embedHost, mapFor } from "@/lib/embeds";
import { platformOf } from "@/admin/settings/socials";

describe("addresses", () => {
  it.each([
    ["Hello, World!", "hello-world"],
    ["Crème Brûlée à la carte", "creme-brulee-a-la-carte"],
    ["It’s Anna's", "its-annas"],
    ["ភាសាខ្មែរ ងាយ", "ភាសាខ្មែរ-ងាយ"],
    ["日本語 テスト", "日本語-テスト"],
    ["  --  ", ""],
  ])("turns %j into %j", (title, slug) => expect(slugify(title)).toBe(slug));

  it("makes words of a file name, unless it already has some", () => {
    expect(["yellow_house-02", "DSC_0234", "Black-and-white pier", " évora "].map(readableName)).toEqual(["Yellow house 02", "DSC 0234", "Black-and-white pier", "Évora"]);
  });

  it("keeps the parts of a longer address and drops empty ones", () => {
    expect(cleanPath("/Work//2024 & later/")).toBe("work/2024-later");
  });

  it("knows an address made from the title from one somebody typed", () => {
    expect(followsTitle("tide-tables", "Tide tables")).toBe(true);
    expect(followsTitle("tide-tables-2", "Tide tables")).toBe(true);
    expect(followsTitle("tide-tables-draft", "Tide tables")).toBe(false);
    expect(followsTitle("tides", "Tide tables")).toBe(false);
    expect(followsTitle("", "")).toBe(false);
  });

  it("reads percent-encoded addresses", () => {
    expect(slugFrom([encodeURIComponent("ខ្មែរ")])).toBe("ខ្មែរ");
    expect(slugFrom("%E0%A4%A")).toBe("%E0%A4%A");
  });
});

describe("links typed by the owner", () => {
  it.each([
    ["example.com/work", "https://example.com/work"],
    ["https://example.com", "https://example.com"],
    ["me@example.com", "mailto:me@example.com"],
    ["about", "/about"],
    ["/about", "/about"],
    ["#contact", "#contact"],
    ["localhost:3000", "/localhost:3000"],
    ["", ""],
  ])("reads %j as %j", (typed, href) => expect(safeHref(typed)).toBe(href));

  it.each(["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,<script>", "vbscript:x"])("refuses %j", (typed) =>
    expect(safeHref(typed)).toBe(""),
  );
});

describe("text", () => {
  it("reduces rich text to plain words", () => {
    expect(stripHtml("<p>One &amp; two</p><p>three&nbsp;four</p>")).toBe("One & two three four");
    expect(isBlankHtml("<p> </p>")).toBe(true);
    expect(isBlankHtml('<p><img src="/a.png"></p>')).toBe(false);
  });

  it("shortens at a word", () => {
    expect(truncate("A sentence that goes on", 12)).toBe("A sentence…");
    expect(truncate("Short", 12)).toBe("Short");
  });

  it("fills in placeholders and leaves unknown ones alone", () => {
    expect(fillIn("© {year} {name} {x}", { year: 2030, name: "Ada" })).toBe("© 2030 Ada {x}");
  });

  it("knows right-to-left languages and real time zones", () => {
    expect(textDirection("ar-EG")).toBe("rtl");
    expect(textDirection("km")).toBeUndefined();
    expect(isTimeZone("Asia/Phnom_Penh")).toBe(true);
    expect(isTimeZone("Mars/Olympus")).toBe(false);
    expect(isTimeZone("")).toBe(false);
  });
});

describe("embeds", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=42"],
    ["youtu.be/dQw4w9WgXcQ", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"],
    ["https://youtube.com/shorts/dQw4w9WgXcQ", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"],
    ["https://vimeo.com/76979871", "https://player.vimeo.com/video/76979871"],
    ["https://www.youtube.com/playlist?list=PL123", "https://www.youtube-nocookie.com/embed/videoseries?list=PL123"],
    ["https://www.figma.com/embed?x=1", "https://www.figma.com/embed?x=1"],
    ["https://www.figma.com/design/abc/File", "https://www.figma.com/embed?embed_host=share&url=https%3A%2F%2Fwww.figma.com%2Fdesign%2Fabc%2FFile"],
    ["https://open.spotify.com/intl-fr/track/abc?si=x", "https://open.spotify.com/embed/track/abc"],
    ["https://soundcloud.com/forss/flickermood?in=x", "https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fforss%2Fflickermood"],
    ["https://codepen.io/ada/pen/abc", "https://codepen.io/ada/embed/abc?default-tab=result"],
    ["https://codepen.io/team/codepen/pen/abc", "https://codepen.io/team/codepen/embed/abc?default-tab=result"],
    ["https://docs.google.com/presentation/d/abc/edit#slide=1", "https://docs.google.com/presentation/d/abc/embed"],
    ["https://docs.google.com/forms/d/e/abc/viewform?usp=x", "https://docs.google.com/forms/d/e/abc/viewform?embedded=true"],
    ["https://www.google.com/maps/place/Nyhavn,+Copenhagen/@55.6,12.5,17z", "https://www.google.com/maps?q=Nyhavn%2C%20Copenhagen&output=embed"],
    ["https://www.google.com/maps/place/100%+Pizza", "https://www.google.com/maps?q=100%25%20Pizza&output=embed"],
    ["https://example.com/page", "https://example.com/page"],
  ])("embeds %s", (typed, src) => expect(embedFor(typed)).toEqual({ kind: "frame", src }));

  it("plays video files directly and ignores what isn’t an address", () => {
    expect(embedFor("/media/abc/clip.mp4")).toEqual({ kind: "file", src: "/media/abc/clip.mp4" });
    expect(embedFor("https://example.com/clip.webm")?.kind).toBe("file");
    expect(embedFor("not a link")).toBeNull();
    expect(embedFor("https://youtube.com/watch")).toBeNull();
    expect(embedFor("https://codepen.io/ada")).toBeNull();
  });

  it("finds a place on the map and says whose content it is", () => {
    expect(mapFor(" ")).toBeNull();
    expect(mapFor("Nyhavn 1")).toEqual({ kind: "frame", src: "https://www.google.com/maps?q=Nyhavn%201&output=embed" });
    expect(embedHost(mapFor("Nyhavn 1")!)).toBe("google.com");
    expect(embedHost(embedFor("youtu.be/dQw4w9WgXcQ")!)).toBe("youtube.com");
    expect(embedHost(embedFor("https://open.spotify.com/track/abc")!)).toBe("spotify.com");
  });
});

describe("social links", () => {
  it.each([
    ["github.com/ada", "github"],
    ["https://www.linkedin.com/in/ada", "linkedin"],
    ["https://x.com/ada", "x"],
    ["t.me/ada", "telegram"],
    ["https://dropbox.com/x.com", null],
    ["https://example.com", null],
  ])("recognizes %s", (url, platform) => expect(platformOf(url)).toBe(platform));
});
