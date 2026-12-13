import toCapitalize from "@/utils/toCapitalize";
import { Controller } from "react-hook-form";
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

interface ProfileSelectorProps {
  /** Lower-case noun used for ids and labels, e.g. "provider". */
  profileType: string;
  /** Only the names are needed here, so accept anything that has one. */
  profiles: { profileName: string }[];
  selectedProfile?: string;
  onSelectProfile: (profile?: string) => void;
}

export default function ProfileSelector({
  profileType,
  profiles,
  selectedProfile,
  onSelectProfile,
}: ProfileSelectorProps) {
  const label = toCapitalize(profileType);

  return (
    <>
      <Field orientation={"horizontal"}>
        <FieldLabel
          htmlFor={profileType + "ProfileSelector"}
          className="min-w-1/4"
        >
          Select {label}
        </FieldLabel>
        <Select
          name={profileType + "ProfileSelector"}
          onValueChange={(value) => {
            onSelectProfile(value === "__new__" ? undefined : value);
          }}
          value={selectedProfile ?? "__new__"}
        >
          <SelectTrigger
            id={profileType + "ProfileSelector"}
            className="w-full text-base"
          >
            <SelectValue placeholder={`Select a ${label.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__new__">Create New</SelectItem>
            {profiles.map((profile) => (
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
