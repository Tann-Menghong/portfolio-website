import type { z } from "zod";
import { entryFields, type EntryField, type entryField } from "./collections";
import type { SectionProps } from "./sections";

/** Collections to start from, each with the fields most people want and a page that suits them. */

type Fields = (Partial<z.input<typeof entryField>> & Pick<EntryField, "id" | "kind" | "label">)[];

export type Starter = {
  id: string;
  name: string;
  singular: string;
  description: string;
  pages: boolean;
  fields: EntryField[];
  /** How the page made along with it shows the entries. */
  section: Partial<SectionProps<"collection">>;
};

const starter = ({ fields, ...rest }: Omit<Starter, "fields"> & { fields: Fields }): Starter => ({ ...rest, fields: entryFields.parse(fields) });

export const STARTERS: Starter[] = [
  starter({
    id: "blank",
    name: "",
    singular: "entry",
    description: "A name and a text for each one. Add the fields you need.",
    pages: true,
    fields: [
      { id: "summary", kind: "long", label: "Summary", help: "One or two sentences, shown in lists." },
      { id: "picture", kind: "picture", label: "Picture" },
      { id: "text", kind: "rich", label: "Text" },
    ],
    section: {},
  }),
  starter({
    id: "talks",
    name: "Talks",
    singular: "talk",
    description: "The event, the date, slides and a recording.",
    pages: true,
    fields: [
      { id: "event", kind: "text", label: "Event" },
      { id: "date", kind: "date", label: "Date" },
      { id: "place", kind: "text", label: "Place" },
      { id: "summary", kind: "long", label: "What it’s about" },
      { id: "slides", kind: "link", label: "Slides" },
      { id: "video", kind: "link", label: "Recording" },
      { id: "notes", kind: "rich", label: "Notes" },
    ],
    section: { layout: "rows", order: "date:down" },
  }),
  starter({
    id: "publications",
    name: "Publications",
    singular: "publication",
    description: "Authors, journal, date and a link to the paper.",
    pages: false,
    fields: [
      { id: "authors", kind: "text", label: "Authors" },
      { id: "source", kind: "text", label: "Published in" },
      { id: "date", kind: "date", label: "Date" },
      { id: "type", kind: "choice", label: "Type", options: "Journal article\nConference paper\nBook chapter\nThesis\nPreprint", listed: false },
      { id: "link", kind: "link", label: "Read it" },
      { id: "pdf", kind: "file", label: "PDF" },
    ],
    section: { layout: "rows", order: "date:down", group: "date", search: true },
  }),
  starter({
    id: "books",
    name: "Books",
    singular: "book",
    description: "The cover, the author, stars and what you thought of it.",
    pages: true,
    fields: [
      { id: "cover", kind: "picture", label: "Cover" },
      { id: "author", kind: "text", label: "Author" },
      { id: "rating", kind: "rating", label: "Rating" },
      { id: "finished", kind: "date", label: "Finished", listed: false },
      { id: "topics", kind: "tags", label: "Topics", listed: false },
      { id: "summary", kind: "long", label: "In a sentence", listed: false },
      { id: "notes", kind: "rich", label: "My notes" },
    ],
    section: { layout: "cards", columns: 4, ratio: "2/3", order: "finished:down", filter: "topics" },
  }),
  starter({
    id: "photos",
    name: "Photos",
    singular: "photo",
    description: "Pictures with a place and a date, opening full size.",
    pages: false,
    fields: [
      { id: "picture", kind: "picture", label: "Picture" },
      { id: "place", kind: "text", label: "Place" },
      { id: "date", kind: "date", label: "Taken on", listed: false },
      { id: "tags", kind: "tags", label: "Tags", listed: false },
    ],
    section: { layout: "pictures", columns: 3, filter: "tags" },
  }),
  starter({
    id: "events",
    name: "Events",
    singular: "event",
    description: "What’s coming up, where, and a link for tickets.",
    pages: true,
    fields: [
      { id: "date", kind: "date", label: "Date" },
      { id: "time", kind: "text", label: "Time" },
      { id: "place", kind: "text", label: "Place" },
      { id: "summary", kind: "long", label: "Summary" },
      { id: "price", kind: "number", label: "Price", before: "$" },
      { id: "tickets", kind: "link", label: "Get tickets", button: true },
      { id: "picture", kind: "picture", label: "Picture", listed: false },
      { id: "details", kind: "rich", label: "Details" },
    ],
    section: { layout: "rows", order: "date:up", only: "date>" },
  }),
  starter({
    id: "products",
    name: "Products",
    singular: "product",
    description: "Pictures, a price and a link to where it’s sold.",
    pages: true,
    fields: [
      { id: "pictures", kind: "pictures", label: "Pictures" },
      { id: "price", kind: "number", label: "Price", before: "$" },
      { id: "summary", kind: "long", label: "Summary" },
      { id: "category", kind: "tags", label: "Category", listed: false },
      { id: "buy", kind: "link", label: "Buy it", button: true, listed: false },
      { id: "description", kind: "rich", label: "Description" },
    ],
    section: { layout: "cards", columns: 3, ratio: "1/1", filter: "category" },
  }),
  starter({
    id: "recipes",
    name: "Recipes",
    singular: "recipe",
    description: "Time, servings, ingredients and what to do.",
    pages: true,
    fields: [
      { id: "picture", kind: "picture", label: "Picture" },
      { id: "summary", kind: "long", label: "Summary", listed: false },
      { id: "time", kind: "number", label: "Time", after: "min" },
      { id: "serves", kind: "number", label: "Serves", listed: false },
      { id: "vegetarian", kind: "toggle", label: "Vegetarian" },
      { id: "course", kind: "choice", label: "Course", options: "Breakfast\nStarter\nMain\nDessert\nSnack", listed: false },
      { id: "ingredients", kind: "rich", label: "Ingredients" },
      { id: "method", kind: "rich", label: "Method" },
    ],
    section: { layout: "cards", columns: 3, ratio: "4/3", filter: "course" },
  }),
  starter({
    id: "certificates",
    name: "Certificates",
    singular: "certificate",
    description: "Who issued it, when, and a link to check it.",
    pages: false,
    fields: [
      { id: "issuer", kind: "text", label: "Issued by" },
      { id: "date", kind: "date", label: "Date" },
      { id: "link", kind: "link", label: "Check it" },
      { id: "file", kind: "file", label: "PDF" },
    ],
    section: { layout: "table", order: "date:down" },
  }),
];
