import type { CSSProperties } from "react";
import { coverOf, entryHref, filledIn, labelOf, type CollectionCard, type EntryCard, type Filled, type Values } from "@/lib/content/collections";
import type { ImageValue } from "@/lib/content/values";
import { arrows, type RenderContext } from "../context";
import { Lightbox } from "../islands/lightbox";
import { EntryLink, EntryValue } from "../sections/collection";
import { Tick } from "../ui/icon";
import { Cover, Lines, Picture, Prose, SmartLink } from "../ui/parts";
import { BackLink, EntryCover } from "./project";

const isTall = (image: ImageValue) => Boolean(image?.width && image.height && image.width / image.height < 1.1);

/** The first long text, which introduces an entry wherever it appears. */
const leadOf = (filled: Filled[]) => filled.find((item): item is Filled<"long"> => item.kind === "long");

export function EntryView({
  entry,
  collection,
  html,
  ctx,
  listHref,
  next,
}: {
  entry: { title: string; values: Values };
  collection: Omit<CollectionCard, "entries">;
  /** Formatted texts by field, ready for display (see renderRich). */
  html: Record<string, string>;
  ctx: RenderContext;
  listHref: string | null;
  next: EntryCard | null;
}) {
  const { fields } = collection;
  const filled = filledIn(fields, entry.values);
  const lead = leadOf(filled);
  const cover = coverOf(fields, entry.values);
  const tall = isTall(cover);

  const texts = filled.filter((item) => item !== lead && (item.kind === "rich" || item.kind === "long"));
  const images = filled.flatMap((item) => (item.kind === "pictures" ? item.value : item.kind === "picture" && item.value ? [item.value] : []));
  const gallery = images.filter((image, i) => i !== images.findIndex(({ src }) => src === cover?.src));
  const facts = filled.filter((item) => ["text", "date", "number", "choice", "tags", "rating"].includes(item.kind));
  const flags = filled.filter((item) => item.kind === "toggle");
  const links = filled.filter((item): item is Filled<"link"> | Filled<"file"> => item.kind === "link" || item.kind === "file");
  const aside = tall || facts.length + flags.length + links.length > 0;

  const more = gallery.length > 0 && (
    <Lightbox labels={arrows(ctx)}>
      <ul className="gallery gallery-masonry" style={{ "--columns": 2 } as CSSProperties}>
        {gallery.map((image, i) => (
          <li key={`${image.src}-${i}`}>
            <a href={image.src} data-lightbox data-caption="">
              <Picture image={image} sizes="50vw" />
            </a>
          </li>
        ))}
      </ul>
    </Lightbox>
  );

  return (
    <>
      <article className="entry project-page">
        <BackLink href={listHref} label={collection.name} />
        <header className="entry-head">
          <h1 className="display">{entry.title}</h1>
          {lead && (
            <div className="lead">
              <Lines text={lead.value} />
            </div>
          )}
        </header>
        {cover && !tall && <EntryCover image={cover} seed={entry.title} ctx={ctx} />}
        <div className="project-body">
          {aside && (
            <aside className="project-facts">
              {cover && tall && (
                <div className="entry-portrait">
                  <Picture image={cover} sizes="320px" eager />
                </div>
              )}
              {facts.length > 0 && (
                <dl>
                  {facts.map((item) => (
                    <div key={item.field.id}>
                      <dt>{labelOf(item.field)}</dt>
                      <dd>
                        <EntryValue item={item} ctx={ctx} />
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {flags.length > 0 && (
                <ul className="entry-flags">
                  {flags.map(({ field }) => (
                    <li key={field.id}>
                      <Tick />
                      {labelOf(field)}
                    </li>
                  ))}
                </ul>
              )}
              {links.length > 0 && (
                <div className="project-links">
                  {links.map((item) => (
                    <EntryLink key={item.field.id} item={item} />
                  ))}
                </div>
              )}
            </aside>
          )}
          {(texts.length > 0 || (tall && more)) && (
            <div className="entry-parts">
              {texts.map((item) => (
                <section key={item.field.id} className="entry-part">
                  {/* A single text needs no name; two or more do. */}
                  {texts.length > 1 && <h2>{labelOf(item.field)}</h2>}
                  {item.kind === "rich" ? (
                    <Prose html={html[item.field.id] ?? ""} />
                  ) : (
                    <div className="prose">
                      <Lines text={String(item.value)} />
                    </div>
                  )}
                </section>
              ))}
              {/* Beside a tall picture there is room for the others. */}
              {tall && more}
            </div>
          )}
        </div>
        {!tall && more && <div className="entry-gallery">{more}</div>}
      </article>
      {next && <NextEntry entry={next} collection={collection} ctx={ctx} />}
    </>
  );
}

function NextEntry({ entry, collection, ctx }: { entry: EntryCard; collection: Omit<CollectionCard, "entries">; ctx: RenderContext }) {
  const image = coverOf(collection.fields, entry.values);
  const lead = leadOf(filledIn(collection.fields, entry.values));
  return (
    <section className="next" data-tone="soft">
      <div className="next-inner project">
        <div>
          <p className="next-label">{ctx.site.labels.nextEntry}</p>
          <h2>
            <SmartLink href={entryHref(collection, entry)} className="cover-link">
              {entry.title}
            </SmartLink>
          </h2>
          {lead && <p className="lead">{lead.value}</p>}
        </div>
        {isTall(image) ? (
          <div className="next-tall">
            <Cover image={image} seed={entry.title} ctx={ctx} ratio={`${image!.width}/${image!.height}`} sizes="240px" />
          </div>
        ) : (
          // Artwork stands in for a missing picture only where pictures are expected.
          (image || collection.fields.some(({ kind }) => kind === "picture" || kind === "pictures")) && (
            <Cover image={image} seed={entry.title} ctx={ctx} ratio="4/3" sizes="(min-width: 760px) 35vw, 100vw" />
          )
        )}
      </div>
    </section>
  );
}
