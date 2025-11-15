import { useFormContext, useWatch, Controller } from "react-hook-form";
import { Location, ProvinceData, StateData, CountryData } from "@/assets/types";
import { Combobox } from "./ui/combobox";
import { Field, FieldError, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

export default function LocationFields() {
  const { setValue } = useFormContext<Location>();
  const watchCountry = useWatch({ name: "country" });

  return (
    <div className="lh:space-y-3">
      <Controller
        name="streetAddress"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Street Address</FieldLabel>
            <Input
              {...field}
              id={field.name}
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="city"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>City</FieldLabel>
            <Input
              {...field}
              id={field.name}
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="postalCode"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>
              {watchCountry === "USA" ? "Zip Code" : "Postal Code"}
            </FieldLabel>
            <Input
              {...field}
              id={field.name}
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="country"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Country</FieldLabel>
            <Combobox
              options={[
                { value: "__none__", label: "(None)" },
                ...Object.entries(CountryData).map(([code, name]) => ({
                  value: code,
                  label: name,
                })),
              ]}
              value={field.value ?? "__none__"}
              onChange={(value) => {
                field.onChange(value === "__none__" ? "" : value);
                setValue("province", "", { shouldValidate: true });
              }}
              placeholder="Select a country"
              searchPlaceholder="Search countries..."
              emptyText="No country found."
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      {watchCountry === "CAN" && (
        <Controller
          name="province"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>Province</FieldLabel>
              <Select
                name={field.name}
                value={field.value ?? "__none__"}
                onValueChange={(value) => {
                  field.onChange(value === "__none__" ? "" : value);
                }}
              >
                <SelectTrigger
                  id={field.name}
                  aria-invalid={fieldState.invalid}
                >
                  <SelectValue placeholder="Select a province" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">&#8203;</SelectItem>
                  {Object.entries(ProvinceData).map(([code, name]) => (
                    <SelectItem key={code} value={code}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      )}
      {watchCountry === "USA" && (
        <Controller
          name="province"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name}>State</FieldLabel>
              <Combobox
                options={[
                  { value: "__none__", label: "(None)" },
                  ...Object.entries(StateData).map(([code, name]) => ({
                    value: code,
                    label: name,
                  })),
                ]}
                onChange={(value) => {
                  field.onChange(value === "__none__" ? "" : value);
                }}
                value={field.value ?? "__none__"}
                placeholder="Select a state"
                searchPlaceholder="Search states..."
                emptyText="No state found."
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      )}
      <Controller
        name="phoneNumber"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Phone Number</FieldLabel>
            <Input
              {...field}
              id={field.name}
              aria-invalid={fieldState.invalid}
              type="tel"
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="faxNumber"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Fax Number</FieldLabel>
            <Input
              {...field}
              id={field.name}
              aria-invalid={fieldState.invalid}
              type="tel"
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </div>
  );
}
