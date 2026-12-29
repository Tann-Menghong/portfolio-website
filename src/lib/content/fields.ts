import type { CollectionQuestion } from "./entry-lists";

/** Declarative form fields. The editor builds every settings form from these. */

export type Option = { value: string; label: string };

type Base<Name extends string> = {
  name: Name;
  label: string;
  help?: string;
  /** Hide the field when it has no effect, given the section's current values. */
  when?: (props: Record<string, unknown>) => boolean;
};

export type Field<Name extends string = string> = Base<Name> &
  (
    | { kind: "text"; placeholder?: string }
    | { kind: "textarea"; placeholder?: string; rows?: number }
    /** `roomy` brings all the tools, for forms with space for them. */
    | { kind: "rich"; roomy?: boolean }
    | { kind: "image" }
    | { kind: "file" }
    | { kind: "link" }
    | { kind: "href"; placeholder?: string }
    | { kind: "select"; options: Option[] }
    | { kind: "choice"; options: Option[] }
    | { kind: "toggle" }
    | { kind: "slider"; min: number; max: number; step: number; unit?: string }
    | { kind: "tags"; placeholder?: string; suggestions?: string[] }
    /** Between `before` and `after`, such as a currency or a unit. Empty is null. */
    | { kind: "number"; before?: string; after?: string }
    /** Out of five stars. */
    | { kind: "rating" }
    | { kind: "pictures" }
    | { kind: "icon" }
    | { kind: "color" }
    | { kind: "date" }
    /** The shape where one section meets the next. */
    | { kind: "edge" }
    | { kind: "code"; language: "html" | "css"; rows?: number }
    | { kind: "projects" }
    | { kind: "projectTag" }
    | { kind: "postTag" }
    | { kind: "collection" }
    /** Choices that follow from the fields of the collection chosen in the same form. */
    | { kind: "fromCollection"; question: CollectionQuestion }
    | {
        kind: "list";
        /** Singular noun, used in "Add …" and "Remove …". */
        item: string;
        title: (item: Record<string, unknown>) => string;
        /** Said quietly beside the title. */
        note?: (item: Record<string, unknown>) => string;
        fields: Field[];
        create: () => Record<string, unknown>;
        max?: number;
      }
  );

/** Fields that belong together, under a heading of their own. */
export type FieldGroup<Name extends string = string> = { title: string; fields: Field<Name>[] };

export const options = (...pairs: [value: string, label: string][]): Option[] =>
  pairs.map(([value, label]) => ({ value, label }));
