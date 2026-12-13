import { useFormContext, useWatch, Controller } from "react-hook-form";
import type { Location } from "@/assets/schemas";
import { ProvinceData, StateData, CountryData } from "@/assets/types";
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
  const { control, setValue } = useFormContext<Location>();
  const watchCountry = useWatch({ control, name: "country" });

  return (
    <>
      <Controller
        control={control}
        name="streetAddress"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
            <FieldLabel htmlFor={field.name} className="min-w-1/4">
              Street Address
            </FieldLabel>
            <div className="w-full flex-col">
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </div>
          </Field>
        )}
      />
      <Controller
        control={control}
        name="city"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
            <FieldLabel htmlFor={field.name} className="min-w-1/4">
              City
            </FieldLabel>
            <div className="w-full flex-col">
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </div>
          </Field>
        )}
      />
      <Controller
        control={control}
        name="postalCode"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
            <FieldLabel htmlFor={field.name} className="min-w-1/4">
              {watchCountry === "USA" ? "Zip Code" : "Postal Code"}
            </FieldLabel>
            <div className="w-full flex-col">
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </div>
          </Field>
        )}
      />
      <Controller
        control={control}
        name="country"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
            <FieldLabel htmlFor={field.name} className="min-w-1/4">
              Country
            </FieldLabel>
            <div className="w-full flex-col">
              <Combobox
                name={field.name}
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
                className="w-full justify-between text-base"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </div>
          </Field>
        )}
      />
      {watchCountry === "CAN" && (
        <Controller
          control={control}
          name="province"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
              <FieldLabel htmlFor={field.name} className="min-w-1/4">
                Province
              </FieldLabel>
              <div className="w-full flex-col">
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
                    className="w-full text-base"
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
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </div>
            </Field>
          )}
        />
      )}
      {watchCountry === "USA" && (
        <Controller
          control={control}
          name="province"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
              <FieldLabel htmlFor={field.name} className="min-w-1/4">
                State
              </FieldLabel>
              <div className="w-full flex-col">
                <Combobox
                  name={field.name}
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
                  className="w-full justify-between text-base"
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
        name="phoneNumber"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
            <FieldLabel htmlFor={field.name} className="min-w-1/4">
              Phone Number
            </FieldLabel>
            <div className="w-full flex-col">
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                type="tel"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </div>
          </Field>
        )}
      />
      <Controller
        control={control}
        name="faxNumber"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} orientation={"horizontal"}>
            <FieldLabel htmlFor={field.name} className="min-w-1/4">
              Fax Number
            </FieldLabel>
            <div className="w-full flex-col">
              <Input
                {...field}
                id={field.name}
                aria-invalid={fieldState.invalid}
                type="tel"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </div>
          </Field>
        )}
      />
    </>
  );
}
