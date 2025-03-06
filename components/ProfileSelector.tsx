import React from "react";
import { useFormContext } from "react-hook-form";

interface ProfileSelectorProps {
  profiles: string[];
  selectedProfile: string;
  onSelectProfile: (profileName: string) => void;
  onProfileNameChange: (profileName: string) => void;
  label: string;
}

export default function ProfileSelector({
  profiles,
  selectedProfile,
  onSelectProfile,
  onProfileNameChange,
  label,
}: ProfileSelectorProps) {
  const { register, setValue } = useFormContext();

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onSelectProfile(e.target.value);

    if (e.target.value === "") {
      setValue("profileName", "");
    }
  };

  const handleNameInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onProfileNameChange(e.target.value);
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
          {...register("profileName", {
            required: "Profile name is required",
          })}
          onChange={handleNameInputChange}
        />
      </div>

      <div className="form-group">
        <label htmlFor="isDefault">Set as Default:</label>
        <input type="checkbox" id="isDefault" {...register("isDefault")} />
      </div>
    </div>
  );
}
