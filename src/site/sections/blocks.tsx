import type { CSSProperties } from "react";
import type { SectionProps } from "@/lib/content/sections";
import { safeHref } from "@/lib/text";
import { Pattern, PatternStrip } from "../art/art";
import { editable } from "../context";
import { ContactForm } from "../islands/contact-form";
import { RawHtml } from "../islands/raw-html";
import { ButtonLink, cx, Lines, Socials, TextLink } from "../ui/parts";
import { SectionHead, type SectionViewProps } from "./shared";

export function Faq({ props, ctx, as }: SectionViewProps<SectionProps<"faq">>) {
  return (
    <div className="faq">
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <div className="questions">
        {props.items.map((item) => (
          <details key={item.id} {...editable(ctx, "items", item.id)}>
            <summary>
              <span>{item.question}</span>
              <span className="plus" aria-hidden="true" />
            </summary>
            <div className="answer">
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
          <Heading className="title" {...editable(ctx, "heading")}>
            {props.heading}
          </Heading>
        )}
        {props.text && (
          <div className="lead" {...editable(ctx, "text")}>
            <Lines text={props.text} />
          </div>
        )}
        <div className="actions">
          <ButtonLink link={props.primary} {...editable(ctx, "primary")} />
          <TextLink link={props.secondary} {...editable(ctx, "secondary")} />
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
          <Heading className="title" {...editable(ctx, "heading")}>
            {props.heading}
          </Heading>
        )}
        {props.text && (
          <div className="lead" {...editable(ctx, "text")}>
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
