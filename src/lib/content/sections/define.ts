import type { z } from "zod";
import type { Field } from "../fields";
import type { SectionStyle } from "../values";

export type Definition<S extends z.ZodObject> = {
  label: string;
  description: string;
  group: "Opening" | "Work" | "About you" | "Proof" | "Media" | "Get in touch" | "Building blocks";
  /** Other words people might search for when they want this section. */
  search?: string;
  schema: S;
  fields: Field<Extract<keyof z.output<S>, string>>[];
  create: () => Partial<z.input<S>>;
  style?: Partial<SectionStyle>;
};

export const define = <S extends z.ZodObject>(definition: Definition<S>) => definition;

export const heading: Field<"heading"> = { kind: "textarea", name: "heading", label: "Heading", rows: 2 };
export const intro: Field<"intro"> = { kind: "textarea", name: "intro", label: "Introduction", rows: 3 };

export const text = (value: unknown, fallback: string) =>
  typeof value === "string" && value.trim() ? value.trim() : fallback;
