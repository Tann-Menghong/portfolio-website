"use client";

import { mergeAttributes, Node, type Editor } from "@tiptap/core";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { Image } from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import clsx from "clsx";
import { common, createLowlight } from "lowlight";
import {
  Bold, ChevronDown, Code, CodeXml, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, Pilcrow, Quote,
  Redo2, Strikethrough, Undo2, Video,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useMediaPicker } from "@/admin/media/shared";
import { uploadMedia } from "@/admin/media/store";
import { Button, IconButton } from "@/admin/ui/button";
import { Field, Input, Switch } from "@/admin/ui/form";
import { Menu, Popover } from "@/admin/ui/overlay";
import { embedFor } from "@/lib/embeds";
import { safeHref } from "@/lib/text";
import { HrefInput } from "./link";

const lowlight = createLowlight(common);

/** The public page colors code in these. Others from the same library work too when typed after ```. */
const LANGUAGES: [value: string, label: string, ...aliases: string[]][] = [
  ["plaintext", "Plain text", "text", "txt"], ["bash", "Bash", "sh"], ["c", "C"], ["cpp", "C++"], ["csharp", "C#", "cs"], ["css", "CSS"], ["diff", "Diff"],
  ["go", "Go"], ["graphql", "GraphQL"], ["html", "HTML", "xml"], ["java", "Java"], ["javascript", "JavaScript", "js", "jsx"], ["json", "JSON"],
  ["kotlin", "Kotlin", "kt"], ["markdown", "Markdown", "md"], ["php", "PHP"], ["python", "Python", "py"], ["ruby", "Ruby", "rb"], ["rust", "Rust", "rs"],
  ["scss", "SCSS"], ["sql", "SQL"], ["swift", "Swift"], ["typescript", "TypeScript", "ts", "tsx"], ["yaml", "YAML", "yml"],
];

/** YouTube and Vimeo players. Other sites are stripped when the text is saved. */
const Embed = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({ src: { default: null } }),
  parseHTML: () => [{ tag: "iframe[src]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "iframe",
    mergeAttributes(HTMLAttributes, { allowfullscreen: "true", allow: "encrypted-media; picture-in-picture" }),
  ],
});

/** What the editor would save, without the empty paragraph it keeps at the end for typing. */
const read = (editor: Editor) => (editor.isEmpty ? "" : editor.getHTML().replace(/(<p><\/p>)+$/, ""));

export function RichInput({
  value,
  onChange,
  label,
  id,
  compact = false,
  placeholder = "Start writing…",
}: {
  value: string;
  onChange: (html: string) => void;
  label: string;
  id?: string;
  /** Fewer tools, for the narrow panel of the page editor. */
  compact?: boolean;
  placeholder?: string;
}) {
  const latest = useRef({ value, onChange });
  const insertImages = useRef<(files: File[]) => void>(() => {});

  const editor = useEditor({
    immediatelyRender: false,
    content: value,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        codeBlock: false,
        link: { openOnClick: false, defaultProtocol: "https", HTMLAttributes: { rel: null, target: null } },
      }),
      CodeBlockLowlight.configure({ lowlight, defaultLanguage: "plaintext" }),
      Image,
      Embed,
      Placeholder.configure({ placeholder }),
    ],
    editorProps: {
      attributes: { class: "rich-content", role: "textbox", "aria-multiline": "true", "aria-label": label, ...(id ? { id } : {}) },
      handlePaste: (_, event) => {
        const files = [...(event.clipboardData?.files ?? [])].filter((file) => file.type.startsWith("image/"));
        if (!files.length) return false;
        insertImages.current(files);
        return true;
      },
      handleDrop: (_, event, __, moved) => {
        const files = [...(event.dataTransfer?.files ?? [])].filter((file) => file.type.startsWith("image/"));
        if (moved || !files.length) return false;
        insertImages.current(files);
        return true;
      },
    },
    onUpdate: ({ editor }) => {
      const html = read(editor);
      latest.current.value = html;
      latest.current.onChange(html);
    },
  });

  useEffect(() => {
    latest.current.onChange = onChange;
    // Undo in the page editor, or an earlier version, changes the text from outside.
    if (editor && value !== latest.current.value) {
      latest.current.value = value;
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value, onChange]);

  useEffect(() => {
    insertImages.current = async (files) => {
      for (const { src, alt, width, height, kind } of await uploadMedia(files)) {
        if (kind === "image") editor?.chain().focus().setImage({ src, alt, width: width ?? undefined, height: height ?? undefined }).run();
      }
    };
  }, [editor]);

  return (
    <div className="rounded-control border border-line-strong bg-panel focus-within:border-transparent focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-brand">
      {editor && <Toolbar editor={editor} compact={compact} />}
      <EditorContent
        editor={editor}
        className={clsx("overflow-y-auto px-4 py-3", compact ? "max-h-96 min-h-32" : "min-h-80")}
        onClick={() => editor?.isFocused || editor?.commands.focus()}
      />
    </div>
  );
}

