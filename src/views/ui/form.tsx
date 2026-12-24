import type { Child } from "hono/jsx";

// Wrappers around daisyUI form classes; views never use library classes directly.
const labelText = "text-sm font-medium";

function Labeled({ label, children }: { label: string; children: Child }) {
  return (
    <label class="flex min-w-0 flex-col gap-1">
      <span class={labelText}>{label}</span>
      {children}
    </label>
  );
}

type FieldProps = {
  label: string;
  name: string;
  type?: "text" | "email" | "password" | "number" | "url" | "date" | "datetime-local" | "tel";
  value?: string | number | null | undefined;
  required?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  placeholder?: string | undefined;
  autocomplete?: string;
};

export function Field({ label, name, type = "text", value, ...rest }: FieldProps) {
  return (
    <Labeled label={label}>
      <input class="input w-full text-base" type={type} name={name} value={value ?? ""} {...rest} />
    </Labeled>
  );
}

type TextAreaProps = {
  label: string;
  name: string;
  value?: string | null | undefined;
  rows?: number;
  maxLength?: number;
  required?: boolean;
  placeholder?: string;
};

export function TextArea({ label, name, value, rows = 3, ...rest }: TextAreaProps) {
  return (
    <Labeled label={label}>
      <textarea class="textarea w-full text-base" name={name} rows={rows} {...rest}>
        {value ?? ""}
      </textarea>
    </Labeled>
  );
}

export type Option = readonly [value: string, label: string];

export type OptionGroup = { label: string; options: readonly Option[] };

type SelectProps = {
  label: string;
  name: string;
  options?: readonly Option[];
  groups?: readonly OptionGroup[];
  value?: string | undefined;
};

export function Select({ label, name, options = [], groups = [], value }: SelectProps) {
  const renderOption = ([optionValue, optionLabel]: Option) => (
    <option value={optionValue} selected={optionValue === value}>
      {optionLabel}
    </option>
  );
  return (
    <Labeled label={label}>
      <select class="select w-full text-base" name={name}>
        {options.map(renderOption)}
        {groups.map((group) => (
          <optgroup label={group.label}>{group.options.map(renderOption)}</optgroup>
        ))}
      </select>
    </Labeled>
  );
}

type RadioGroupProps = { legend: string; name: string; options: readonly Option[]; value?: string };

export function RadioGroup({ legend, name, options, value }: RadioGroupProps) {
  return (
    <fieldset class="min-w-0">
      <legend class={labelText}>{legend}</legend>
      <div class="mt-2 flex flex-wrap gap-2">
        {options.map(([optionValue, optionLabel]) => (
          <label class="flex min-h-10 cursor-pointer items-center gap-2 rounded-field border border-base-300 px-3 text-sm has-[:checked]:border-primary">
            <input type="radio" class="radio radio-primary radio-sm" name={name} value={optionValue} checked={optionValue === value} required />
            {optionLabel}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Checkbox({ label, name, checked }: { label: string; name: string; checked: boolean }) {
  return (
    <label class="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" class="checkbox checkbox-primary checkbox-sm" name={name} value="on" checked={checked} />
      {label}
    </label>
  );
}

export function HiddenField({ name, value }: { name: string; value: string | number }) {
  return <input type="hidden" name={name} value={String(value)} />;
}

type FormProps = { action: string; children: Child; class?: string; multipart?: boolean };

/** POST form with consistent vertical rhythm. */
export function Form({ action, children, class: extra = "", multipart = false }: FormProps) {
  return (
    <form method="post" action={action} class={`flex flex-col gap-4 ${extra}`} {...(multipart ? { enctype: "multipart/form-data" } : {})}>
      {children}
    </form>
  );
}

/** A single-button POST form, for actions such as delete or publish. */
export function ActionForm({ action, children, newTab = false }: { action: string; children: Child; newTab?: boolean }) {
  return (
    <form method="post" action={action} class="inline" {...(newTab ? { target: "_blank" } : {})}>
      {children}
    </form>
  );
}

export function FileField({ label, name, accept }: { label: string; name: string; accept: string }) {
  return (
    <Labeled label={label}>
      <input class="file-input w-full text-base" type="file" name={name} accept={accept} required />
    </Labeled>
  );
}
