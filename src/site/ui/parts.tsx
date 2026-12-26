import Link from "next/link";
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from "react";
import type { Identity } from "@/lib/content/site";
import type { ImageValue, LinkValue } from "@/lib/content/values";
import { srcSet } from "@/lib/images";
import { safeHref } from "@/lib/text";
import { Pattern } from "../art/art";
import type { RenderContext } from "../context";
import { Arrow, BrandIcon, PLATFORM_NAMES } from "./icon";

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

type SmartLinkProps = { href: string; newTab?: boolean; children: ReactNode } & Omit<
  ComponentPropsWithoutRef<"a">,
  "href" | "target" | "rel"
>;

/** One link for every case: internal pages, other sites, email addresses, files. */
export function SmartLink({ href, newTab, children, ...rest }: SmartLinkProps) {
  const target = safeHref(href);
  if (!target) return <span {...rest}>{children}</span>;
  const tab = newTab ? { target: "_blank", rel: "noopener" } : {};
  const internal = /^\/(?!\/|media\/|feed\.xml)/.test(target);
  return internal ? (
    <Link href={target} {...tab} {...rest}>
      {children}
    </Link>
  ) : (
    <a href={target} {...tab} {...rest}>
      {children}
    </a>
  );
}

/** `edit` goes on the words alone, so they can be rewritten without touching what's around them. */
type LinkProps = { link: LinkValue; className?: string; edit?: object };

export function ButtonLink({ link, className, edit, ...rest }: LinkProps) {
  if (!link.label || !link.href) return null;
  return (
    <SmartLink href={link.href} newTab={link.newTab} className={cx("btn", className)} {...rest}>
      <span {...edit}>{link.label}</span>
    </SmartLink>
  );
}

export function TextLink({ link, className, edit, ...rest }: LinkProps) {
  if (!link.label || !link.href) return null;
  return (
    <SmartLink href={link.href} newTab={link.newTab} className={cx("text-link", className)} {...rest}>
      <span {...edit}>{link.label}</span>
      <Arrow out={link.newTab} />
    </SmartLink>
  );
}

export function Picture({
  image,
  sizes = "100vw",
  eager = false,
  className,
}: {
  image: NonNullable<ImageValue>;
  sizes?: string;
  eager?: boolean;
  className?: string;
}) {
  const set = srcSet(image.src);
  return (
    // Uploads are resized ahead of time, so the optimiser in next/image has nothing to add.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={image.src}
      srcSet={set}
      sizes={set ? sizes : undefined}
      alt={image.alt}
      width={image.width ?? undefined}
      height={image.height ?? undefined}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
    />
  );
}

/** A picture in a fixed shape. Without an image it draws a pattern from the given words. */
export function Cover({
  image,
  seed,
  ctx,
  ratio,
  sizes,
  eager,
  className,
}: {
  image: ImageValue;
  seed: string;
  ctx: RenderContext;
  ratio?: string;
  sizes?: string;
  eager?: boolean;
  className?: string;
}) {
  return (
    <div className={cx("cover", className)} style={ratio ? ({ "--ratio": ratio } as CSSProperties) : undefined}>
      {image ? (
        <Picture image={image} sizes={sizes} eager={eager} />
      ) : (
        <Pattern seed={seed} style={ctx.site.theme.art} pairs={ctx.pairs} />
      )}
    </div>
  );
}

export function Socials({ identity, labelled = false }: { identity: Identity; labelled?: boolean }) {
  const links = identity.socials.filter((s) => s.url);
  if (!links.length) return null;
  return (
    <ul className={cx("socials", labelled && "socials-labelled")}>
      {links.map((social) => {
        const name = social.label || PLATFORM_NAMES[social.platform];
        return (
          <li key={social.id}>
            <SmartLink href={social.url} newTab aria-label={labelled ? undefined : name} title={labelled ? undefined : name}>
              <BrandIcon platform={social.platform} />
              {labelled && <span>{name}</span>}
            </SmartLink>
          </li>
        );
      })}
    </ul>
  );
}

export function Availability({ identity }: { identity: Identity }) {
  const text = identity.available ? identity.availableText : identity.unavailableText;
  if (!text) return null;
  return (
    <p className="status" data-open={identity.available}>
      {text}
    </p>
  );
}

export function Tags({ tags, limit = 3 }: { tags: string[]; limit?: number }) {
  if (!tags.length) return null;
  return (
    <ul className="tags">
      {tags.slice(0, limit).map((tag) => (
        <li key={tag}>{tag}</li>
      ))}
    </ul>
  );
}

/** Dates follow the site's own language and time zone, so every visitor sees the same day. */
export function DateText({ iso, seo, style = "medium" }: { iso: string; seo: { language: string; timeZone: string }; style?: "medium" | "long" }) {
  let text: string;
  try {
    text = new Intl.DateTimeFormat(seo.language || "en", { dateStyle: style, timeZone: seo.timeZone || "UTC" }).format(new Date(iso));
  } catch {
    text = iso.slice(0, 10);
  }
  return <time dateTime={iso.slice(0, 10)}>{text}</time>;
}

/** Plain text from a textarea, keeping line breaks. */
export function Lines({ text }: { text: string }) {
  return text.split(/\n{2,}/).map((block, i) => (
    <p key={i}>
      {block.split("\n").map((line, j) => (
        <span key={j}>
          {j > 0 && <br />}
          {line}
        </span>
      ))}
    </p>
  ));
}

export function Prose({ html, ...rest }: { html: string } & ComponentPropsWithoutRef<"div">) {
  return <div className="prose" dangerouslySetInnerHTML={{ __html: html }} {...rest} />;
}
