"use client";

import clsx from "clsx";
import {
  ArrowLeft, ChevronDown, FileText, History, Monitor, Moon, Plus, Redo2, Smartphone, SquareArrowOutUpRight, Sun, Tablet, Undo2,
} from "lucide-react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Activity, useEffect, useEffectEvent, useMemo, useReducer, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import type { FieldFocus } from "@/admin/fields/form";
import { NewPageDialog } from "@/admin/pages/new-page";
import { Button, IconButton } from "@/admin/ui/button";
import { Segmented } from "@/admin/ui/form";
import { Badge } from "@/admin/ui/layout";
import { Menu, useConfirm } from "@/admin/ui/overlay";
import { useMediaQuery } from "@/admin/use-media-query";
import { LEAVE_QUESTION, useUnsaved } from "@/admin/use-unsaved";
import type { Catalog } from "@/lib/content/cards";
import type { Section } from "@/lib/content/sections";
import type { Site } from "@/lib/content/site";
import { newId } from "@/lib/id";
import type { Look } from "@/lib/theme/looks";
import type { Theme } from "@/lib/theme/schema";
import { saveEditor } from "@/server/actions/pages";
import { AddSection } from "./add-section";
import { DesignPanel } from "./design-panel";
import { HistoryDialog } from "./history";
import { PagePanel, withMenuLink } from "./page-panel";
import { Preview, type Device } from "./preview";
import { FOOTER, HEADER, shortcut, type FromCanvas, type Place, type SectionCommand, type Target } from "./protocol";
import { PartForm, SectionForm, SectionList } from "./sections-panel";
import { editorReducer, startState, type Doc } from "./state";
import { writeWords } from "./words";

export type EditorProps = {
  id: string;
  doc: Doc;
  /** When the server read this copy, in its own clock. */
  readAt: number;
  site: Site;
  catalog: Catalog;
  pages: { id: string; title: string; status: "draft" | "published" }[];
  startIn: Tab;
  looks: Look[];
};

type Tab = "sections" | "design" | "page";

/** Moves a section past its neighbour, skipping hidden ones that can't be seen in the preview. */
function moved(sections: Section[], id: string, step: -1 | 1): Section[] {
  const from = sections.findIndex((section) => section.id === id);
  let to = from + step;
  while (sections[to]?.hidden) to += step;
  if (from < 0 || !sections[to]) return sections;
  const next = sections.filter((section) => section.id !== id);
  next.splice(to, 0, sections[from]);
  return next;
}

const insertAt = (sections: Section[], index: number, section: Section) => [...sections.slice(0, index), section, ...sections.slice(index)];

