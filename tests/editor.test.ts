import { describe, expect, it } from "vitest";
import { editorReducer, startState, type Doc, type EditorState } from "@/admin/editor/state";
import { parseSite } from "@/lib/content/site";
import { EMPTY_SEO } from "@/lib/content/values";

const doc: Doc = {
  page: { title: "Home", slug: "", status: "published", sections: [], seo: EMPTY_SEO, lock: "" },
  design: parseSite({}),
};
const rename = (state: EditorState, title: string, at: number, tag = "title") =>
  editorReducer(state, { type: "change", tag, at, change: (d) => ({ ...d, page: { ...d.page, title } }) });

describe("editor history", () => {
  it("undoes and redoes", () => {
    let state = rename(rename(startState(doc), "One", 1000), "Two", 9000);
    state = editorReducer(state, { type: "undo" });
    expect(state.doc.page.title).toBe("One");
    state = editorReducer(state, { type: "undo" });
    expect(state.doc).toBe(doc);
    expect(editorReducer(state, { type: "undo" })).toBe(state);
    state = editorReducer(editorReducer(state, { type: "redo" }), { type: "redo" });
    expect(state.doc.page.title).toBe("Two");
    expect(editorReducer(state, { type: "redo" })).toBe(state);
  });

  it("undoes quick typing in one field as one step", () => {
    let state = startState(doc);
    for (const [i, title] of ["H", "He", "Hel", "Hell", "Hello"].entries()) state = rename(state, title, 1000 + i * 100);
    state = rename(state, "Hello there", 5000);
    expect(state.past).toHaveLength(2);
    state = editorReducer(state, { type: "undo" });
    expect(state.doc.page.title).toBe("Hello");
  });

  it("forgets what could be redone once something new is typed", () => {
    let state = editorReducer(rename(startState(doc), "One", 1000), { type: "undo" });
    state = rename(state, "Another way", 9000);
    expect(state.future).toEqual([]);
  });

  it("ignores changes that change nothing", () => {
    const state = startState(doc);
    expect(editorReducer(state, { type: "change", at: 1, change: (d) => d })).toBe(state);
  });
});

describe("saving", () => {
  it("counts as saved until the next change", () => {
    const state = rename(startState(doc), "One", 1000);
    const saved = editorReducer(state, { type: "saved", sent: state.doc, slug: "" });
    expect(saved.doc.page).toBe(saved.saved.page);
    expect(rename(saved, "Two", 1100).past).toHaveLength(2);
  });

  it("takes over the tidied address without losing what was typed meanwhile", () => {
    const sent = { ...doc, page: { ...doc.page, slug: "Hire Me" } };
    const typing = rename(startState(sent), "Typed while saving", 1000);
    const saved = editorReducer(typing, { type: "saved", sent, slug: "hire-me" });
    expect(saved.doc.page).toMatchObject({ slug: "hire-me", title: "Typed while saving" });
    expect(saved.saved.page).toMatchObject({ slug: "hire-me", title: "Home" });
    expect(saved.doc.page).not.toBe(saved.saved.page);
  });
});
