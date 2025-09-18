import { useFormContext, useWatch } from "react-hook-form";
import { Location, ProvinceData, StateData, CountryData } from "@/assets/types";
import { Combobox } from "./ui/combobox";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form";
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
  const watchCountry = useWatch({ name: "country" });

  return (
    <div>
      <FormField
        control={control}
        name="streetAddress"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Street Address</FormLabel>
            <FormControl>
              <Input {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="city"
        render={({ field }) => (
          <FormItem>
            <FormLabel>City</FormLabel>
            <FormControl>
              <Input {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="postalCode"
        render={({ field }) => (
          <FormItem>
            <FormLabel>
              {watchCountry === "USA" ? "Zip Code" : "Poastal Code"}
            </FormLabel>
            <FormControl>
              <Input {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="country"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Country</FormLabel>
            <FormControl>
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
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      {watchCountry === "CAN" && (
        <FormField
          control={control}
          name="province"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Province</FormLabel>
              <Select
                onValueChange={(value) => {
                  field.onChange(value === "__none__" ? "" : value);
                  // setValue("province", "", { shouldValidate: true });
                }}
                value={field.value ?? "__none__"}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a province" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="__none__">&#8203;</SelectItem>
                  {Object.entries(ProvinceData).map(([code, name]) => (
                    <SelectItem key={code} value={code}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
      {watchCountry === "USA" && (
        <FormField
          control={control}
          name="province"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>State</FormLabel>
              <FormControl>
                <Combobox
                  options={[
                    { value: "__none__", label: "(None)" },
                    ...Object.entries(StateData).map(([code, name]) => ({
                      value: code,
                      label: name,
                    })),
                  ]}
                  value={field.value ?? "__none__"}
                  onChange={(value) => {
                    field.onChange(value === "__none__" ? "" : value);
                  }}
                  placeholder="Select a state"
                  searchPlaceholder="Search states..."
                  emptyText="No state found."
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
      <FormField
        control={control}
        name="phoneNumber"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Phone Number</FormLabel>
            <FormControl>
              <Input type="tel" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="faxNumber"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Fax Number</FormLabel>
            <FormControl>
              <Input type="tel" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
