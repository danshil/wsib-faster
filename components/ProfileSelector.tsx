import React from "react";
import { useFormContext } from "react-hook-form";
import type { Provider, Location, ProfileMap } from "@/assets/types";

interface ProfileSelectorProps<T extends Provider | Location> {
  profiles: ProfileMap<T>;
  selectedProfile: string;
  onSelectProfile: (profile: string) => void;
  label: string;
  profileType: "provider" | "location";
}

export default function ProfileSelector<T extends Provider | Location>({
  profiles,
  selectedProfile,
  onSelectProfile,
  label,
  profileType,
}: ProfileSelectorProps<T>) {
  const { register } = useFormContext<T>();

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onSelectProfile(e.target.value);
  };

  return (
    <div>
      <div>
        <label htmlFor={`${profileType}Select`}>Select {label}:</label>
        <select
          id={`${profileType}Select`}
          value={selectedProfile}
          onChange={handleSelectChange}
        >
          <option value="">Create New</option>
          {Object.values(profiles).map((profile) => (
            <option key={profile.profileName} value={profile.profileName}>
              {profile.profileName}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${profileType}NameInput`}>Profile Name:</label>
        <input
          type="text"
          id={`${profileType}NameInput`}
          placeholder={`Enter ${label.toLowerCase()} name`}
          {...register("profileName")}
        />
      </div>

      <div>
        <label htmlFor={`${profileType}IsDefault`}>Set as Default:</label>
        <input
          type="checkbox"
          id={`${profileType}IsDefault`}
          {...register("isDefault")}
        />
      </div>
    </div>
  );
}
