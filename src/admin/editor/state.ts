import type { Design } from "@/lib/content/site";
import type { PageDraft } from "@/server/actions/pages";

/** The page being edited, together with the design every page shares. */
export type Doc = { page: PageDraft; design: Design };

export type EditorState = {
  past: Doc[];
  doc: Doc;
  future: Doc[];
  /** What the server has. Comparing by reference tells whether anything is unsaved. */
  saved: Doc;
  /** Quick edits to the same thing are undone together. */
  last: { tag: string; at: number };
};

export type EditorAction =
  | { type: "change"; change: (doc: Doc) => Doc; tag?: string; at: number }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "saved"; sent: Doc; slug: string };

const STEPS = 200;
const PAUSE = 900;

export const startState = (doc: Doc): EditorState => ({ past: [], doc, future: [], saved: doc, last: { tag: "", at: 0 } });

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "change": {
      const doc = action.change(state.doc);
      if (doc === state.doc) return state;
      const { tag = "", at } = action;
      const together = tag !== "" && tag === state.last.tag && at - state.last.at < PAUSE;
      return {
        ...state,
        past: together ? state.past : [...state.past, state.doc].slice(-STEPS),
        doc,
        future: [],
        last: { tag, at },
      };
    }
    case "undo": {
      const doc = state.past.at(-1);
      if (!doc) return state;
      return { ...state, past: state.past.slice(0, -1), doc, future: [state.doc, ...state.future], last: { tag: "", at: 0 } };
    }
    case "redo": {
      const [doc, ...future] = state.future;
      if (!doc) return state;
      return { ...state, past: [...state.past, state.doc], doc, future, last: { tag: "", at: 0 } };
    }
    case "saved": {
      // The server may have tidied the address. Carry that over without losing anything typed since.
      const { sent, slug } = action;
      const page = sent.page.slug === slug ? sent.page : { ...sent.page, slug };
      const current = state.doc.page;
      const tidied = current === sent.page ? page : current.slug === sent.page.slug && current.slug !== slug ? { ...current, slug } : current;
      return {
        ...state,
        doc: tidied === current ? state.doc : { ...state.doc, page: tidied },
        saved: { page, design: sent.design },
        last: { tag: "", at: 0 },
      };
    }
  }
}
