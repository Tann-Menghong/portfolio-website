import type { CSSProperties, ReactNode } from "react";
import {
  coverOf, dayText, entryHref, filledIn, labelOf, plainText, type CollectionCard, type EntryCard, type EntryField, type Filled,
} from "@/lib/content/collections";
import { chooseEntries, filterChoices, groupEntries } from "@/lib/content/entry-lists";
import type { SectionProps } from "@/lib/content/sections";
import type { ImageValue } from "@/lib/content/values";
import { isExternal } from "@/lib/text";
import { arrows, editable, filterWords, type RenderContext } from "../context";
import { Lightbox } from "../islands/lightbox";
import { ListFilter } from "../islands/list-filter";
import { Arrow, DownloadArrow, Stars } from "../ui/icon";
import { Cover, cx, Picture, SmartLink } from "../ui/parts";
import { Empty, SectionHead, type SectionViewProps } from "./shared";

/** One value the way visitors read it. Pictures and formatted text have places of their own. */
export function EntryValue({ item, ctx }: { item: Filled; ctx: RenderContext }): ReactNode {
  const { language } = ctx.site.seo;
  if (item.kind === "rating") return <Stars value={item.value} />;
  if (item.kind === "date") return <time dateTime={item.value}>{dayText(item.value, language)}</time>;
  return plainText(item, language);
}

type LinkItem = Filled<"link"> | Filled<"file">;
const isLink = (item: Filled): item is LinkItem => item.kind === "link" || item.kind === "file";

/** A link or a file, named after its field. */
export function EntryLink({ item: { kind, field, value } }: { item: LinkItem }) {
  const name = labelOf(field);
  if (kind === "file") {
    return (
      <a href={value} download className="text-link">
        <span>{name}</span>
        <DownloadArrow />
      </a>
    );
  }
  const out = isExternal(value);
  return (
    <SmartLink href={value} newTab={out} className={field.button ? "btn" : "text-link"}>
      <span>{name}</span>
      {!field.button && <Arrow out={out} />}
    </SmartLink>
  );
}

/** What a list says about an entry, sorted by where it goes. */
type Shown = {
  entry: EntryCard;
  /** Its own page, if entries of this collection have one. */
  href: string | null;
  image: ImageValue;
  summary: string;
  details: Filled[];
  links: LinkItem[];
};

function show(entry: EntryCard, collection: CollectionCard, props: SectionProps<"collection">): Shown {
  const listed = collection.fields.filter((field) => field.listed);
  const filled = filledIn(listed, entry.values);
  const words = filled.find((item): item is Filled<"long"> => item.kind === "long");
  const details = filled.filter((item) => !isLink(item) && !["long", "rich", "picture", "pictures"].includes(item.kind));
  return {
    entry,
    href: collection.pages ? entryHref(collection, entry) : null,
    image: props.showPicture || props.layout === "pictures" ? coverOf(listed, entry.values) : null,
    summary: props.showSummary ? (words?.value ?? "") : "",
    details: props.showDetails ? details : [],
    links: props.showDetails ? filled.filter(isLink) : [],
  };
}

type ItemProps = { shown: Shown; ctx: RenderContext; as: "h3" | "h4"; props: SectionProps<"collection">; pictured: boolean; eager: boolean };

function Name({ shown: { entry, href }, as: Heading }: Pick<ItemProps, "shown" | "as">) {
  return (
    <Heading className="entry-name">
      {href ? (
        <SmartLink href={href} className="cover-link">
          {entry.title}
        </SmartLink>
      ) : (
        entry.title
      )}
    </Heading>
  );
}

/** Values in a line. What each of them is stays out of sight, but not out of reach for screen readers. */
function Details({ items, ctx, className }: { items: Filled[]; ctx: RenderContext; className?: string }) {
  if (!items.length) return null;
  return (
    <ul className={cx("entry-details", className)}>
      {items.map((item) => (
        <li key={item.field.id}>
          {item.kind !== "toggle" && <span className="unseen">{labelOf(item.field)}: </span>}
          <EntryValue item={item} ctx={ctx} />
        </li>
      ))}
    </ul>
  );
}

