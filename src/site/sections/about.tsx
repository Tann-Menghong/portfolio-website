import type { CSSProperties } from "react";
import type { SectionProps } from "@/lib/content/sections";
import { isBlankHtml } from "@/lib/text";
import { Pattern } from "../art/art";
import { editable, itemWords, words } from "../context";
import { Cover, cx, Lines, Picture, Prose, SmartLink, TextLink } from "../ui/parts";
import { SectionHead, type SectionViewProps } from "./shared";

export function About({ props, ctx, as: Heading }: SectionViewProps<SectionProps<"about">>) {
  const { theme, identity } = ctx.site;
  return (
    <div className={cx("about", `about-${props.side}`)}>
      <div className="about-text">
        {props.heading && (
          <Heading className="title" {...words(ctx, "heading")}>
            {props.heading}
          </Heading>
        )}
        {!isBlankHtml(props.body) && <Prose html={props.body} {...editable(ctx, "body")} />}
        {props.facts.length > 0 && (
          <dl className="facts">
            {props.facts.map((fact) => (
              <div key={fact.id} {...editable(ctx, "facts", fact.id)}>
                <dt {...itemWords(ctx, "label")}>{fact.label}</dt>
                <dd {...itemWords(ctx, "value")}>{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <TextLink link={props.link} {...editable(ctx, "link")} edit={words(ctx, "link.label")} />
      </div>
      <div className="about-image" {...editable(ctx, "image")}>
        {props.image ? (
          <Picture image={props.image} sizes="(min-width: 860px) 45vw, 100vw" />
        ) : (
          <Pattern seed={`${identity.name} ${props.heading}`} style={theme.art} pairs={ctx.pairs} />
        )}
      </div>
    </div>
  );
}

export function Text({ props, ctx, as: Heading }: SectionViewProps<SectionProps<"text">>) {
  return (
    <div className={cx("text-block", `text-${props.layout}`)}>
      {props.heading && (
        <Heading className="title" {...words(ctx, "heading")}>
          {props.heading}
        </Heading>
      )}
      {!isBlankHtml(props.body) && <Prose html={props.body} {...editable(ctx, "body")} />}
    </div>
  );
}

export function Skills({ props, ctx, as }: SectionViewProps<SectionProps<"skills">>) {
  const groups = props.groups.filter((g) => g.title || g.skills.length);
  const everything = groups.flatMap((g) => g.skills);
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      {props.layout === "ticker" ? (
        <Ticker label={props.heading} {...editable(ctx, "groups")}>
          {everything.map((skill, i) => (
            <li key={`${skill}-${i}`}>{skill}</li>
          ))}
        </Ticker>
      ) : (
        <div className={cx("skills", `skills-${props.layout}`)}>
          {groups.map((group) => (
            <div key={group.id} className="skill-group" {...editable(ctx, "groups", group.id)}>
              {group.title && <h3 {...itemWords(ctx, "title")}>{group.title}</h3>}
              <ul>
                {group.skills.map((skill, i) => (
                  <li key={`${skill}-${i}`}>{skill}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/** A strip that scrolls sideways forever. The second copy is only for show. */
export function Ticker({ children, label, ...rest }: { children: React.ReactNode; label?: string }) {
  return (
    <div className="ticker" {...rest}>
      <ul aria-label={label || undefined}>{children}</ul>
      <ul aria-hidden="true">{children}</ul>
    </div>
  );
}

export function Levels({ props, ctx, as }: SectionViewProps<SectionProps<"levels">>) {
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <ul className="levels">
        {props.items.map((item) => (
          <li key={item.id} {...editable(ctx, "items", item.id)}>
            <span className="level-name" {...itemWords(ctx, "name")}>
              {item.name}
            </span>
            <span className="level-note" {...(item.note ? itemWords(ctx, "note") : {})}>
              {item.note || `${item.level}%`}
            </span>
            <span className="level-bar" style={{ "--level": `${item.level}%` } as CSSProperties} aria-hidden="true" />
          </li>
        ))}
      </ul>
    </>
  );
}

export function Timeline({ props, ctx, as }: SectionViewProps<SectionProps<"timeline">>) {
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} link={props.link} ctx={ctx} as={as} />
      <ol className={cx("timeline", `timeline-${props.layout}`)}>
        {props.items.map((item) => (
          <li key={item.id} {...editable(ctx, "items", item.id)}>
            {item.period && (
              <p className="period" {...itemWords(ctx, "period")}>
                {item.period}
              </p>
            )}
            <div className="timeline-role">
              <h3 {...itemWords(ctx, "title")}>{item.title}</h3>
              {item.place && (
                <p {...itemWords(ctx, "place")}>
                  {item.link.href && !item.link.label ? <SmartLink href={item.link.href} newTab={item.link.newTab}>{item.place}</SmartLink> : item.place}
                </p>
              )}
            </div>
            <div className="timeline-text">
              {item.text && (
                <div {...itemWords(ctx, "text")}>
                  <Lines text={item.text} />
                </div>
              )}
              <TextLink link={item.link} edit={itemWords(ctx, "link.label")} />
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

export function People({ props, ctx, as }: SectionViewProps<SectionProps<"people">>) {
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <ul className={cx("people", `people-${props.shape}`)} style={{ "--columns": props.columns } as CSSProperties}>
        {props.items.map((item) => (
          <li key={item.id} {...editable(ctx, "items", item.id)}>
            <Cover image={item.photo} seed={item.name || item.id} ctx={ctx} sizes={`(min-width: 860px) ${Math.round(90 / props.columns)}vw, 45vw`} />
            <h3>
              {item.href ? (
                <SmartLink href={item.href} newTab>
                  <span {...itemWords(ctx, "name")}>{item.name}</span>
                </SmartLink>
              ) : (
                <span {...itemWords(ctx, "name")}>{item.name}</span>
              )}
            </h3>
            {item.role && (
              <p className="person-role" {...itemWords(ctx, "role")}>
                {item.role}
              </p>
            )}
            {item.text && (
              <div className="person-text" {...itemWords(ctx, "text")}>
                <Lines text={item.text} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
