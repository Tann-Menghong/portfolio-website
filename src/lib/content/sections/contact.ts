import { z } from "zod";
import { offersChoice, question, QUESTION_KINDS, type QuestionKind } from "@/lib/forms";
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
      {
        kind: "toggle",
        name: "showForm",
        label: "Show the form",
        help: "What people send arrives in Messages. To ask other questions, add a Form section instead.",
      },
      { kind: "toggle", name: "showSubject", label: "Ask for a subject", when: (p) => p.showForm === true },
      { kind: "toggle", name: "showDetails", label: "Show email, phone and location" },
      { kind: "toggle", name: "showSocials", label: "Show social links" },
    ],
    create: () => ({ heading: "Get in touch", text: "Tell me a little about what you need and when you need it." }),
    style: { anchor: "contact" },
  }),

  form: define({
    label: "Form",
    description: "Questions of your own, for a project brief, a booking or a sign-up.",
    group: "Get in touch",
    search: "builder questions survey quote request brief booking rsvp newsletter order checkbox answers",
    schema: z.object({
      heading: str(),
      text: str(),
      layout: oneOf(["beside", "below"], "beside"),
      questions: listOf(question),
      button: str("Send"),
      thanks: str(),
      name: str(),
    }),
    fields: [
      heading,
      { kind: "textarea", name: "text", label: "Text", rows: 3 },
      { kind: "choice", name: "layout", label: "Questions", options: options(["beside", "Beside the text"], ["below", "Below it"]) },
      {
        kind: "list",
        name: "questions",
        label: "Questions",
        item: "question",
        max: 60,
        title: (q) => text(q.label, QUESTION_KINDS[q.kind as QuestionKind] ?? "Question"),
        fields: [
          { kind: "text", name: "label", label: "Question", placeholder: "When do you need it?" },
          { kind: "select", name: "kind", label: "Kind of answer", options: options(...Object.entries(QUESTION_KINDS)) },
          { kind: "textarea", name: "options", label: "What to choose from", rows: 4, help: "One per line.", when: (q) => offersChoice(q.kind) },
          { kind: "link", name: "link", label: "Link to what they agree to", when: (q) => q.kind === "agree" },
          { kind: "text", name: "help", label: "Smaller text", placeholder: "Optional" },
          { kind: "toggle", name: "required", label: "Needs an answer", when: (q) => q.kind !== "title" },
          { kind: "toggle", name: "half", label: "Half as wide", help: "Two of these fit next to each other.", when: (q) => q.kind !== "title" && q.kind !== "long" },
        ],
        create: () => ({ id: newId(), kind: "text", label: "New question", help: "", options: "", link: { label: "", href: "", newTab: false }, required: false, half: false }),
      },
      { kind: "text", name: "button", label: "Button" },
      { kind: "textarea", name: "thanks", label: "After sending", rows: 2, placeholder: "Thanks, your message is on its way. I’ll reply by email." },
      { kind: "text", name: "name", label: "Name of this form", placeholder: "Project brief", help: "Shown in Messages, so you know where answers came from. Visitors don’t see it." },
    ],
    create: () => ({
      heading: "Start a project",
      text: "A few questions, so my first reply can be a useful one.",
      name: "Project brief",
      questions: [
        { id: newId(), kind: "name", label: "Your name", required: true, half: true },
        { id: newId(), kind: "email", label: "Your email", required: true, half: true },
        { id: newId(), kind: "checks", label: "What do you need?", options: "A new website\nA redesign\nSomething else" },
        { id: newId(), kind: "date", label: "When should it be ready?", half: true },
        { id: newId(), kind: "select", label: "What’s your budget?", options: "Under $1,000\n$1,000 to $5,000\nMore than $5,000\nI’m not sure yet", half: true },
        { id: newId(), kind: "long", label: "Tell me about it", required: true },
      ],
      button: "Send",
    }),
    style: { anchor: "form" },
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
