"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { EntryField } from "@/lib/content/collections";
import type { ImageValue } from "@/lib/content/values";

/** What exists on the site, for forms that link to it or pick from it. */
export type Library = {
  links: { /** Pages, Projects, Posts or the name of a collection. */ group: string; label: string; href: string }[];
  projects: { id: string; title: string; cover: ImageValue; status: "draft" | "published" }[];
  projectTags: string[];
  postTags: string[];
  tools: string[];
  collections: { id: string; name: string; fields: EntryField[]; /** Tags in use, by the id of their field. */ tags: Record<string, string[]> }[];
  /** Passwords that pages and projects can ask for. */
  locks: LockName[];
};

export type LockName = { id: string; name: string };

const LibraryContext = createContext<Library>({ links: [], projects: [], projectTags: [], postTags: [], tools: [], collections: [], locks: [] });

export const useLibrary = () => useContext(LibraryContext);

export function LibraryProvider({ value, children }: { value: Library; children: ReactNode }) {
  return <LibraryContext value={value}>{children}</LibraryContext>;
}
