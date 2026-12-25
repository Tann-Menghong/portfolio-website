import type { SectionProps } from "@/lib/content/sections";
import { editable, type RenderContext } from "../context";
import { Carousel } from "../islands/carousel";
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
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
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
      <blockquote>
        <Lines text={item.quote} />
      </blockquote>
      <figcaption>
        {item.photo && <Picture image={item.photo} sizes="56px" />}
        <span>
          <strong>{item.name}</strong>
          {item.role && <span>{item.role}</span>}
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
      {single ? <Carousel className="quotes-single">{cards}</Carousel> : <ul className="quotes">{cards}</ul>}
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