function EntryLinks({ links }: { links: LinkItem[] }) {
  if (!links.length) return null;
  return (
    <div className="entry-links">
      {links.map((item) => (
        <EntryLink key={item.field.id} item={item} />
      ))}
    </div>
  );
}

function Card({ shown, ctx, as, props, pictured, eager }: ItemProps) {
  const { entry, image, summary, details, links } = shown;
  return (
    <article className="project card">
      {pictured && (
        <Cover
          image={image}
          seed={entry.title}
          ctx={ctx}
          ratio={props.ratio}
          sizes={`(min-width: 860px) ${Math.round(100 / props.columns)}vw, (min-width: 620px) 50vw, 100vw`}
          eager={eager}
        />
      )}
      <div className="project-text">
        <Name shown={shown} as={as} />
        <Details items={details} ctx={ctx} />
        {summary && <p>{summary}</p>}
        <EntryLinks links={links} />
      </div>
    </article>
  );
}

/** Dates lead a row and numbers end it, where they are easiest to compare. */
function Row({ shown, ctx, as, props, pictured }: ItemProps) {
  const { entry, href, image, summary, details, links } = shown;
  const first = details.find((item) => item.kind === "date");
  const ends = details.filter((item) => item.kind === "number" || item.kind === "rating");
  const between = details.filter((item) => item !== first && item.kind !== "number" && item.kind !== "rating");
  return (
    <article className="entry-row project">
      {pictured && <Cover image={image} seed={entry.title} ctx={ctx} ratio={props.ratio} sizes="120px" />}
      <div className="entry-row-main" data-dated={first ? "" : undefined}>
        {first && <Details items={[first]} ctx={ctx} className="entry-row-start" />}
        <div className="entry-row-text">
          <Name shown={shown} as={as} />
          <Details items={between} ctx={ctx} />
          {summary && <p>{summary}</p>}
          <EntryLinks links={links} />
        </div>
        <Details items={ends} ctx={ctx} className="entry-row-end" />
      </div>
      {href && <Arrow />}
    </article>
  );
}

