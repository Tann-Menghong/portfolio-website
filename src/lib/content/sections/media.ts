import { z } from "zod";
import { newId } from "@/lib/id";
import { options } from "../fields";
import { bool, id, imageValue, listOf, num, oneOf, str } from "../values";
import { define, heading, intro, text } from "./define";

export const MEDIA = {
  gallery: define({
    label: "Gallery",
    description: "Photos, illustrations or screenshots that open full size.",
    group: "Media",
    search: "photos images pictures grid masonry slideshow carousel lightbox",
    schema: z.object({
      heading: str(),
      intro: str(),
      layout: oneOf(["grid", "masonry", "strip"], "masonry"),
      columns: num(2, 5, 3),
      images: listOf(z.object({ id: id(), image: imageValue, caption: str() })),
    }),
    fields: [
      heading,
      intro,
      {
        kind: "choice",
        name: "layout",
        label: "Layout",
        options: options(["masonry", "Masonry"], ["grid", "Even grid"], ["strip", "Sideways strip"]),
      },
      { kind: "slider", name: "columns", label: "Columns", min: 2, max: 5, step: 1, when: (p) => p.layout !== "strip" },
      {
        kind: "list",
        name: "images",
        label: "Images",
        item: "image",
        title: (i) => text(i.caption, text((i.image as { alt?: string } | null)?.alt, "Image")),
        fields: [
          { kind: "image", name: "image", label: "Image" },
          { kind: "text", name: "caption", label: "Caption" },
        ],
        create: () => ({ id: newId(), image: null, caption: "" }),
      },
    ],
    create: () => ({
      heading: "Gallery",
      images: [1, 2, 3, 4, 5, 6].map(() => ({ id: newId(), image: null, caption: "" })),
    }),
  }),

  video: define({
    label: "Video",
    description: "From YouTube or Vimeo, or your own file.",
    group: "Media",
    search: "youtube vimeo film movie clip",
    schema: z.object({
      heading: str(),
      url: str(),
      caption: str(),
      ratio: oneOf(["16/9", "4/3", "1/1", "9/16"], "16/9"),
    }),
    fields: [
      heading,
      { kind: "text", name: "url", label: "Address", placeholder: "https://www.youtube.com/watch?v=…" },
      {
        kind: "select",
        name: "ratio",
        label: "Shape",
        options: options(["16/9", "Widescreen 16:9"], ["4/3", "Classic 4:3"], ["1/1", "Square"], ["9/16", "Vertical 9:16"]),
      },
      { kind: "text", name: "caption", label: "Caption" },
    ],
    create: () => ({}),
  }),

  picture: define({
    label: "Picture",
    description: "One picture with room to breathe, or edge to edge.",
    group: "Media",
    search: "image photo full width banner",
    schema: z.object({
      image: imageValue,
      caption: str(),
      ratio: oneOf(["auto", "21/9", "16/9", "4/3", "1/1"], "auto"),
      bleed: bool(false),
      href: str(),
    }),
    fields: [
      { kind: "image", name: "image", label: "Picture" },
      { kind: "text", name: "caption", label: "Caption" },
      {
        kind: "select",
        name: "ratio",
        label: "Shape",
        options: options(["auto", "As it is"], ["21/9", "Panorama 21:9"], ["16/9", "Widescreen 16:9"], ["4/3", "Classic 4:3"], ["1/1", "Square"]),
      },
      { kind: "toggle", name: "bleed", label: "Edge to edge" },
      { kind: "href", name: "href", label: "Leads to", help: "Leave empty to open the picture full size." },
    ],
    create: () => ({}),
  }),

  compare: define({
    label: "Before and after",
    description: "Two pictures of the same thing, with a handle to slide between them.",
    group: "Media",
    search: "slider before after retouching",
    schema: z.object({
      heading: str(),
      intro: str(),
      before: imageValue,
      after: imageValue,
      beforeLabel: str("Before"),
      afterLabel: str("After"),
      start: num(0, 100, 50),
      caption: str(),
    }),
    fields: [
      heading,
      intro,
      { kind: "image", name: "before", label: "Before" },
      { kind: "image", name: "after", label: "After", help: "The same size and framing as the first one works best." },
      { kind: "text", name: "beforeLabel", label: "Words on the first picture" },
      { kind: "text", name: "afterLabel", label: "Words on the second picture" },
      { kind: "slider", name: "start", label: "Where the handle starts", min: 0, max: 100, step: 5, unit: "%" },
      { kind: "text", name: "caption", label: "Caption" },
    ],
    create: () => ({ heading: "Before and after" }),
  }),

  embed: define({
    label: "Embed or map",
    description: "A map, a playlist, a Figma file, a booking calendar and more.",
    group: "Media",
    search: "iframe google maps location spotify soundcloud music calendar calendly booking figma codepen podcast",
    schema: z.object({
      heading: str(),
      intro: str(),
      source: oneOf(["address", "map"], "address"),
      url: str(),
      place: str(),
      height: num(80, 1000, 420),
      ask: bool(false),
      caption: str(),
    }),
    fields: [
      heading,
      intro,
      { kind: "choice", name: "source", label: "What to show", options: options(["address", "A web address"], ["map", "A map"]) },
      {
        kind: "text",
        name: "url",
        label: "Address",
        placeholder: "https://open.spotify.com/playlist/…",
        help: "Works with Spotify, SoundCloud, Figma, CodePen, Loom, Calendly, Google Docs and every page that allows embedding.",
        when: (p) => p.source === "address",
      },
      { kind: "text", name: "place", label: "Place", placeholder: "Nyhavn 1, Copenhagen", when: (p) => p.source === "map" },
      { kind: "slider", name: "height", label: "Height", min: 80, max: 1000, step: 10, unit: "px" },
      {
        kind: "toggle",
        name: "ask",
        label: "Wait for a click before loading",
        help: "The other site learns nothing about your visitors until they ask to see it.",
      },
      { kind: "text", name: "caption", label: "Caption" },
    ],
    create: () => ({}),
  }),
};
