import { useFormContext, useWatch, Controller } from "react-hook-form";
import { MaxLength, type Provider } from "@/shared/schemas";
import { DesignationOptions } from "@/shared/types";
import { Field, FieldError, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

export default function ProviderFields() {
  const { control, setValue } = useFormContext<Provider>();
  const watchDesignation = useWatch({ control, name: "designation" });

  return (
    <>
      <Controller
        control={control}
        name="providerName"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
            <FieldLabel htmlFor={field.name} className="min-w-1/4">
              Provider Name
            </FieldLabel>
            <div className="w-full flex-col">
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                placeholder="Enter a provider name"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </div>
          </Field>
        )}
      />
      <Controller
        control={control}
        name="designation"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
            <FieldLabel htmlFor={field.name} className="min-w-1/4">
              Designation
            </FieldLabel>
            <div className="w-full flex-col">
              <Select
                name={field.name}
                value={field.value ?? "__none__"}
                onValueChange={(value) => {
                  field.onChange(value === "__none__" ? "" : value);
                  setValue("otherDesignation", "", { shouldValidate: true });
                }}
              >
                <SelectTrigger
                  id={field.name}
                  aria-invalid={fieldState.invalid}
                  className="w-full text-base"
                >
                  <SelectValue placeholder="Select a designation" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">&#8203;</SelectItem>
                  {Object.entries(DesignationOptions).map(([key, value]) => (
                    <SelectItem key={key} value={key}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </div>
          </Field>
        )}
      />
      {watchDesignation === "Other" && (
        <Controller
          control={control}
          name="otherDesignation"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
              <FieldLabel htmlFor={field.name} className="min-w-1/4">
                Other Designation
              </FieldLabel>
              <div className="w-full flex-col">
                <Input
                  {...field}
                  id={field.name}
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </div>
            </Field>
          )}
        />
      )}
      <Controller
        control={control}
        name="invoiceNum"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
            <FieldLabel htmlFor={field.name} className="min-w-1/4">
              Invoice Number
            </FieldLabel>
            <div className="w-full flex-col">
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                type="text"
                maxLength={MaxLength.invoiceNum}
                placeholder="Your own reference, e.g. INV0001"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </div>{" "}
          </Field>
        )}
      />
      <Controller
        control={control}
        name="hstNumber"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
            <FieldLabel htmlFor={field.name} className="min-w-1/4">
              HST Number
            </FieldLabel>
            <div className="w-full flex-col">
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                placeholder="e.g., 123456789RT1234"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </div>{" "}
          </Field>
        )}
      />
    </>
  );
}