function Table({ groups, ctx, collection, tags }: { groups: { title: string; items: Shown[] }[]; ctx: RenderContext; collection: CollectionCard; tags: (entry: EntryCard) => string }) {
  const all = groups.flatMap(({ items }) => items);
  // A column nobody has filled in would only take up room.
  const columns = collection.fields.filter((field) => all.some(({ details, links }) => [...details, ...links].some((item) => item.field.id === field.id)));
  const { singular } = collection;
  const cell = ({ details, links }: Shown, field: EntryField) => [...details, ...links].find((item) => item.field.id === field.id);
  // The roles are spelled out because the phone layout turns rows into blocks, and browsers then forget it is a table.
  return (
    <table className="entry-table" role="table">
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">
            {singular.charAt(0).toUpperCase() + singular.slice(1)}
          </th>
          {columns.map((field) => (
            <th key={field.id} scope="col" role="columnheader" data-kind={field.kind}>
              {/* Each link says this already. */}
              {field.kind === "link" || field.kind === "file" ? <span className="unseen">{labelOf(field)}</span> : labelOf(field)}
            </th>
          ))}
        </tr>
      </thead>
      {groups.map(({ title, items }) => (
        <tbody key={title} role="rowgroup" className="entry-group">
          {title && (
            <tr role="row" className="entry-group-name">
              <th colSpan={columns.length + 1} scope="rowgroup" role="rowheader">
                {title}
              </th>
            </tr>
          )}
          {items.map((shown) => (
            <tr key={shown.entry.id} role="row" data-tags={tags(shown.entry)}>
              <th scope="row" role="rowheader">
                {shown.href ? <SmartLink href={shown.href}>{shown.entry.title}</SmartLink> : shown.entry.title}
              </th>
              {columns.map((field) => {
                const item = cell(shown, field);
                const link = item && isLink(item);
                return (
                  <td key={field.id} role="cell" data-kind={field.kind} data-label={link ? undefined : labelOf(field)} data-empty={item ? undefined : ""}>
                    {item && (link ? <EntryLink item={item} /> : <EntryValue item={item} ctx={ctx} />)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}

function Framed({ shown: { entry, href, image, details }, ctx, props }: ItemProps) {
  const caption = [entry.title, ...details.map((item) => plainText(item, ctx.site.seo.language))].join(", ");
  const picture = image ? <Picture image={image} sizes={`(min-width: 860px) ${Math.round(100 / props.columns)}vw, 50vw`} /> : <Cover image={null} seed={entry.title} ctx={ctx} ratio="4/3" />;
  return (
    <figure>
      {href ? (
        <SmartLink href={href} className="entry-frame">
          {picture}
        </SmartLink>
      ) : image ? (
        <a href={image.src} data-lightbox data-caption={caption}>
          {picture}
        </a>
      ) : (
        picture
      )}
      <figcaption>
        <strong>{entry.title}</strong>
        <Details items={details} ctx={ctx} />
      </figcaption>
    </figure>
  );
}

const ITEM = { cards: Card, rows: Row, pictures: Framed };

export const collectionOf = ({ collection }: SectionProps<"collection">, ctx: RenderContext) => ctx.catalog.collections.find(({ id }) => id === collection) ?? null;

export const entriesOf = (props: SectionProps<"collection">, collection: CollectionCard, ctx: RenderContext) =>
  chooseEntries(props, collection, { today: ctx.catalog.today, language: ctx.site.seo.language });

export function Collection({ props, ctx, as, id }: SectionViewProps<SectionProps<"collection">>) {
  const collection = collectionOf(props, ctx);
  const head = <SectionHead heading={props.heading} intro={props.intro} link={props.link} ctx={ctx} as={as} />;
  if (!collection) {
    return (
      <>
        {head}
        <div {...editable(ctx, "collection")}>
          <Empty>{ctx.preview ? "Choose which collection to show here." : ctx.site.labels.noEntries}</Empty>
        </div>
      </>
    );
  }

  const entries = entriesOf(props, collection, ctx);
  const filter = filterChoices(entries, props.filter, collection.fields);
  const tags = (entry: EntryCard) => JSON.stringify(filter?.of(entry) ?? []);
  const groups = groupEntries(entries, props.group, collection.fields).map(({ title, entries }) => ({ title, items: entries.map((entry) => show(entry, collection, props)) }));
  const listId = `entries-${id}`;
  const heading = groups.some(({ title }) => title) ? "h4" : "h3";
  // Cards line up when all of them have a picture, so the ones without get a drawn one.
  const pictured = groups.some(({ items }) => items.some(({ image }) => image));
  const Item = props.layout === "table" ? null : ITEM[props.layout];

  const lists = !Item ? (
    <Table groups={groups} ctx={ctx} collection={collection} tags={tags} />
  ) : (
    groups.map(({ title, items }, i) => (
      <div key={title} className="entry-group">
        {title && <h3 className="entry-group-name">{title}</h3>}
        <ul
          className={props.layout === "cards" ? "projects projects-grid" : props.layout === "rows" ? "entry-rows" : "gallery gallery-masonry"}
          style={{ "--columns": props.columns } as CSSProperties}
        >
          {items.map((shown, j) => (
            <li key={shown.entry.id} data-tags={tags(shown.entry)}>
              <Item shown={shown} ctx={ctx} as={heading} props={props} pictured={pictured} eager={as === "h1" && !i && j < props.columns} />
            </li>
          ))}
        </ul>
      </div>
    ))
  );

  return (
    <>
      {head}
      {entries.length > 0 && (props.search || (filter && filter.choices.length > 1)) && (
        <ListFilter target={listId} tags={filter?.choices ?? []} search={props.search} labels={filterWords(ctx)} />
      )}
      {entries.length ? (
        <div id={listId} className={cx("entries", `entries-${props.layout}`)} {...editable(ctx, "layout")}>
          {props.layout === "pictures" && !collection.pages ? (
            <Lightbox labels={arrows(ctx)} disabled={ctx.preview}>
              {lists}
            </Lightbox>
          ) : (
            lists
          )}
        </div>
      ) : (
        <Empty>{ctx.site.labels.noEntries}</Empty>
      )}
    </>
  );
}
