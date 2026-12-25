"use client";

import clsx from "clsx";
import { Eye, EyeOff } from "lucide-react";
import { Slider as RadixSlider, Switch as RadixSwitch, ToggleGroup } from "radix-ui";
import { useId, useState, type ComponentPropsWithRef, type ReactNode } from "react";
import type { Option } from "@/lib/content/fields";
import { IconButton } from "./button";

/** A button inside a `Field` is announced with the field's label followed by its own text. */
export const labelledButton = (id?: string) => (id ? { id, "aria-labelledby": `${id}-label ${id}` } : {});

/** Label, control, help and error in one consistent stack. */
export function Field({
  label,
  help,
  error,
  optional,
  children,
  className,
  action,
}: {
  label: ReactNode;
  help?: ReactNode;
  error?: string | null;
  optional?: boolean;
  /** Receives the ids that tie the control to its label, help and error. */
  children: (ids: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
  className?: string;
  /** Shown at the end of the label row. */
  action?: ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error || help;
  return (
    <div className={clsx("grid content-start gap-1.5", className)}>
      <div className="flex min-h-5 items-center justify-between gap-3">
        <label id={`${id}-label`} htmlFor={id} className="text-sm font-medium">
          {label}
          {optional && <span className="font-normal text-dim"> (optional)</span>}
        </label>
        {action}
      </div>
      {children({ id, "aria-describedby": note ? noteId : undefined, "aria-invalid": error ? true : undefined })}
      {note && (
        <p id={noteId} className={clsx("text-sm", error ? "text-danger" : "text-dim")}>
          {note}
        </p>
      )}
    </div>
  );
}

export function Input({ className, ...rest }: ComponentPropsWithRef<"input">) {
  return <input className={clsx("control", className)} {...rest} />;
}

export function Textarea({ className, rows = 3, ...rest }: ComponentPropsWithRef<"textarea">) {
  // `field-sizing` lets the box grow with its text where browsers support it.
  return <textarea rows={rows} className={clsx("control max-h-[32rem] resize-y [field-sizing:content]", className)} style={{ minHeight: `${rows * 1.5 + 1.1}rem` }} {...rest} />;
}

export function Select({ options, className, ...rest }: { options: readonly Option[] } & Omit<ComponentPropsWithRef<"select">, "children">) {
  return (
    <select className={clsx("control", className)} {...rest}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function PasswordInput(props: Omit<ComponentPropsWithRef<"input">, "type">) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className="pe-11" />
      <IconButton
        icon={shown ? EyeOff : Eye}
        label={shown ? "Hide password" : "Show password"}
        onClick={() => setShown(!shown)}
        className="absolute inset-y-0 end-0.5 my-auto"
      />
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  help,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  help?: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="grid gap-0.5">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {help && (
          <p id={`${id}-help`} className="text-sm text-dim">
            {help}
          </p>
        )}
      </div>
      <RadixSwitch.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-describedby={help ? `${id}-help` : undefined}
        className="relative h-6 w-10 shrink-0 rounded-full bg-line-strong transition-colors data-[state=checked]:bg-brand disabled:opacity-50"
      >
        <RadixSwitch.Thumb className="block size-[18px] translate-x-[3px] rounded-full bg-panel shadow-sm transition-transform data-[state=checked]:translate-x-[19px] dark:bg-ink dark:data-[state=checked]:bg-brand-ink" />
      </RadixSwitch.Root>
    </div>
  );
}

/** A few options side by side, for choices worth seeing at a glance. */
export function Segmented({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: readonly (Option & { icon?: ReactNode })[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(next) => next && onChange(next)}
      aria-label={label}
      className={clsx("flex gap-0.5 rounded-control bg-sunken p-0.5", className)}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          title={option.icon ? option.label : undefined}
          aria-label={option.icon ? option.label : undefined}
          className="flex min-h-8 min-w-0 flex-auto items-center justify-center rounded-[5px] px-2.5 text-center text-sm leading-tight font-medium text-dim transition-colors hover:text-ink data-[state=on]:bg-panel data-[state=on]:text-ink data-[state=on]:shadow-[0_0_0_1px_var(--line-strong)]"
        >
          {option.icon ?? option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

export function Slider({
  value,
  onChange,
  min,
  max,
  step,
  label,
  id,
}: {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  label: string;
  id?: string;
}) {
  return (
    <RadixSlider.Root
      id={id}
      value={[value]}
      onValueChange={([next]) => onChange(next)}
      min={min}
      max={max}
      step={step}
      className="relative flex h-6 w-full touch-none items-center select-none"
    >
      <RadixSlider.Track className="relative h-1 w-full rounded-full bg-line-strong">
        <RadixSlider.Range className="absolute h-full rounded-full bg-brand" />
      </RadixSlider.Track>
      <RadixSlider.Thumb
        aria-label={label}
        className="block size-[18px] rounded-full border-2 border-brand bg-panel shadow-sm transition-transform hover:scale-110"
      />
    </RadixSlider.Root>
  );
}
