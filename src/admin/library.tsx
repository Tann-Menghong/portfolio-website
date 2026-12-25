"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ImageValue } from "@/lib/content/values";

/** What exists on the site, for forms that link to it or pick from it. */
export type Library = {
  links: { group: "Pages" | "Projects" | "Posts"; label: string; href: string }[];
  projects: { id: string; title: string; cover: ImageValue; status: "draft" | "published" }[];
  projectTags: string[];
  postTags: string[];
  tools: string[];
};

const LibraryContext = createContext<Library>({ links: [], projects: [], projectTags: [], postTags: [], tools: [] });

export const useLibrary = () => useContext(LibraryContext);

export function LibraryProvider({ value, children }: { value: Library; children: ReactNode }) {
  return <LibraryContext value={value}>{children}</LibraryContext>;
}
