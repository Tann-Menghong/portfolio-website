import { z } from "zod";
import { newId } from "@/lib/id";
import { options } from "../fields";
import { id, imageValue, linkValue, listOf, num, oneOf, str } from "../values";
import { define, heading, intro, text } from "./define";

export const ABOUT = {
  about: define({
    label: "Text and image",
    description: "A few paragraphs beside a picture, with optional quick facts.",
    group: "About you",
    search: "bio biography story photo picture columns split",
    schema: z.object({
      heading: str(),
      body: str(),
      image: imageValue,
      side: oneOf(["left", "right"], "right"),
      facts: listOf(z.object({ id: id(), label: str(), value: str() })),
      link: linkValue,
    }),
    fields: [
      heading,
      { kind: "rich", name: "body", label: "Text" },
      { kind: "image", name: "image", label: "Image", help: "Leave empty to show a generated pattern." },
      { kind: "choice", name: "side", label: "Image side", options: options(["left", "Left"], ["right", "Right"]) },
      {
        kind: "list",
        name: "facts",
        label: "Quick facts",
        item: "fact",
        title: (i) => text(i.label, "Fact"),
        fields: [
          { kind: "text", name: "label", label: "Label", placeholder: "Based in" },
          { kind: "text", name: "value", label: "Value" },
        ],
        create: () => ({ id: newId(), label: "Label", value: "Value" }),
      },
      { kind: "link", name: "link", label: "Link" },
    ],
    create: () => ({
      heading: "About me",
      body: "<p>Write two or three short paragraphs. What you do, how you got here, and what you’re like to work with.</p>",
    }),
  }),

  skills: define({
    label: "Skills",
    description: "Tools and abilities in named groups.",
    group: "About you",
    search: "tools stack technologies tags chips",
    schema: z.object({
      heading: str(),
      intro: str(),
      layout: oneOf(["columns", "chips", "ticker"], "columns"),
      groups: listOf(z.object({ id: id(), title: str(), skills: listOf(z.string()) })),
    }),
    fields: [
      heading,
      intro,
      {
        kind: "choice",
        name: "layout",
        label: "Layout",
        options: options(["columns", "Columns"], ["chips", "Tags"], ["ticker", "Moving strip"]),
      },
      {
        kind: "list",
        name: "groups",
        label: "Groups",
        item: "group",
        title: (i) => text(i.title, "Untitled group"),
        fields: [
          { kind: "text", name: "title", label: "Group name" },
          { kind: "tags", name: "skills", label: "Skills", placeholder: "Type a skill, press Enter" },
        ],
        create: () => ({ id: newId(), title: "New group", skills: [] }),
      },
    ],
    create: () => ({
      heading: "Tools I use",
      groups: [
        { id: newId(), title: "Design", skills: ["Figma", "Prototyping", "Design systems"] },
        { id: newId(), title: "Code", skills: ["TypeScript", "React", "Node.js"] },
        { id: newId(), title: "Working with people", skills: ["Workshops", "Documentation"] },
      ],
    }),
  }),

  levels: define({
    label: "Skill levels",
    description: "Skills or languages with a bar showing how strong each one is.",
    group: "About you",
    search: "progress bars percent languages",
    schema: z.object({
      heading: str(),
      intro: str(),
      items: listOf(z.object({ id: id(), name: str(), note: str(), level: num(0, 100, 60) })),
    }),
    fields: [
      heading,
      intro,
      {
        kind: "list",
        name: "items",
        label: "Skills",
        item: "skill",
        title: (i) => text(i.name, "Untitled skill"),
        fields: [
          { kind: "text", name: "name", label: "Name" },
          { kind: "slider", name: "level", label: "Level", min: 0, max: 100, step: 5, unit: "%" },
          { kind: "text", name: "note", label: "Note", placeholder: "Fluent, everyday, learning…" },
        ],
        create: () => ({ id: newId(), name: "New skill", note: "", level: 60 }),
      },
    ],
    create: () => ({
      heading: "Languages",
      items: [
        { id: newId(), name: "First language", note: "Native", level: 100 },
        { id: newId(), name: "Second language", note: "Comfortable", level: 70 },
      ],
    }),
  }),

  timeline: define({
    label: "Timeline",
    description: "Jobs, education, talks or awards in date order.",
    group: "About you",
    search: "experience education history jobs cv resume career",
    schema: z.object({
      heading: str(),
      intro: str(),
      layout: oneOf(["rows", "line"], "rows"),
      items: listOf(
        z.object({ id: id(), period: str(), title: str(), place: str(), text: str(), link: linkValue }),
      ),
      link: linkValue,
    }),
    fields: [
      heading,
      intro,
      { kind: "choice", name: "layout", label: "Layout", options: options(["rows", "Rows"], ["line", "Line with markers"]) },
      {
        kind: "list",
        name: "items",
        label: "Entries",
        item: "entry",
        title: (i) => [text(i.title, "Untitled"), text(i.place, "")].filter(Boolean).join(", "),
        fields: [
          { kind: "text", name: "title", label: "Role or qualification" },
          { kind: "text", name: "place", label: "Company or school" },
          { kind: "text", name: "period", label: "Dates", placeholder: "2023 – now" },
          { kind: "textarea", name: "text", label: "What you did", rows: 3 },
          { kind: "link", name: "link", label: "Link" },
        ],
        create: () => ({ id: newId(), period: "Year – year", title: "Role", place: "Company", text: "" }),
      },
      { kind: "link", name: "link", label: "Link beside the heading", help: "A good place for your CV." },
    ],
    create: () => ({
      heading: "Experience",
      items: [
        { id: newId(), period: "Year – now", title: "Your current role", place: "Company", text: "One or two lines on what you’re responsible for." },
        { id: newId(), period: "Year – year", title: "An earlier role", place: "Company", text: "Mention something you finished or changed." },
      ],
    }),
  }),

  people: define({
    label: "People",
    description: "Faces and names: your team, collaborators or band.",
    group: "About you",
    search: "team staff members crew profiles",
    schema: z.object({
      heading: str(),
      intro: str(),
      columns: num(2, 5, 3),
      shape: oneOf(["portrait", "square", "round"], "portrait"),
      items: listOf(z.object({ id: id(), photo: imageValue, name: str(), role: str(), text: str(), href: str() })),
    }),
    fields: [
      heading,
      intro,
      { kind: "slider", name: "columns", label: "Columns", min: 2, max: 5, step: 1 },
      { kind: "choice", name: "shape", label: "Photos", options: options(["portrait", "Portrait"], ["square", "Square"], ["round", "Round"]) },
      {
        kind: "list",
        name: "items",
        label: "People",
        item: "person",
        title: (i) => text(i.name, "Unnamed"),
        fields: [
          { kind: "image", name: "photo", label: "Photo" },
          { kind: "text", name: "name", label: "Name" },
          { kind: "text", name: "role", label: "Role" },
          { kind: "textarea", name: "text", label: "A few words", rows: 3 },
          { kind: "href", name: "href", label: "Link", placeholder: "Their website or profile" },
        ],
        create: () => ({ id: newId(), photo: null, name: "New person", role: "", text: "", href: "" }),
      },
    ],
    create: () => ({
      heading: "Who I work with",
      items: ["First name", "Second name", "Third name"].map((name) => ({ id: newId(), photo: null, name, role: "What they do" })),
    }),
  }),
};
