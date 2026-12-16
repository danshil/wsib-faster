import { Controller } from "react-hook-form";
import { Input } from "./ui/input";
import { Checkbox } from "./ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "./ui/field";

/**
 * A profile's label and "Set as default" box. Used by the side panel and the
 * settings page, inside a react-hook-form `FormProvider`.
 */
export default function ProfileIdentityFields({
  profileType,
}: {
  /** Lower-case noun used for ids, e.g. "provider". */
  profileType: string;
}) {
  return (
    <>
      <Controller
        name="profileName"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
            <FieldLabel
              htmlFor={profileType + field.name}
              className="min-w-1/4"
            >
              Profile Label
            </FieldLabel>
            <div className="w-full flex-col">
              <Input
                {...field}
                id={profileType + field.name}
                aria-invalid={fieldState.invalid}
                placeholder={`Enter a unique name for this profile`}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </div>
          </Field>
        )}
      />
      <Controller
        name="isDefault"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldGroup data-slot="checkbox-group" className="flex-row">
              <FieldLabel
                htmlFor={profileType + field.name}
                className="min-w-1/4"
              >
                Set as Default
              </FieldLabel>
              <Checkbox
                id={profileType + field.name}
                name={profileType + field.name}
                checked={field.value}
                onCheckedChange={field.onChange}
                aria-invalid={fieldState.invalid}
                className="ml-2"
              />
            </FieldGroup>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </>
  );
}
