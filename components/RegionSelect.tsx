import { Controller, type Control } from "react-hook-form";
import type { Location } from "@/shared/schemas";
import { Field, FieldError, FieldLabel } from "./ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

const NONE = "__none__";

/**
 * A labelled country, province or state picker. Radix Select jumps to an
 * option as you type its first letters, so long lists stay quick to use.
 */
export default function RegionSelect({
  control,
  name,
  label,
  options,
  pinned = [],
  onChange,
}: {
  control: Control<Location>;
  name: "country" | "province";
  label: string;
  /** code → display name */
  options: Record<string, string>;
  /** Codes listed first, above a separator (e.g. Canada and the USA). */
  pinned?: string[];
  onChange?: () => void;
}) {
  const rest = Object.entries(options).filter(
    ([code]) => !pinned.includes(code)
  );

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid} orientation="horizontal">
          <FieldLabel htmlFor={field.name} className="min-w-1/4">
            {label}
          </FieldLabel>
          <div className="w-full flex-col">
            <Select
              name={field.name}
              value={field.value || NONE}
              onValueChange={(value) => {
                field.onChange(value === NONE ? "" : value);
                onChange?.();
              }}
            >
              <SelectTrigger
                id={field.name}
                aria-invalid={fieldState.invalid}
                className="w-full text-base"
              >
                <SelectValue placeholder={`Select a ${label.toLowerCase()}`} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>(None)</SelectItem>
                {pinned.map((code) => (
                  <SelectItem key={code} value={code}>
                    {options[code]}
                  </SelectItem>
                ))}
                {pinned.length > 0 && <SelectSeparator />}
                {rest.map(([code, regionName]) => (
                  <SelectItem key={code} value={code}>
                    {regionName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </div>
        </Field>
      )}
    />
  );
}
