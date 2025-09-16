import { useFormContext } from "react-hook-form";
import { Provider, DesignationOptions } from "@/assets/types";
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

export default function ProviderFields() {
  const { control, watch } = useFormContext<Provider>();
  const watchDesignation = watch("designation");

  return (
    <>
      <FormField
        control={control}
        name="providerName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Provider Name</FormLabel>
            <FormControl>
              <Input placeholder="Enter a provider name" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="designation"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Designation</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select a designation" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value=" ">&#8203;</SelectItem>
                {Object.entries(DesignationOptions).map(([key, value]) => (
                  <SelectItem key={key} value={key}>
                    {value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      {watchDesignation === "Other" && (
        <FormField
          control={control}
          name="otherDesignation"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Other Designation</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
      <FormField
        control={control}
        name="invoiceNum"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Invoice Number</FormLabel>
            <FormControl>
              <Input
                type="text"
                inputMode="numeric"
                placeholder="e.g., 123456789"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="hstNumber"
        render={({ field }) => (
          <FormItem>
            <FormLabel>HST Number</FormLabel>
            <FormControl>
              <Input placeholder="e.g., 123456789RT1234" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}
