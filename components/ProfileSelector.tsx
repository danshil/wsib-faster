import React, { JSX } from "react";
import { useFormContext } from "react-hook-form";
import type { Provider, Location, ProfileMap } from "@/assets/types";

interface ProfileSelectorProviderProps {
  profileType: "provider";
  profiles: ProfileMap<Provider>;
  selectedProfile: string;
  onSelectProfile: (profile: string) => void;
  label: string;
}

interface ProfileSelectorLocationProps {
  profileType: "location";
  profiles: ProfileMap<Location>;
  selectedProfile: string;
  onSelectProfile: (profile: string) => void;
  label: string;
}

export default function ProfileSelector({
  profileType,
  profiles,
  selectedProfile,
  onSelectProfile,
  label,
}: ProfileSelectorProviderProps | ProfileSelectorLocationProps) {
  const { register } = useFormContext();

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
