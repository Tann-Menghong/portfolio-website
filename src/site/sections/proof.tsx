import type { SectionProps } from "@/lib/content/sections";
import { arrows, editable, itemWords, type RenderContext } from "../context";
import { Carousel } from "../islands/carousel";
import { Arrow } from "../ui/icon";
import { cx, Lines, Picture, SmartLink } from "../ui/parts";
import { Ticker } from "./about";
import { SectionHead, type SectionViewProps } from "./shared";

export function Stats({ props, ctx, as }: SectionViewProps<SectionProps<"stats">>) {
  return (
    <>
      <SectionHead heading={props.heading} ctx={ctx} as={as} />
      <dl className="stats">
        {props.items.map((item) => (
          <div key={item.id} {...editable(ctx, "items", item.id)}>
            <dt {...itemWords(ctx, "label")}>{item.label}</dt>
            <dd {...itemWords(ctx, "value")}>{item.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

type Quote = SectionProps<"testimonials">["items"][number];

function QuoteCard({ item, ctx, large }: { item: Quote; ctx: RenderContext; large: boolean }) {
  return (
    <figure className={cx("quote", large ? "quote-large" : "card")} {...editable(ctx, "items", item.id)}>
      <blockquote {...itemWords(ctx, "quote")}>
        <Lines text={item.quote} />
      </blockquote>
      <figcaption>
        {item.photo && <Picture image={item.photo} sizes="56px" />}
        <span>
          <strong {...itemWords(ctx, "name")}>{item.name}</strong>
          {item.role && <span {...itemWords(ctx, "role")}>{item.role}</span>}
        </span>
      </figcaption>
    </figure>
  );
}

export function Testimonials({ props, ctx, as }: SectionViewProps<SectionProps<"testimonials">>) {
  const single = props.layout === "single";
  const cards = props.items.map((item) => (
    <li key={item.id}>
      <QuoteCard item={item} ctx={ctx} large={single} />
    </li>
  ));
  return (
    <>
      <SectionHead heading={props.heading} ctx={ctx} as={as} />
      {single ? <Carousel className="quotes-single" labels={arrows(ctx)}>{cards}</Carousel> : <ul className="quotes">{cards}</ul>}
    </>
  );
}

export function Logos({ props, ctx, as }: SectionViewProps<SectionProps<"logos">>) {
  const items = props.items.map((item) => {
    const mark = item.image ? (
      <Picture image={{ ...item.image, alt: item.name || item.image.alt }} sizes="180px" />
    ) : (
      <span>{item.name}</span>
    );
    return (
      <li key={item.id} {...editable(ctx, "items", item.id)}>
        {item.href ? (
          <SmartLink href={item.href} newTab>
            {mark}
          </SmartLink>
        ) : (
          mark
        )}
      </li>
    );
  });
  return (
    <>
      <SectionHead heading={props.heading} ctx={ctx} as={as} />
      <div className={cx("logos", props.mute && "logos-mute")}>
        {props.layout === "ticker" ? <Ticker label={props.heading}>{items}</Ticker> : <ul className="logo-row">{items}</ul>}
      </div>
    </>
  );
}

export function Awards({ props, ctx, as }: SectionViewProps<SectionProps<"awards">>) {
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <ul className="records">
        {props.items.map((item) => {
          const row = (
            <>
              <span className="record-year" {...itemWords(ctx, "year")}>
                {item.year}
              </span>
              <span className="record-title" {...itemWords(ctx, "title")}>
                {item.title}
              </span>
              <span className="record-by" {...itemWords(ctx, "by")}>
                {item.by}
              </span>
              {item.href && <Arrow out />}
            </>
          );
          return (
            <li key={item.id} {...editable(ctx, "items", item.id)}>
              {item.href ? (
                <SmartLink href={item.href} newTab className="record">
                  {row}
                </SmartLink>
              ) : (
                <div className="record">{row}</div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
