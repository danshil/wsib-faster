import { useFormContext } from "react-hook-form";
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
  const { control, watch, setValue } = useFormContext<Location>();
  const watchCountry = watch("country");

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <FormField
        control={control}
        name="streetAddress"
        render={({ field }) => (
          <FormItem className="md:col-span-2">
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
            <FormLabel>Postal/Zip Code</FormLabel>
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
          <FormItem className="flex flex-col">
            <FormLabel>Country</FormLabel>
            <FormControl>
              <Combobox
                options={[
                  { value: "", label: "(None)" },
                  ...Object.entries(CountryData).map(([code, name]) => ({
                    value: code,
                    label: name,
                  })),
                ]}
                value={field.value}
                onChange={(value) => {
                  field.onChange(value);
                  setValue("province", undefined, { shouldValidate: true });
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
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a province" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value=" ">&#8203;</SelectItem>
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
                    { value: " ", label: "(None)" },
                    ...Object.entries(StateData).map(([code, name]) => ({
                      value: code,
                      label: name,
                    })),
                  ]}
                  value={field.value}
                  onChange={field.onChange}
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
