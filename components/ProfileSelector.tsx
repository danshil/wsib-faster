import type { Provider, Location, ProfileMap } from "@/assets/types";
import { useFormContext } from "react-hook-form";
import { Input } from "./ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Checkbox } from "./ui/checkbox";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form";

interface ProfileSelectorProviderProps {
  profileType: "provider";
  profiles: ProfileMap<Provider>;
  selectedProfile?: string;
  onSelectProfile: (profile: string) => void;
  label: string;
}

interface ProfileSelectorLocationProps {
  profileType: "location";
  profiles: ProfileMap<Location>;
  selectedProfile?: string;
  onSelectProfile: (profile: string) => void;
  label: string;
}

export default function ProfileSelector({
  profiles,
  selectedProfile,
  onSelectProfile,
  label,
}: ProfileSelectorProviderProps | ProfileSelectorLocationProps) {
  const { control } = useFormContext();

  return (
    <>
      <FormItem>
        <FormLabel>Select {label}</FormLabel>
        <Select
          onValueChange={(value) => {
            onSelectProfile(value === "__new__" ? "" : value);
          }}
          value={selectedProfile ?? "__new__"}
        >
          <FormControl>
            <SelectTrigger>
              <SelectValue placeholder={`Select a ${label.toLowerCase()}`} />
            </SelectTrigger>
          </FormControl>
          <SelectContent>
            <SelectItem value="__new__">Create New</SelectItem>
            {Object.values(profiles).map((profile) => (
              <SelectItem key={profile.profileName} value={profile.profileName}>
                {profile.profileName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormItem>
      <FormField
        control={control}
        name="profileName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Profile Name</FormLabel>
            <FormControl>
              <Input
                placeholder={`Enter a unique name for this profile`}
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="isDefault"
        render={({ field }) => (
          <FormItem>
            <FormControl>
              <Checkbox
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </FormControl>
            <FormLabel>Set as Default</FormLabel>
          </FormItem>
        )}
      />
    </>
  );
}
