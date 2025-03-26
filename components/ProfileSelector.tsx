import React from "react";
import { useFormContext } from "react-hook-form";

interface ProfileSelectorProps {
  profiles: string[];
  selectedProfile: string;
  onSelectProfile: (profileName: string) => void;
  label: string;
  profileType: "provider" | "location";
}

export default function ProfileSelector({
  profiles,
  selectedProfile,
  onSelectProfile,
  label,
  profileType,
}: ProfileSelectorProps) {
  const { register } = useFormContext();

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
          {profiles.map((name) => (
            <option key={name} value={name}>
              {name}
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
          {...register("profileName", {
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
          {...register("isDefault")}
        />
      </div>
    </div>
  );
}
