import { z } from "zod";
import { options } from "../fields";
import { bool, imageValue, linkValue, oneOf, str } from "../values";
import { define, heading } from "./define";

export const OPENING = {
  hero: define({
    label: "Hero",
    description: "The first thing people see: a headline beside your name set as a poster, a photo, or on its own.",
    group: "Opening",
    search: "header intro introduction banner cover welcome top",
    schema: z.object({
      layout: oneOf(["poster", "banner", "portrait", "statement"], "poster"),
      heading: str(),
      text: str(),
      primary: linkValue,
      secondary: linkValue,
      art: oneOf(["name", "pattern", "image"], "name"),
      artText: str(),
      image: imageValue,
      showStatus: bool(true),
      showSocials: bool(false),
    }),
    fields: [
      {
        kind: "choice",
        name: "layout",
        label: "Layout",
        options: options(["poster", "Beside art"], ["banner", "Banner"], ["portrait", "Photo"], ["statement", "Text only"]),
      },
      { ...heading, label: "Headline" },
      { kind: "textarea", name: "text", label: "Supporting text", rows: 3 },
      { kind: "link", name: "primary", label: "Main button" },
      { kind: "link", name: "secondary", label: "Second link" },
      {
        kind: "select",
        name: "art",
        label: "Artwork",
        options: options(["name", "Your name as a poster"], ["pattern", "Pattern"], ["image", "Your own image"]),
        when: (p) => p.layout === "poster" || p.layout === "banner",
      },
      {
        kind: "text",
        name: "artText",
        label: "Words on the poster",
        placeholder: "Leave empty to use your name",
        when: (p) => (p.layout === "poster" || p.layout === "banner") && p.art === "name",
      },
      {
        kind: "image",
        name: "image",
        label: "Image",
        help: "A portrait works best at 4:5. Leave empty on the photo layout to use your profile photo.",
        when: (p) => p.layout === "portrait" || ((p.layout === "poster" || p.layout === "banner") && p.art === "image"),
      },
      { kind: "toggle", name: "showStatus", label: "Show availability", help: "Set the wording in Settings → Profile." },
      { kind: "toggle", name: "showSocials", label: "Show social links" },
    ],
    create: () => ({
      heading: "Say what you do in one plain sentence.",
      text: "Then add a line about who you do it for, or what you care about.",
      primary: { label: "See my work", href: "/projects", newTab: false },
    }),
    style: { top: "none", bottom: "none", width: "full" },
  }),
};
