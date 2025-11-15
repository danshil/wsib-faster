import { Controller } from "react-hook-form";
import type { Provider, Location, ProfileMap } from "@/assets/types";
import { Input } from "./ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Checkbox } from "./ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "./ui/field";

interface ProfileSelectorProviderProps {
  profileType: "provider";
  profiles: ProfileMap<Provider>;
  selectedProfile?: string;
  onSelectProfile: (profile?: string) => void;
  label: string;
}

interface ProfileSelectorLocationProps {
  profileType: "location";
  profiles: ProfileMap<Location>;
  selectedProfile?: string;
  onSelectProfile: (profile?: string) => void;
  label: string;
}

export default function ProfileSelector({
  profiles,
  selectedProfile,
  onSelectProfile,
  label,
}: ProfileSelectorProviderProps | ProfileSelectorLocationProps) {
  return (
    <div>
      <Field>
        <FieldLabel>Select {label}</FieldLabel>
        <Select
          onValueChange={(value) => {
            onSelectProfile(value === "__new__" ? undefined : value);
          }}
          value={selectedProfile ?? "__new__"}
        >
          <SelectTrigger>
            <SelectValue placeholder={`Select a ${label.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__new__">Create New</SelectItem>
            {Object.values(profiles).map((profile) => (
              <SelectItem key={profile.profileName} value={profile.profileName}>
                {profile.profileName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Controller
        name="profileName"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name}>Profile Name</FieldLabel>
            <Input
              {...field}
              id={field.name}
              aria-invalid={fieldState.invalid}
              placeholder={`Enter a unique name for this profile`}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="isDefault"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldGroup data-slot="checkbox-group">
              <FieldLabel htmlFor={field.name}>Set as default</FieldLabel>
              <Checkbox
                checked={field.value}
                onCheckedChange={field.onChange}
                id={field.name}
                aria-invalid={fieldState.invalid}
              />
            </FieldGroup>
          </Field>
        )}
      />
    </div>
  );
}
