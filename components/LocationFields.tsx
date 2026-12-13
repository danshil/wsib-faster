import { useFormContext, useWatch, Controller } from "react-hook-form";
import type { Location } from "@/shared/schemas";
import { ProvinceData, StateData, CountryData } from "@/shared/types";
import RegionSelect from "./RegionSelect";
import { Field, FieldError, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";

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
      <RegionSelect
        control={control}
        name="country"
        label="Country"
        options={CountryData}
        pinned={["CAN", "USA"]}
        onChange={() => setValue("province", "", { shouldValidate: true })}
      />
      {watchCountry === "CAN" && (
        <RegionSelect
          control={control}
          name="province"
          label="Province"
          options={ProvinceData}
        />
      )}
      {watchCountry === "USA" && (
        <RegionSelect
          control={control}
          name="province"
          label="State"
          options={StateData}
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
