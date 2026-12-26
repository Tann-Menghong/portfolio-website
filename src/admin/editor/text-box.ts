import { shortcut } from "./protocol";

/*
 * Turns words on the page into a text box, right where they are. It shows the text as it
 * is stored, not what was drawn from it: paragraphs become plain lines, and "{year}" stays
 * "{year}". What React drew is put aside and comes back untouched when the box closes.
 */

export type TextBox = {
  element: HTMLElement;
  text: () => string;
  /** Takes over a change that was made elsewhere, such as an undo. */
  set: (text: string) => void;
  close: () => void;
};

type Options = {
  text: string;
  /** Whether it can have more than one line. */
  lines: boolean;
  /** What the text is called. Shown in its place when nothing is left of it. */
  label: string;
  /** Where the click was, to put the cursor there. Without it, all of the text is selected. */
  at?: { x: number; y: number };
  onInput: (text: string) => void;
  /** Called when the person is done, or wants to go to the text after or before this one. */
  onDone: (step?: 1 | -1) => void;
};

const ATTRIBUTES = ["contenteditable", "role", "aria-label", "aria-multiline", "data-typing", "data-empty"];

export function openTextBox(element: HTMLElement, { text: start, lines, label, at, onInput, onDone }: Options): TextBox {
  const drawn = [...element.childNodes];
  const box = boxIn(element);
  const link = element.closest("a");
  const listeners = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(type: K, handle: (event: HTMLElementEventMap[K]) => void) =>
    box.addEventListener(type, handle, { signal: listeners.signal });

  const read = () => {
    const text = textIn(box);
    // A break at the very end only holds the empty line open.
    const own = box.lastChild instanceof HTMLBRElement ? text.slice(0, -1) : text;
    return lines ? own : own.replace(/\s*\n\s*/g, " ");
  };

  function show(text: string, from: number, to = from) {
    box.replaceChildren(text);
    settle();
    select(from, to);
  }

  /** An empty last line has no height, and nowhere for the cursor to go, without a break after it. */
  function settle() {
    const text = read();
    const last = box.lastChild instanceof HTMLBRElement ? box.lastChild : null;
    if (text && !text.endsWith("\n")) last?.remove();
    else if (lines && !last) box.append(document.createElement("br"));
    box.toggleAttribute("data-empty", !text.trim());
  }

  function select(from: number, to: number) {
    window.getSelection()?.setBaseAndExtent(...pointAt(box, from), ...pointAt(box, to));
  }

  function insert(text: string) {
    const [from, to] = selectedIn(box);
    const old = read();
    show(old.slice(0, from) + text + old.slice(to), from + text.length);
    onInput(read());
  }

  /** Text from elsewhere, without its formatting. */
  const paste = (text = "") => insert(lines ? text.replace(/\r\n?/g, "\n") : text.trim().replace(/\s*[\r\n]+\s*/g, " "));

  on("input", (event) => {
    if (!(event as InputEvent).isComposing) settle();
    onInput(read());
  });
  on("beforeinput", (event) => {
    if (event.inputType === "insertParagraph" || event.inputType === "insertLineBreak") {
      event.preventDefault();
      if (lines) insert("\n");
      else onDone();
    } else if (event.inputType.startsWith("format")) {
      event.preventDefault();
    }
  });
  on("paste", (event) => {
    event.preventDefault();
    paste(event.clipboardData?.getData("text/plain"));
  });
  on("drop", (event) => event.preventDefault());
  on("compositionend", settle);
  on("keydown", (event) => {
    if (event.isComposing || shortcut(event)) return;
    // Sliders and answers on the page listen to keys as well.
    event.stopPropagation();
    if (event.key === "Escape" || (event.key === "Enter" && (event.metaKey || event.ctrlKey))) {
      event.preventDefault();
      onDone();
    } else if (event.key === "Tab" && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      onDone(event.shiftKey ? -1 : 1);
    } else if (event.key === " " && box.closest("summary, button")) {
      // Would press the button instead of typing a space.
      event.preventDefault();
      insert(" ");
    }
  });
  on("keyup", (event) => {
    if (event.key === " " && box.closest("summary, button")) event.preventDefault();
  });
  on("blur", () => {
    // Going to another program and coming back is no reason to stop.
    if (window.parent.document.hasFocus()) onDone();
  });

  if (link) link.draggable = false;
  box.setAttribute("data-typing", label);
  box.setAttribute("role", "textbox");
  box.setAttribute("aria-label", label);
  box.setAttribute("aria-multiline", String(lines));
  try {
    box.contentEditable = "plaintext-only";
  } catch {
    // Browsers from before 2025. Pasting and formatting are handled above.
    box.contentEditable = "true";
  }
  box.replaceChildren(start);
  settle();
  box.focus({ preventScroll: at !== undefined });
  const point = at && pointUnder(at);
  if (point && box.contains(point[0])) window.getSelection()?.collapse(...point);
  else select(at ? start.length : 0, start.length);

  return {
    element,
    text: read,
    set: (text) => {
      const old = read();
      if (text === old) return;
      // The cursor goes to the end of what changed.
      const most = Math.min(old.length, text.length);
      let start = 0;
      while (start < most && old[start] === text[start]) start++;
      let end = 0;
      while (end < most - start && old.at(-1 - end) === text.at(-1 - end)) end++;
      show(text, text.length - end);
    },
    close: () => {
      listeners.abort();
      for (const name of ATTRIBUTES) box.removeAttribute(name);
      link?.removeAttribute("draggable");
      element.replaceChildren(...drawn);
    },
  };
}

/** Paragraphs become a single one. A list keeps one entry, with the mark in front of it. */
function boxIn(element: HTMLElement): HTMLElement {
  const first = element.firstElementChild;
  if (first instanceof HTMLParagraphElement) {
    const paragraph = document.createElement("p");
    element.replaceChildren(paragraph);
    return paragraph;
  }
  if (first instanceof HTMLLIElement) {
    const entry = first.cloneNode(true) as HTMLElement;
    element.replaceChildren(entry);
    return (entry.lastElementChild as HTMLElement | null) ?? entry;
  }
  return element;
}

/** Browsers may add breaks and blocks of their own while someone types. */
function textIn(node: Node): string {
  let text = "";
  for (const child of node.childNodes) {
    if (child instanceof Text) text += child.data;
    else if (child instanceof HTMLBRElement) text += "\n";
    else text += (text && !text.endsWith("\n") ? "\n" : "") + textIn(child);
  }
  return text;
}

/** From a position in the text to one in the document. */
function pointAt(box: HTMLElement, offset: number): [Node, number] {
  const texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  let last: Text | null = null;
  while (texts.nextNode()) {
    last = texts.currentNode as Text;
    if (offset <= last.length) return [last, offset];
    offset -= last.length;
  }
  return last ? [last, last.length] : [box, 0];
}

function selectedIn(box: HTMLElement): [from: number, to: number] {
  const selection = window.getSelection();
  const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
  if (!range || !box.contains(range.commonAncestorContainer)) return [textIn(box).length, textIn(box).length];
  const before = document.createRange();
  before.selectNodeContents(box);
  before.setEnd(range.startContainer, range.startOffset);
  const from = before.toString().length;
  return [from, from + range.toString().length];
}

function pointUnder({ x, y }: { x: number; y: number }): [Node, number] | null {
  if (document.caretPositionFromPoint) {
    const position = document.caretPositionFromPoint(x, y);
    return position && [position.offsetNode, position.offset];
  }
  const range = document.caretRangeFromPoint?.(x, y);
  return range ? [range.startContainer, range.startOffset] : null;
}
