import { z } from "zod";
import { newId } from "@/lib/id";
import { options } from "../fields";
import { bool, id, imageValue, linkValue, listOf, oneOf, str } from "../values";
import { define, heading, text } from "./define";

export const CONTACT = {
  cta: define({
    label: "Call to action",
    description: "One clear next step, on a band of color.",
    group: "Get in touch",
    search: "button banner cta",
    schema: z.object({
      heading: str(),
      text: str(),
      primary: linkValue,
      secondary: linkValue,
      showArt: bool(true),
    }),
    fields: [
      heading,
      { kind: "textarea", name: "text", label: "Text", rows: 3 },
      { kind: "link", name: "primary", label: "Main button" },
      { kind: "link", name: "secondary", label: "Second link" },
      { kind: "toggle", name: "showArt", label: "Show a pattern beside it" },
    ],
    create: () => ({
      heading: "Have something in mind?",
      text: "Tell me about it. I reply to every message.",
      primary: { label: "Get in touch", href: "/#contact", newTab: false },
    }),
    style: { tone: "accent" },
  }),

  contact: define({
    label: "Contact",
    description: "A form that lands in your inbox here, next to your contact details.",
    group: "Get in touch",
    search: "email phone address message",
    schema: z.object({
      heading: str(),
      text: str(),
      showForm: bool(true),
      showSubject: bool(false),
      showDetails: bool(true),
      showSocials: bool(true),
    }),
    fields: [
      heading,
      { kind: "textarea", name: "text", label: "Text", rows: 3 },
      { kind: "toggle", name: "showForm", label: "Show the form", help: "Messages arrive in Messages." },
      { kind: "toggle", name: "showSubject", label: "Ask for a subject", when: (p) => p.showForm === true },
      { kind: "toggle", name: "showDetails", label: "Show email, phone and location" },
      { kind: "toggle", name: "showSocials", label: "Show social links" },
    ],
    create: () => ({ heading: "Get in touch", text: "Tell me a little about what you need and when you need it." }),
    style: { anchor: "contact" },
  }),

  links: define({
    label: "Links",
    description: "Large links under each other, made for the one address in a social profile.",
    group: "Get in touch",
    search: "link in bio linktree social buttons",
    schema: z.object({
      showProfile: bool(true),
      heading: str(),
      text: str(),
      layout: oneOf(["list", "tiles"], "list"),
      items: listOf(z.object({ id: id(), label: str(), note: str(), href: str(), icon: str(), image: imageValue })),
      showSocials: bool(true),
    }),
    fields: [
      { kind: "toggle", name: "showProfile", label: "Show your photo, name and role", help: "Change them in Settings, under Profile." },
      heading,
      { kind: "textarea", name: "text", label: "Text", rows: 2 },
      { kind: "choice", name: "layout", label: "Layout", options: options(["list", "List"], ["tiles", "Tiles"]) },
      {
        kind: "list",
        name: "items",
        label: "Links",
        item: "link",
        title: (i) => text(i.label, "Untitled link"),
        fields: [
          { kind: "text", name: "label", label: "Text" },
          { kind: "href", name: "href", label: "Goes to" },
          { kind: "text", name: "note", label: "Smaller text", placeholder: "Optional" },
          { kind: "icon", name: "icon", label: "Icon" },
          { kind: "image", name: "image", label: "Picture" },
        ],
        create: () => ({ id: newId(), label: "New link", note: "", href: "/", icon: "", image: null }),
      },
      { kind: "toggle", name: "showSocials", label: "Show social links" },
    ],
    create: () => ({
      items: [
        { id: newId(), label: "See my work", href: "/projects", icon: "layers" },
        { id: newId(), label: "Read the blog", href: "/blog", icon: "book" },
        { id: newId(), label: "Write to me", href: "/#contact", icon: "mail" },
      ],
    }),
    style: { width: "narrow", align: "center" },
  }),
};
