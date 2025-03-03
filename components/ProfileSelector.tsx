import React from "react";

interface ProfileSelectorProps {
  profiles: string[];
  selectedProfile: string;
  onSelectProfile: (profileName: string) => void;
  profileNameInput: string;
  onProfileNameChange: (name: string) => void;
  label: string;
}

export default function ProfileSelector({
  profiles,
  selectedProfile,
  onSelectProfile,
  profileNameInput,
  onProfileNameChange,
  label,
}: ProfileSelectorProps) {
  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onSelectProfile(e.target.value);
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
          value={profileNameInput}
          onChange={handleNameInputChange}
          placeholder={`Enter ${label.toLowerCase()} name`}
        />
      </div>
    </div>
  );
}
