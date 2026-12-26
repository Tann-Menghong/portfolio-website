import type { CSSProperties } from "react";
import type { SectionProps } from "@/lib/content/sections";
import { isBlankHtml, safeHref } from "@/lib/text";
import { Pattern, PatternStrip, Shape } from "../art/art";
import { editable, itemWords, words } from "../context";
import { ContactForm } from "../islands/contact-form";
import { QuestionForm } from "../islands/question-form";
import { RawHtml } from "../islands/raw-html";
import { DownloadArrow, Icon } from "../ui/icon";
import { ButtonLink, Cover, cx, Lines, Picture, Prose, SmartLink, Socials, TextLink } from "../ui/parts";
import { SectionHead, type SectionViewProps } from "./shared";

export function Faq({ props, ctx, as }: SectionViewProps<SectionProps<"faq">>) {
  return (
    <div className="faq">
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <div className="questions">
        {props.items.map((item) => (
          <details key={item.id} {...editable(ctx, "items", item.id)}>
            <summary>
              <span {...itemWords(ctx, "question")}>{item.question}</span>
              <span className="plus" aria-hidden="true" />
            </summary>
            <div className="answer" {...itemWords(ctx, "answer")}>
              <Lines text={item.answer} />
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

export function Cta({ props, ctx, as: Heading }: SectionViewProps<SectionProps<"cta">>) {
  return (
    <div className={cx("cta", props.showArt && "cta-art")}>
      <div className="cta-text">
        {props.heading && (
          <Heading className="title" {...words(ctx, "heading")}>
            {props.heading}
          </Heading>
        )}
        {props.text && (
          <div className="lead" {...words(ctx, "text")}>
            <Lines text={props.text} />
          </div>
        )}
        <div className="actions">
          <ButtonLink link={props.primary} {...editable(ctx, "primary")} edit={words(ctx, "primary.label")} />
          <TextLink link={props.secondary} {...editable(ctx, "secondary")} edit={words(ctx, "secondary.label")} />
        </div>
      </div>
      {props.showArt && (
        <div className="cover" style={{ "--ratio": "4/3" } as CSSProperties}>
          <Pattern seed={props.heading} style={ctx.site.theme.art} pairs={ctx.pairs} />
        </div>
      )}
    </div>
  );
}

export function Contact({ props, ctx, as: Heading }: SectionViewProps<SectionProps<"contact">>) {
  const { identity, labels } = ctx.site;
  const details = [
    { label: labels.email, value: identity.email, href: `mailto:${identity.email}` },
    { label: labels.phone, value: identity.phone, href: `tel:${identity.phone.replace(/[^\d+]/g, "")}` },
    { label: labels.location, value: identity.location, href: "" },
  ].filter((d) => props.showDetails && d.value);
  const socials = props.showSocials && identity.socials.some((s) => s.url);

  return (
    <div className={cx("contact", !props.showForm && "contact-plain")}>
      <div className="contact-text">
        {props.heading && (
          <Heading className="title" {...words(ctx, "heading")}>
            {props.heading}
          </Heading>
        )}
        {props.text && (
          <div className="lead" {...words(ctx, "text")}>
            <Lines text={props.text} />
          </div>
        )}
        {(details.length > 0 || socials) && (
          <dl className="details">
            {details.map((d) => (
              <div key={d.label}>
                <dt>{d.label}</dt>
                <dd>{d.href ? <a href={safeHref(d.href)}>{d.value}</a> : d.value}</dd>
              </div>
            ))}
            {socials && (
              <div>
                <dt>{labels.elsewhere}</dt>
                <dd>
                  <Socials identity={identity} />
                </dd>
              </div>
            )}
          </dl>
        )}
      </div>
      {props.showForm && <ContactForm labels={labels} askSubject={props.showSubject} preview={ctx.preview} />}
    </div>
  );
}

export function Form({ props, ctx, as: Heading, id }: SectionViewProps<SectionProps<"form">>) {
  const { labels } = ctx.site;
  const intro = Boolean(props.heading || props.text);
  return (
    <div className={cx("contact", (props.layout === "below" || !intro) && "contact-plain")}>
      {intro && (
        <div className="contact-text">
          {props.heading && (
            <Heading className="title" {...words(ctx, "heading")}>
              {props.heading}
            </Heading>
          )}
          {props.text && (
            <div className="lead" {...words(ctx, "text")}>
              <Lines text={props.text} />
            </div>
          )}
        </div>
      )}
      <QuestionForm
        id={id}
        questions={props.questions}
        button={props.button || labels.formSend}
        thanks={props.thanks}
        labels={labels}
        preview={ctx.preview}
      />
    </div>
  );
}

export function Html({ props, ctx }: SectionViewProps<SectionProps<"html">>) {
  return <RawHtml html={props.code} inert={ctx.preview} />;
}

export function Divider({ props, ctx, id }: SectionViewProps<SectionProps<"divider">>) {
  if (props.kind === "line") return <hr className="rule" />;
  return (
    <div className="divider" style={{ "--size": `${props.size}px` } as CSSProperties}>
      {props.kind === "pattern" && <PatternStrip seed={`${ctx.site.identity.name}${id}`} pairs={ctx.pairs} />}
    </div>
  );
}

export function Columns({ props, ctx, as }: SectionViewProps<SectionProps<"columns">>) {
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <ul className={cx("columns", props.ratio !== "auto" && "columns-cut")} style={{ "--columns": props.columns, "--ratio": props.ratio } as CSSProperties}>
        {props.items.map((item) => (
          <li key={item.id} className={cx("column", props.cards && "boxed")} {...editable(ctx, "items", item.id)}>
            {item.image && <Picture image={item.image} sizes={`(min-width: 860px) ${Math.round(90 / props.columns)}vw, 100vw`} />}
            {item.icon && (
              <span className="service-icon">
                <Icon name={item.icon} />
              </span>
            )}
            {item.title && <h3 {...itemWords(ctx, "title")}>{item.title}</h3>}
            {!isBlankHtml(item.body) && <Prose html={item.body} />}
            <TextLink link={item.link} edit={itemWords(ctx, "link.label")} />
          </li>
        ))}
      </ul>
    </>
  );
}

/** Letters that pass in a second, and how many of them fill a wide screen, at each size. */
const PACE = { small: [9, 160], normal: [6, 110], large: [4, 70], huge: [2.6, 46] } as const;

export function Marquee({ props, ctx }: SectionViewProps<SectionProps<"marquee">>) {
  const list = props.words.filter((word) => word.trim());
  const [pace, fill] = PACE[props.size];
  const letters = list.reduce((sum, word) => sum + word.length + 4, 0);
  // Repeated until one round is wider than any screen, so the loop never shows a gap.
  const round = letters ? Array.from({ length: Math.min(12, Math.ceil(fill / letters)) }, () => list).flat() : [];
  const seconds = Math.round(((letters * (round.length / list.length)) / pace) * { slow: 1.7, normal: 1, fast: 0.55 }[props.speed]);
  return (
    <div
      className={cx("marquee", `marquee-${props.size}`, `marquee-${props.look}`)}
      style={{ "--time": `${seconds || 1}s` } as CSSProperties}
      data-reverse={props.reverse || undefined}
      {...editable(ctx, "words")}
    >
      <p className="unseen">{list.join(", ")}</p>
      {[0, 1].map((copy) => (
        <div key={copy} className="marquee-round" aria-hidden="true">
          {round.map((word, i) => (
            <span key={i}>
              {word}
              {props.mark === "tile" ? <Shape seed={`${word}${i % list.length}`} pairs={ctx.pairs} /> : <i data-mark={props.mark} />}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

const extension = (file: string) => /\.([a-z0-9]{1,5})(?:$|[?#])/i.exec(file)?.[1] ?? "";

export function Downloads({ props, ctx, as }: SectionViewProps<SectionProps<"downloads">>) {
  // An entry without its file is only worth showing to the person who can still add it.
  const files = props.items.filter((item) => item.file || ctx.preview);
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <ul className="downloads">
        {files.map((item) => (
          <li key={item.id} {...editable(ctx, "items", item.id)}>
            <a href={safeHref(item.file) || undefined} download className="download">
              <span className="file-kind" aria-hidden="true">
                {extension(item.file) || "?"}
              </span>
              <span className="file-name">
                <strong {...itemWords(ctx, "label")}>{item.label}</strong>
                {item.note && <span {...itemWords(ctx, "note")}>{item.note}</span>}
              </span>
              <DownloadArrow />
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Links({ props, ctx, as: Heading }: SectionViewProps<SectionProps<"links">>) {
  const { identity } = ctx.site;
  const Name = props.heading ? "p" : Heading;
  return (
    <div className="links">
      {props.showProfile && (
        <div className="links-profile">
          <Cover image={identity.photo} seed={identity.name} ctx={ctx} sizes="160px" eager />
          <Name className="links-name">{identity.name}</Name>
          {identity.role && <p className="links-role">{identity.role}</p>}
        </div>
      )}
      {props.heading && (
        <Heading className="title" {...words(ctx, "heading")}>
          {props.heading}
        </Heading>
      )}
      {props.text && (
        <div className="lead" {...words(ctx, "text")}>
          <Lines text={props.text} />
        </div>
      )}
      <ul className={cx("link-cards", `link-cards-${props.layout}`)}>
        {props.items.map((item) => (
          <li key={item.id} {...editable(ctx, "items", item.id)}>
            <SmartLink href={item.href} className="link-card">
              {item.image ? <Picture image={item.image} sizes={props.layout === "tiles" ? "(min-width: 620px) 320px, 90vw" : "96px"} /> : item.icon ? <Icon name={item.icon} size={24} /> : null}
              <span className="link-card-text">
                <strong {...itemWords(ctx, "label")}>{item.label}</strong>
                {item.note && <span {...itemWords(ctx, "note")}>{item.note}</span>}
              </span>
            </SmartLink>
          </li>
        ))}
      </ul>
      {props.showSocials && <Socials identity={identity} />}
    </div>
  );
}
