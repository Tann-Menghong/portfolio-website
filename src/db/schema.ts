import { index, integer, primaryKey, sqliteTable, text, blob, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { EntryField, Values } from "@/lib/content/collections";
import type { ImageValue, LinkValue, RawSection, SeoValue } from "@/lib/content/values";
import type { Answer } from "@/lib/forms";

const id = () => text("id").primaryKey();
/** Which password opens it (see server/locks). Empty means nobody needs one. */
const lock = () => text("lock").notNull().default("");
const createdAt = () => integer("created_at", { mode: "timestamp_ms" }).notNull();
const updatedAt = () => integer("updated_at", { mode: "timestamp_ms" }).notNull();

// ── People ──────────────────────────────────────────────────────────────────

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = sqliteTable(
  "sessions",
  {
    /** SHA-256 of the cookie token, so a leaked database can't be used to sign in. */
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userAgent: text("user_agent").notNull().default(""),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/** Counters for login attempts and contact form submissions. */
export const attempts = sqliteTable("attempts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: integer("reset_at", { mode: "timestamp_ms" }).notNull(),
});

// ── Content ─────────────────────────────────────────────────────────────────

/** Site-wide configuration: identity, theme, header, footer, labels, seo, code. */
export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value", { mode: "json" }).$type<unknown>().notNull(),
  updatedAt: updatedAt(),
});

export const pages = sqliteTable("pages", {
  id: id(),
  /** Empty string is the home page. */
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  status: text("status", { enum: ["draft", "published"] }).notNull().default("draft"),
  sections: text("sections", { mode: "json" }).$type<RawSection[]>().notNull(),
  seo: text("seo", { mode: "json" }).$type<SeoValue>().notNull(),
  lock: lock(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const projects = sqliteTable(
  "projects",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    body: text("body").notNull().default(""),
    cover: text("cover", { mode: "json" }).$type<ImageValue>(),
    gallery: text("gallery", { mode: "json" }).$type<NonNullable<ImageValue>[]>().notNull(),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull(),
    tools: text("tools", { mode: "json" }).$type<string[]>().notNull(),
    client: text("client").notNull().default(""),
    role: text("role").notNull().default(""),
    year: text("year").notNull().default(""),
    links: text("links", { mode: "json" }).$type<LinkValue[]>().notNull(),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    status: text("status", { enum: ["draft", "published"] }).notNull().default("draft"),
    position: integer("position").notNull().default(0),
    /** True for the starter content, until it is edited. */
    sample: integer("sample", { mode: "boolean" }).notNull().default(false),
    seo: text("seo", { mode: "json" }).$type<SeoValue>().notNull(),
    lock: lock(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("projects_position_idx").on(t.status, t.position)],
);

export const posts = sqliteTable(
  "posts",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    body: text("body").notNull().default(""),
    cover: text("cover", { mode: "json" }).$type<ImageValue>(),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull(),
    status: text("status", { enum: ["draft", "published"] }).notNull().default("draft"),
    /** A date in the future keeps a published post hidden until then. */
    publishedAt: integer("published_at", { mode: "timestamp_ms" }).notNull(),
    sample: integer("sample", { mode: "boolean" }).notNull().default(false),
    seo: text("seo", { mode: "json" }).$type<SeoValue>().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("posts_published_idx").on(t.status, t.publishedAt)],
);

/** Content types of the owner's own, such as talks or books. */
export const collections = sqliteTable("collections", {
  id: id(),
  /** The first part of its entries' addresses. */
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  /** What one entry is called, as in "New talk". */
  singular: text("singular").notNull(),
  fields: text("fields", { mode: "json" }).$type<EntryField[]>().notNull(),
  /** Whether every entry has a page of its own. */
  pages: integer("pages", { mode: "boolean" }).notNull().default(true),
  position: integer("position").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const entries = sqliteTable(
  "entries",
  {
    id: id(),
    collectionId: text("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    /** What was filled in, by the id of the field. */
    values: text("values", { mode: "json" }).$type<Values>().notNull(),
    status: text("status", { enum: ["draft", "published"] }).notNull().default("draft"),
    position: integer("position").notNull().default(0),
    seo: text("seo", { mode: "json" }).$type<SeoValue>().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("entries_address_idx").on(t.collectionId, t.slug), index("entries_position_idx").on(t.collectionId, t.status, t.position)],
);

/** Earlier versions of pages and of the site design, for the editor's history. */
export const revisions = sqliteTable(
  "revisions",
  {
    id: id(),
    entity: text("entity").notNull(),
    entityId: text("entity_id").notNull(),
    data: text("data", { mode: "json" }).$type<unknown>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("revisions_entity_idx").on(t.entity, t.entityId, t.createdAt)],
);

// ── Files ───────────────────────────────────────────────────────────────────

export const media = sqliteTable("media", {
  id: id(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["image", "file"] }).notNull(),
  mime: text("mime").notNull(),
  /** Address of the largest version, e.g. /media/ab12cd34/1600.webp */
  src: text("src").notNull(),
  size: integer("size").notNull(),
  width: integer("width"),
  height: integer("height"),
  alt: text("alt").notNull().default(""),
  createdAt: createdAt(),
});

/** File bytes live in the database, so one file (or one Turso database) is the whole site. */
export const mediaFiles = sqliteTable(
  "media_files",
  {
    mediaId: text("media_id")
      .notNull()
      .references(() => media.id, { onDelete: "cascade" }),
    file: text("file").notNull(),
    mime: text("mime").notNull(),
    data: blob("data", { mode: "buffer" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.mediaId, t.file] })],
);

// ── Visitors ────────────────────────────────────────────────────────────────

export const messages = sqliteTable(
  "messages",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    subject: text("subject").notNull().default(""),
    body: text("body").notNull(),
    /** The form section it was sent from, and what that was called then. Both empty for the contact section. */
    formId: text("form_id").notNull().default(""),
    form: text("form").notNull().default(""),
    /** What was filled in, question by question. The body has the same as plain text. */
    answers: text("answers", { mode: "json" }).$type<Answer[]>(),
    status: text("status", { enum: ["new", "read", "archived"] }).notNull().default("new"),
    createdAt: createdAt(),
  },
  (t) => [index("messages_status_idx").on(t.status, t.createdAt)],
);

/** One row per path per day. No cookies, no IP addresses, nothing personal. */
export const views = sqliteTable(
  "views",
  {
    day: text("day").notNull(),
    path: text("path").notNull(),
    count: integer("count").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.path] })],
);

export const referrers = sqliteTable(
  "referrers",
  {
    day: text("day").notNull(),
    host: text("host").notNull(),
    count: integer("count").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.host] })],
);

export type User = typeof users.$inferSelect;
export type Page = typeof pages.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type Entry = typeof entries.$inferSelect;
export type Media = typeof media.$inferSelect;
export type Message = typeof messages.$inferSelect;
