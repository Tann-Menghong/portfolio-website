import { z } from "zod";
import { newId } from "@/lib/id";
import { options } from "../fields";
import { bool, id, imageValue, listOf, oneOf, str } from "../values";
import { define, heading, intro, text } from "./define";

export const PROOF = {
  stats: define({
    label: "Numbers",
    description: "A few figures worth remembering, set large.",
    group: "Proof",
    search: "figures statistics counters results",
    schema: z.object({
      heading: str(),
      items: listOf(z.object({ id: id(), value: str(), label: str() })),
    }),
    fields: [
      heading,
      {
        kind: "list",
        name: "items",
        label: "Numbers",
        item: "number",
        title: (i) => [text(i.value, "0"), text(i.label, "")].filter(Boolean).join(" "),
        fields: [
          { kind: "text", name: "value", label: "Number" },
          { kind: "text", name: "label", label: "What it counts" },
        ],
        create: () => ({ id: newId(), value: "0", label: "What this counts" }),
        max: 6,
      },
    ],
    create: () => ({
      items: [
        { id: newId(), value: "0", label: "projects finished" },
        { id: newId(), value: "0", label: "years of practice" },
        { id: newId(), value: "0", label: "teams worked with" },
      ],
    }),
  }),

  testimonials: define({
    label: "Testimonials",
    description: "Kind words from people you’ve worked with.",
    group: "Proof",
    search: "quotes reviews feedback recommendations",
    schema: z.object({
      heading: str(),
      layout: oneOf(["grid", "single"], "grid"),
      items: listOf(z.object({ id: id(), quote: str(), name: str(), role: str(), photo: imageValue })),
    }),
    fields: [
      heading,
      { kind: "choice", name: "layout", label: "Layout", options: options(["grid", "Grid"], ["single", "One at a time"]) },
      {
        kind: "list",
        name: "items",
        label: "Quotes",
        item: "quote",
        title: (i) => text(i.name, "Unnamed"),
        fields: [
          { kind: "textarea", name: "quote", label: "Quote", rows: 4 },
          { kind: "text", name: "name", label: "Name" },
          { kind: "text", name: "role", label: "Job title and company" },
          { kind: "image", name: "photo", label: "Photo" },
        ],
        create: () => ({ id: newId(), quote: "What they said about working with you.", name: "Their name", role: "Job title, company", photo: null }),
      },
    ],
    create: () => ({
      heading: "Kind words",
      items: [
        { id: newId(), quote: "Paste a short quote from someone you’ve worked with. Two sentences is plenty.", name: "Their name", role: "Job title, company" },
        { id: newId(), quote: "Ask them what changed because of your work. Specific beats flattering.", name: "Their name", role: "Job title, company" },
      ],
    }),
  }),

  logos: define({
    label: "Logos",
    description: "Clients, employers or publications in a tidy strip.",
    group: "Proof",
    search: "clients brands partners companies",
    schema: z.object({
      heading: str(),
      layout: oneOf(["row", "ticker"], "row"),
      mute: bool(true),
      items: listOf(z.object({ id: id(), name: str(), href: str(), image: imageValue })),
    }),
    fields: [
      heading,
      { kind: "choice", name: "layout", label: "Layout", options: options(["row", "Row"], ["ticker", "Moving strip"]) },
      { kind: "toggle", name: "mute", label: "Show logos in one color" },
      {
        kind: "list",
        name: "items",
        label: "Logos",
        item: "logo",
        title: (i) => text(i.name, "Unnamed"),
        fields: [
          { kind: "text", name: "name", label: "Name", help: "Shown as text until you add an image." },
          { kind: "image", name: "image", label: "Logo", help: "SVG or transparent PNG works best." },
          { kind: "href", name: "href", label: "Link" },
        ],
        create: () => ({ id: newId(), name: "Company", href: "", image: null }),
      },
    ],
    create: () => ({
      heading: "People I’ve worked with",
      items: ["Company one", "Company two", "Company three", "Company four"].map((name) => ({ id: newId(), name })),
    }),
  }),

  awards: define({
    label: "Awards and press",
    description: "Prizes, articles, talks or publications, one line each.",
    group: "Proof",
    search: "press prizes exhibitions talks publications list",
    schema: z.object({
      heading: str(),
      intro: str(),
      items: listOf(z.object({ id: id(), year: str(), title: str(), by: str(), href: str() })),
    }),
    fields: [
      heading,
      intro,
      {
        kind: "list",
        name: "items",
        label: "Entries",
        item: "entry",
        title: (i) => text(i.title, "Untitled entry"),
        fields: [
          { kind: "text", name: "title", label: "What" },
          { kind: "text", name: "by", label: "From or where", placeholder: "The magazine, prize or event" },
          { kind: "text", name: "year", label: "Year" },
          { kind: "href", name: "href", label: "Link" },
        ],
        create: () => ({ id: newId(), year: String(new Date().getFullYear()), title: "New entry", by: "", href: "" }),
      },
    ],
    create: () => ({
      heading: "Awards and press",
      items: [
        { id: newId(), year: "Year", title: "Name of the prize or article", by: "Who gave or published it" },
        { id: newId(), year: "Year", title: "A talk you gave", by: "The event and city" },
      ],
    }),
  }),
};