function Toolbar({ editor, compact }: { editor: Editor; compact: boolean }) {
  const pick = useMediaPicker();
  const on = useEditorState({
    editor,
    selector: ({ editor }) => ({
      h2: editor.isActive("heading", { level: 2 }),
      h3: editor.isActive("heading", { level: 3 }),
      codeBlock: editor.isActive("codeBlock"),
      language: (editor.getAttributes("codeBlock").language as string | undefined) ?? "plaintext",
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      strike: editor.isActive("strike"),
      code: editor.isActive("code"),
      bullets: editor.isActive("bulletList"),
      numbers: editor.isActive("orderedList"),
      quote: editor.isActive("blockquote"),
      undo: editor.can().undo(),
      redo: editor.can().redo(),
    }),
  });
  const run = () => editor.chain().focus();
  const block = on.h2 ? "Heading" : on.h3 ? "Subheading" : on.codeBlock ? "Code" : "Paragraph";
  const divider = <span className="mx-0.5 h-5 w-px bg-line max-sm:hidden" aria-hidden="true" />;

  async function addImage() {
    const [image] = await pick({ accept: "image" });
    if (image) run().setImage({ src: image.src, alt: image.alt, width: image.width ?? undefined, height: image.height ?? undefined }).run();
  }

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className={clsx("flex flex-wrap items-center gap-0.5 rounded-t-control border-b bg-panel px-1.5 py-1", !compact && "sticky top-(--bar,0px) z-10")}
    >
      <Menu
        align="start"
        trigger={
          <button type="button" className="flex h-9 items-center gap-1.5 rounded-control px-2.5 text-sm font-medium hover:bg-sunken">
            {block} <ChevronDown size={14} className="text-dim" aria-hidden />
          </button>
        }
        items={[
          { label: "Paragraph", icon: Pilcrow, onSelect: () => run().setParagraph().run() },
          { label: "Heading", icon: Heading2, onSelect: () => run().setHeading({ level: 2 }).run() },
          { label: "Subheading", icon: Heading3, onSelect: () => run().setHeading({ level: 3 }).run() },
          { label: "Code", icon: CodeXml, onSelect: () => run().setCodeBlock().run() },
        ]}
      />
      {on.codeBlock && <LanguageSelect value={on.language} onChange={(language) => run().updateAttributes("codeBlock", { language }).run()} />}
      {divider}
      <IconButton icon={Bold} label="Bold" aria-pressed={on.bold} onClick={() => run().toggleBold().run()} />
      <IconButton icon={Italic} label="Italic" aria-pressed={on.italic} onClick={() => run().toggleItalic().run()} />
      {!compact && <IconButton icon={Strikethrough} label="Strikethrough" aria-pressed={on.strike} onClick={() => run().toggleStrike().run()} />}
      {!compact && <IconButton icon={Code} label="Inline code" aria-pressed={on.code} onClick={() => run().toggleCode().run()} />}
      <LinkButton editor={editor} />
      {divider}
      <IconButton icon={List} label="Bulleted list" aria-pressed={on.bullets} onClick={() => run().toggleBulletList().run()} />
      <IconButton icon={ListOrdered} label="Numbered list" aria-pressed={on.numbers} onClick={() => run().toggleOrderedList().run()} />
      {!compact && <IconButton icon={Quote} label="Quote" aria-pressed={on.quote} onClick={() => run().toggleBlockquote().run()} />}
      {!compact && divider}
      <IconButton icon={ImagePlus} label="Image" onClick={addImage} />
      {!compact && <VideoButton editor={editor} />}
      {!compact && <IconButton icon={Minus} label="Dividing line" onClick={() => run().setHorizontalRule().run()} />}
      {!compact && (
        <span className="flex sm:ms-auto">
          <IconButton icon={Undo2} label="Undo" disabled={!on.undo} onClick={() => run().undo().run()} />
          <IconButton icon={Redo2} label="Redo" disabled={!on.redo} onClick={() => run().redo().run()} />
        </span>
      )}
    </div>
  );
}

