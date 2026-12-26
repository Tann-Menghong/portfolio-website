import { z } from "zod";
import { newId } from "@/lib/id";
import { options } from "../fields";
import { bool, id, imageValue, linkValue, listOf, num, oneOf, str } from "../values";
import { define, heading, intro, text } from "./define";

export const BLOCKS = {
  text: define({
    label: "Text",
    description: "Headings, paragraphs, lists and links, written freely.",
    group: "Building blocks",
    search: "paragraph writing rich article",
    schema: z.object({
      heading: str(),
      body: str(),
      layout: oneOf(["stacked", "split"], "stacked"),
    }),
    fields: [
      heading,
      { kind: "choice", name: "layout", label: "Layout", options: options(["stacked", "Stacked"], ["split", "Heading beside text"]) },
      { kind: "rich", name: "body", label: "Text" },
    ],
    create: () => ({ heading: "A heading", body: "<p>Start writing here.</p>" }),
  }),

  faq: define({
    label: "Questions",
    description: "Answers people can open one by one.",
    group: "Building blocks",
    search: "faq accordion answers help",
    schema: z.object({
      heading: str(),
      intro: str(),
      items: listOf(z.object({ id: id(), question: str(), answer: str() })),
    }),
    fields: [
      heading,
      intro,
      {
        kind: "list",
        name: "items",
        label: "Questions",
        item: "question",
        title: (i) => text(i.question, "Untitled question"),
        fields: [
          { kind: "text", name: "question", label: "Question" },
          { kind: "textarea", name: "answer", label: "Answer", rows: 4 },
        ],
        create: () => ({ id: newId(), question: "New question", answer: "" }),
      },
    ],
    create: () => ({
      heading: "Common questions",
      items: [
        { id: newId(), question: "How do we start?", answer: "Describe your first step: a call, a short brief, or an email." },
        { id: newId(), question: "How long does it take?", answer: "Give a range you’re comfortable with." },
      ],
    }),
  }),

  html: define({
    label: "Custom HTML",
    description: "Paste any HTML, like a booking widget or a newsletter form.",
    group: "Building blocks",
    search: "code script widget newsletter",
    schema: z.object({ code: str() }),
    fields: [
      {
        kind: "code",
        name: "code",
        label: "HTML",
        language: "html",
        rows: 14,
        help: "This is added to the page exactly as written, scripts included. Only paste code you trust.",
      },
    ],
    create: () => ({ code: "<p>Your HTML goes here.</p>" }),
  }),

  divider: define({
    label: "Divider",
    description: "A line, a strip of pattern, or just some breathing room.",
    group: "Building blocks",
    search: "line spacer space separator pattern",
    schema: z.object({ kind: oneOf(["line", "pattern", "space"], "pattern"), size: num(8, 320, 96) }),
    fields: [
      { kind: "choice", name: "kind", label: "Kind", options: options(["line", "Line"], ["pattern", "Pattern"], ["space", "Space"]) },
      { kind: "slider", name: "size", label: "Height", min: 8, max: 320, step: 8, unit: "px", when: (p) => p.kind !== "line" },
    ],
    create: () => ({}),
    style: { top: "none", bottom: "none", width: "full" },
  }),

  columns: define({
    label: "Columns",
    description: "Up to four columns, each with a picture, words and a link in any mix.",
    group: "Building blocks",
    search: "grid cards features boxes layout",
    schema: z.object({
      heading: str(),
      intro: str(),
      columns: num(1, 4, 3),
      ratio: oneOf(["auto", "16/10", "4/3", "1/1", "3/4"], "4/3"),
      cards: bool(false),
      items: listOf(z.object({ id: id(), image: imageValue, icon: str(), title: str(), body: str(), link: linkValue })),
    }),
    fields: [
      heading,
      intro,
      { kind: "slider", name: "columns", label: "Columns", min: 1, max: 4, step: 1 },
      {
        kind: "select",
        name: "ratio",
        label: "Shape of the pictures",
        options: options(["auto", "As they are"], ["16/10", "Wide 16:10"], ["4/3", "Classic 4:3"], ["1/1", "Square"], ["3/4", "Tall 3:4"]),
      },
      { kind: "toggle", name: "cards", label: "Put each column on a card" },
      {
        kind: "list",
        name: "items",
        label: "Columns",
        item: "column",
        title: (i) => text(i.title, "Untitled column"),
        fields: [
          { kind: "image", name: "image", label: "Picture" },
          { kind: "icon", name: "icon", label: "Icon" },
          { kind: "text", name: "title", label: "Heading" },
          { kind: "rich", name: "body", label: "Text" },
          { kind: "link", name: "link", label: "Link" },
        ],
        create: () => ({ id: newId(), image: null, icon: "", title: "New column", body: "", link: undefined }),
      },
    ],
    create: () => ({
      items: ["First column", "Second column", "Third column"].map((title) => ({
        id: newId(),
        image: null,
        title,
        body: "<p>Write anything here. Add a picture, an icon or a link, or leave them out.</p>",
      })),
    }),
  }),

  marquee: define({
    label: "Moving words",
    description: "A line of words gliding across the page.",
    group: "Building blocks",
    search: "ticker scrolling banner animation",
    schema: z.object({
      words: listOf(z.string()),
      size: oneOf(["small", "normal", "large", "huge"], "large"),
      look: oneOf(["solid", "outline"], "solid"),
      mark: oneOf(["tile", "dot", "none"], "tile"),
      speed: oneOf(["slow", "normal", "fast"], "normal"),
      reverse: bool(false),
    }),
    fields: [
      { kind: "tags", name: "words", label: "Words", placeholder: "Type a few words, press Enter" },
      {
        kind: "choice",
        name: "size",
        label: "Size",
        options: options(["small", "Small"], ["normal", "Normal"], ["large", "Large"], ["huge", "Huge"]),
      },
      { kind: "choice", name: "look", label: "Letters", options: options(["solid", "Solid"], ["outline", "Outlined"]) },
      { kind: "choice", name: "mark", label: "Between the words", options: options(["tile", "Artwork"], ["dot", "Dot"], ["none", "Nothing"]) },
      { kind: "choice", name: "speed", label: "Speed", options: options(["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]) },
      { kind: "toggle", name: "reverse", label: "Move the other way" },
    ],
    create: () => ({ words: ["Say what you do", "Say it again", "Then once more"] }),
    style: { top: "small", bottom: "small", width: "full" },
  }),

  downloads: define({
    label: "Downloads",
    description: "Files for people to take with them, like a CV, a price list or a press kit.",
    group: "Building blocks",
    search: "files pdf documents cv resume",
    schema: z.object({
      heading: str(),
      intro: str(),
      items: listOf(z.object({ id: id(), label: str(), note: str(), file: str() })),
    }),
    fields: [
      heading,
      intro,
      {
        kind: "list",
        name: "items",
        label: "Files",
        item: "file",
        title: (i) => text(i.label, "Untitled file"),
        fields: [
          { kind: "text", name: "label", label: "Name" },
          { kind: "file", name: "file", label: "File" },
          { kind: "text", name: "note", label: "Description", placeholder: "Optional" },
        ],
        create: () => ({ id: newId(), label: "New file", note: "", file: "" }),
      },
    ],
    create: () => ({ heading: "Downloads", items: [{ id: newId(), label: "Name of the file", note: "A few words about what’s inside.", file: "" }] }),
  }),
};
