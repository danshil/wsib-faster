import React from "react";
import { useFormContext, Path } from "react-hook-form";
import { Provider, Location } from "@/assets/types";

interface ProfileSelectorProps<T extends Provider | Location> {
  profiles: T[];
  selectedProfile: string;
  onSelectProfile: (profileId: string) => void;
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
  const {
    register,
    formState: { errors },
  } = useFormContext<T>();

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onSelectProfile(e.target.value);
  };

  return (
    <div className="profile-selector">
      <div className="select-container">
        <label htmlFor={`${profileType}Select`}>Select {label}:</label>
        <select
          id={`${profileType}Select`}
          value={selectedProfile}
          onChange={handleSelectChange}
        >
          <option value="">Create New</option>
          {profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.profileName}
            </option>
          ))}
        </select>
      </div>

      <div className="profile-name-input">
        <label htmlFor={`${profileType}NameInput`}>Profile Name:</label>
        <input
          type="text"
          id={`${profileType}NameInput`}
          placeholder={`Enter ${label.toLowerCase()} name`}
          {...register("profileName" as Path<T>, {
            required: "Profile name is required",
          })}
        />
        {/* Error display can be moved near the input if desired */}
      </div>

      <div className="form-group">
        <label htmlFor={`${profileType}IsDefault`}>Set as Default:</label>
        <input
          type="checkbox"
          id={`${profileType}IsDefault`}
          {...register("isDefault" as Path<T>)}
        />
      </div>
    </div>
  );
}