function LanguageSelect({ value, onChange }: { value: string; onChange: (language: string) => void }) {
  const known = LANGUAGES.find(([name, , ...aliases]) => name === value || aliases.includes(value))?.[0];
  return (
    <select
      aria-label="Language of the code"
      value={known ?? value}
      onChange={(event) => onChange(event.target.value)}
      className="h-9 max-w-32 rounded-control bg-transparent px-1.5 text-sm font-medium hover:bg-sunken"
    >
      {!known && <option value={value}>{value}</option>}
      {LANGUAGES.map(([name, label]) => (
        <option key={name} value={name}>
          {label}
        </option>
      ))}
    </select>
  );
}

function LinkButton({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [href, setHref] = useState("");
  const [newTab, setNewTab] = useState(false);
  const active = useEditorState({ editor, selector: ({ editor }) => editor.isActive("link") });

  function onOpenChange(next: boolean) {
    if (next) {
      const current = editor.getAttributes("link");
      setHref(current.href ?? "");
      setNewTab(current.target === "_blank");
    }
    setOpen(next);
  }

  function apply() {
    const target = safeHref(href);
    setOpen(false);
    if (!target) return;
    const attributes = { href: target, target: newTab ? "_blank" : null };
    const chain = editor.chain().focus().extendMarkRange("link");
    // With nothing selected, the address itself becomes the text.
    if (editor.state.selection.empty && !editor.isActive("link")) {
      chain.insertContent({ type: "text", text: href.trim(), marks: [{ type: "link", attrs: attributes }] }).run();
    } else {
      chain.setLink(attributes).run();
    }
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange} className="w-80" trigger={<IconButton icon={Link2} label="Link" aria-pressed={active ?? false} />}>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          apply();
        }}
      >
        <Field label="Goes to">{(ids) => <HrefInput {...ids} value={href} onChange={setHref} />}</Field>
        <Switch label="Open in a new tab" checked={newTab} onChange={setNewTab} />
        <div className="flex justify-end gap-2">
          {active && (
            <Button
              size="sm"
              onClick={() => {
                editor.chain().focus().extendMarkRange("link").unsetLink().run();
                setOpen(false);
              }}
            >
              Remove link
            </Button>
          )}
          <Button size="sm" type="submit" variant="primary" disabled={!safeHref(href)}>
            {active ? "Update link" : "Add link"}
          </Button>
        </div>
      </form>
    </Popover>
  );
}

function VideoButton({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const [address, setAddress] = useState("");
  const embed = embedFor(address);
  const allowed = embed?.kind === "frame" && /^https:\/\/(www\.youtube-nocookie\.com|player\.vimeo\.com)\//.test(embed.src);
  return (
    <Popover open={open} onOpenChange={setOpen} className="w-80" trigger={<IconButton icon={Video} label="Video" />}>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!embed || !allowed) return;
          editor.chain().focus().insertContent({ type: "embed", attrs: { src: embed.src } }).run();
          setAddress("");
          setOpen(false);
        }}
      >
        <Field label="Video address" help="YouTube or Vimeo." error={address && !allowed ? "That isn’t a YouTube or Vimeo address." : null}>
          {(ids) => <Input {...ids} value={address} onChange={(event) => setAddress(event.target.value)} placeholder="https://www.youtube.com/watch?v=…" />}
        </Field>
        <Button size="sm" type="submit" variant="primary" disabled={!allowed} className="justify-self-end">
          Add video
        </Button>
      </form>
    </Popover>
  );
}