export function Editor({ id, doc: initial, readAt, site: savedSite, catalog, pages, startIn, looks: savedLooks }: EditorProps) {
  const [state, dispatch] = useReducer(editorReducer, initial, startState);
  const { doc, saved } = state;
  const { page, design } = doc;
  const dirty = page !== saved.page || design !== saved.design;

  const [tab, setTab] = useState<Tab>(startIn);
  const [looks, setLooks] = useState(savedLooks);
  const [chosen, setChosen] = useState<Target | null>(null);
  const [focus, setFocus] = useState<FieldFocus | null>(null);
  const [scroll, setScroll] = useState<{ target: Target } | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [mode, setMode] = useState<"light" | "dark">(design.theme.mode === "dark" ? "dark" : "light");
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  /** Where the next section goes. */
  const [adding, setAdding] = useState<number | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showNewPage, setShowNewPage] = useState(false);
  const [saving, startSaving] = useTransition();
  const small = useMediaQuery("(max-width: 1023px)");
  const confirm = useConfirm();
  const base = useRef(readAt);
  const latest = useRef(doc);
  useEffect(() => {
    latest.current = doc;
  }, [doc]);
  useUnsaved(dirty);

  // A section can vanish while it is open, for instance when adding it is undone.
  const section = page.sections.find((s) => s.id === chosen);
  const target = section || chosen === HEADER || chosen === FOOTER ? chosen : null;
  const site = useMemo(() => ({ ...savedSite, ...design }), [savedSite, design]);

  // ── Changing things ────────────────────────────────────────────────────────

  const update = (change: (doc: Doc) => Doc, tag?: string) => dispatch({ type: "change", change, tag, at: Date.now() });

  const setSections = (change: (sections: Section[]) => Section[], tag?: string) =>
    update((d) => {
      const sections = change(d.page.sections);
      return sections === d.page.sections ? d : { ...d, page: { ...d.page, sections } };
    }, tag);

  const patchSection = (sectionId: string, key: "props" | "style", name: string, value: unknown) =>
    setSections(
      (list) => list.map((s) => (s.id === sectionId ? ({ ...s, [key]: { ...s[key], [name]: value } } as Section) : s)),
      `${sectionId}.${key}.${name}`,
    );

  const patchPart = (part: "header" | "footer", name: string, value: unknown) =>
    update((d) => ({ ...d, design: { ...d.design, [part]: { ...d.design[part], [name]: value } } }), `${part}.${name}`);

  function changeTheme(change: Partial<Theme>, tag?: string) {
    update((d) => ({ ...d, design: { ...d.design, theme: { ...d.design.theme, ...change } } }), tag && `theme.${tag}`);
    if (change.mode && change.mode !== "auto") setMode(change.mode);
  }

  function select(next: Target | null) {
    setChosen(next);
    setFocus(null);
    if (next) setScroll({ target: next });
  }

  function add(fresh: Section) {
    const index = adding ?? page.sections.length;
    setSections((list) => insertAt(list, index, fresh));
    setAdding(null);
    setTab("sections");
    select(fresh.id);
  }

  function duplicate(sectionId: string) {
    const index = page.sections.findIndex((s) => s.id === sectionId);
    if (index < 0) return;
    const copy = { ...page.sections[index], id: newId() };
    setSections((list) => insertAt(list, index + 1, copy));
    select(copy.id);
  }

  function remove(sectionId: string) {
    const index = page.sections.findIndex((s) => s.id === sectionId);
    if (index < 0) return;
    const gone = page.sections[index];
    setSections((list) => list.filter((s) => s.id !== sectionId));
    if (chosen === sectionId) select(null);
    toast("Section deleted.", {
      action: { label: "Put it back", onClick: () => setSections((list) => (list.some((s) => s.id === gone.id) ? list : insertAt(list, index, gone))) },
    });
  }

  const hide = (sectionId: string, hidden: boolean) => setSections((list) => list.map((s) => (s.id === sectionId ? { ...s, hidden } : s)));

  function command(name: SectionCommand, sectionId: string) {
    const index = page.sections.findIndex((s) => s.id === sectionId);
    switch (name) {
      case "up":
      case "down":
        setSections((list) => moved(list, sectionId, name === "up" ? -1 : 1));
        return setScroll({ target: sectionId });
      case "duplicate":
        return duplicate(sectionId);
      case "remove":
        return remove(sectionId);
      case "add-before":
        return setAdding(Math.max(index, 0));
      case "add-after":
        return setAdding(index + 1);
    }
  }

  // ── Saving ─────────────────────────────────────────────────────────────────

  function save(sent: Doc, { force = false, done }: { force?: boolean; done?: () => void } = {}) {
    startSaving(async () => {
      try {
        const result = await saveEditor({
          id,
          page: sent.page === saved.page ? null : sent.page,
          design: sent.design === saved.design ? null : sent.design,
          base: base.current,
          force,
        });
        if (result.ok) {
          base.current = result.data.at;
          dispatch({ type: "saved", sent, slug: result.data.slug });
          done?.();
        } else if (result.code === "conflict") {
          const mine = await confirm({
            title: "Replace the newer version?",
            body: "This page or the design was saved in another tab or on another device after you opened it here. If you save yours, the other version stays in History.",
            action: "Save mine",
          });
          if (mine) save(sent, { force: true, done });
        } else {
          toast.error(result.error);
        }
      } catch (error) {
        unstable_rethrow(error);
        toast.error("Couldn’t reach the server, so nothing was saved. Check your connection and try again.");
      }
    });
  }

  function publish() {
    const sent = { ...doc, page: { ...page, status: "published" as const } };
    update(() => sent);
    save(sent, {
      done: () => {
        if (withMenuLink(latest.current, true) === latest.current) return void toast.success("The page is public.");
        toast.success("The page is public, but not in your menu yet.", {
          duration: 9000,
          action: {
            label: "Add it",
            onClick: () => {
              const next = withMenuLink(latest.current, true);
              update(() => next);
              save(next);
            },
          },
        });
      },
    });
  }

  function press(key: "save" | "undo" | "redo") {
    if (key !== "save") return dispatch({ type: key });
    if (dirty && !saving) save(doc);
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const key = shortcut(event);
    if (!key) return;
    // The rich text editor keeps its own undo steps while you are writing in it.
    if (key !== "save" && event.target instanceof HTMLElement && event.target.isContentEditable) return;
    event.preventDefault();
    press(key);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  /** Words typed on the page itself. */
  const write = (place: Place, value: string) =>
    update((d) => {
      const old = { sections: d.page.sections, site: d.design };
      const { sections, site } = writeWords(old, place, value);
      if (sections === old.sections && site === old.site) return d;
      return { page: sections === old.sections ? d.page : { ...d.page, sections }, design: site };
    }, [place.target, place.field, place.item, place.path].join("."));

  function onMessage(message: Exclude<FromCanvas, { type: "ready" }>) {
    if (message.type === "key") return press(message.key);
    if (message.type === "command") return command(message.command, message.id);
    if (message.type === "words") return write(message.place, message.value);
    setTab("sections");
    setChosen(message.target);
    setFocus(message.field ? { field: message.field, item: message.item, at: Date.now(), quiet: message.typing } : null);
    // On a phone, the page and its form take turns.
    if (!message.typing) setPane("edit");
  }

  // ── Layout ─────────────────────────────────────────────────────────────────

  const isPublic = saved.page.status === "published";
  const address = `/${saved.page.slug}`;
  const history = { label: "History", icon: History, onSelect: () => setShowHistory(true) };

  return (
    <div className="grid h-dvh grid-rows-[auto_minmax(0,1fr)_auto] lg:grid-cols-[23rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)]">
      <header className="col-span-full flex items-center gap-1 border-b bg-panel px-2 py-1.5 lg:gap-2 lg:px-3">
        <Link href="/admin/pages" aria-label="All pages" title="All pages" className="grid size-9 shrink-0 place-items-center rounded-control text-dim hover:bg-sunken hover:text-ink">
          <ArrowLeft size={18} aria-hidden />
        </Link>
        <Menu
          align="start"
          trigger={
            <button type="button" className="flex h-9 min-w-0 items-center gap-1.5 rounded-control px-2.5 font-semibold hover:bg-sunken">
              <span className="truncate">{page.title || "Untitled"}</span>
              <ChevronDown size={15} className="shrink-0 text-dim" aria-hidden />
            </button>
          }
          items={[
            ...pages.map((other) => ({
              label: other.id === id ? page.title || "Untitled" : other.title,
              href: `/admin/editor/${other.id}`,
              current: other.id === id,
              hint: other.status === "draft" ? "Draft" : undefined,
            })),
            "divider",
            {
              label: "New page",
              icon: Plus,
              onSelect: async () => {
                if (!dirty || (await confirm(LEAVE_QUESTION))) setShowNewPage(true);
              },
            },
            { label: "All pages", icon: FileText, href: "/admin/pages" },
            small && "divider",
            small && history,
            small && { label: mode === "light" ? "Preview dark mode" : "Preview light mode", icon: mode === "light" ? Moon : Sun, onSelect: () => setMode(mode === "light" ? "dark" : "light") },
            small && isPublic && { label: "Open page", icon: SquareArrowOutUpRight, href: address, newTab: true },
          ]}
        />
        {!isPublic && <Badge>Draft</Badge>}

        <div className="mx-auto flex items-center gap-1 max-lg:ms-auto max-lg:me-0">
          <IconButton icon={Undo2} label="Undo" disabled={!state.past.length} onClick={() => press("undo")} />
          <IconButton icon={Redo2} label="Redo" disabled={!state.future.length} onClick={() => press("redo")} />
          <Segmented
            label="Preview size"
            value={device}
            onChange={(value) => setDevice(value as Device)}
            className="ms-2 w-36 max-lg:hidden"
            options={[
              { value: "desktop", label: "Computer", icon: <Monitor size={16} aria-hidden /> },
              { value: "tablet", label: "Tablet", icon: <Tablet size={16} aria-hidden /> },
              { value: "mobile", label: "Phone", icon: <Smartphone size={16} aria-hidden /> },
            ]}
          />
          <IconButton
            icon={mode === "light" ? Moon : Sun}
            label={mode === "light" ? "Preview dark mode" : "Preview light mode"}
            onClick={() => setMode(mode === "light" ? "dark" : "light")}
            className="max-lg:hidden"
          />
        </div>

        <IconButton icon={History} label="History" onClick={() => setShowHistory(true)} className="max-lg:hidden" />
        {isPublic && (
          <a
            href={address}
            target="_blank"
            rel="noopener"
            aria-label="Open page in a new tab"
            title="Open page in a new tab"
            className="grid size-9 shrink-0 place-items-center rounded-control text-dim hover:bg-sunken hover:text-ink max-lg:hidden"
          >
            <SquareArrowOutUpRight size={17} aria-hidden />
          </a>
        )}
        {isPublic ? (
          <Button variant="primary" size="sm" busy={saving} disabled={!dirty} onClick={() => press("save")} className="!min-h-9 min-w-20">
            {saving ? "Saving" : dirty ? "Save" : "Saved"}
          </Button>
        ) : (
          <>
            <Button size="sm" busy={saving} disabled={!dirty} onClick={() => press("save")} className="!min-h-9 max-sm:hidden">
              {dirty ? "Save draft" : "Draft saved"}
            </Button>
            <Button variant="primary" size="sm" disabled={saving} onClick={publish} className="!min-h-9">
              Publish
            </Button>
          </>
        )}
      </header>

      <aside className={clsx("flex min-h-0 flex-col bg-panel lg:border-e", pane === "preview" && "max-lg:hidden")}>
        <div className="border-b px-4 py-2.5">
          <Segmented
            label="What to change"
            value={tab}
            onChange={(value) => {
              setTab(value as Tab);
              setFocus(null);
            }}
            options={[
              { value: "sections", label: "Sections" },
              { value: "design", label: "Design" },
              { value: "page", label: "Page" },
            ]}
          />
        </div>
        <Activity mode={tab === "sections" ? "visible" : "hidden"}>
          {/* A new key scrolls back to the top when another section opens. */}
          <div key={target ?? "list"} className="min-h-0 flex-1 overflow-y-auto">
            {section ? (
              <SectionForm
                section={section}
                focus={focus}
                onProps={(name, value) => patchSection(section.id, "props", name, value)}
                onStyle={(name, value) => patchSection(section.id, "style", name, value)}
                onSelect={select}
                onDuplicate={duplicate}
                onRemove={remove}
                onHide={hide}
              />
            ) : target === HEADER || target === FOOTER ? (
              <PartForm
                part={target === HEADER ? "header" : "footer"}
                design={design}
                focus={focus}
                onChange={(name, value) => patchPart(target === HEADER ? "header" : "footer", name, value)}
                onBack={() => select(null)}
              />
            ) : (
              <SectionList
                sections={page.sections}
                selected={target}
                onSelect={select}
                onReorder={(sections) => setSections(() => sections)}
                onAdd={() => setAdding(page.sections.length)}
                onDuplicate={duplicate}
                onRemove={remove}
                onHide={hide}
              />
            )}
          </div>
        </Activity>
        <Activity mode={tab === "design" ? "visible" : "hidden"}>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <DesignPanel theme={design.theme} onChange={changeTheme} mode={mode} onMode={setMode} looks={looks} onLooks={setLooks} />
          </div>
        </Activity>
        <Activity mode={tab === "page" ? "visible" : "hidden"}>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <PagePanel doc={doc} onUpdate={update} site={site} />
          </div>
        </Activity>
      </aside>

      <section aria-label="Preview" className={clsx("min-h-0 bg-canvas", device !== "desktop" && "lg:px-4 lg:pt-4", pane === "edit" && "max-lg:hidden")}>
        <Preview
          sections={page.sections}
          site={site}
          catalog={catalog}
          device={small ? "mobile" : device}
          mode={mode}
          selected={target}
          scroll={scroll}
          onMessage={onMessage}
        />
      </section>

      <div className="border-t bg-panel px-4 py-2 lg:hidden">
        <Segmented
          label="Edit or preview"
          value={pane}
          onChange={(value) => setPane(value as typeof pane)}
          options={[
            { value: "edit", label: "Edit" },
            { value: "preview", label: "Preview" },
          ]}
        />
      </div>

      <AddSection open={adding !== null} onOpenChange={(open) => !open && setAdding(null)} onAdd={add} />
      <NewPageDialog open={showNewPage} onOpenChange={setShowNewPage} />
      <HistoryDialog
        open={showHistory}
        onOpenChange={setShowHistory}
        pageId={id}
        onLoad={(version) => {
          select(null);
          // Versions bring back content. Which address a page lives at, and who may see it, stays as it is now.
          update((d) => ("page" in version ? { ...d, page: { ...version.page, slug: d.page.slug, status: d.page.status, lock: d.page.lock } } : { ...d, design: version.design }));
        }}
      />
    </div>
  );
}
