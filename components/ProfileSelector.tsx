import React from "react";
import { useFormContext } from "react-hook-form";

interface ProfileSelectorProps {
  profiles: string[];
  selectedProfile: string;
  onSelectProfile: (profileName: string) => void;
  label: string;
}

export default function ProfileSelector({
  profiles,
  selectedProfile,
  onSelectProfile,
  label,
}: ProfileSelectorProps) {
  const { setValue, register } = useFormContext();

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onSelectProfile(e.target.value);
  };

  return (
    <div className="profile-selector">
      <div className="select-container">
        <label htmlFor={`${label.toLowerCase()}Select`}>Select {label}:</label>
        <select
          id={`${label.toLowerCase()}Select`}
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
        <label htmlFor={`${label.toLowerCase()}NameInput`}>Profile Name:</label>
        <input
          type="text"
          id={`${label.toLowerCase()}NameInput`}
          placeholder={`Enter ${label.toLowerCase()} name`}
          {...register("profileName")}
        />
      </div>
    </div>
  );
}
