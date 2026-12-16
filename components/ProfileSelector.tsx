import toCapitalize from "@/utils/toCapitalize";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Field, FieldLabel } from "./ui/field";
import ProfileIdentityFields from "./ProfileIdentityFields";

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
      <ProfileIdentityFields profileType={profileType} />
    </>
  );
}
