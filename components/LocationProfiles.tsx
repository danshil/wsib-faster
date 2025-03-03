import React, { useState } from "react";
import {
  Location,
  provinceData,
  countryData,
  CountryCode,
  ProvinceCode,
} from "@/assets/types";
import ProfileSelector from "./ProfileSelector";

interface LocationProfilesProps {
  savedLocations: Record<string, Location>;
  updateLocations: (locations: Record<string, Location>) => Promise<boolean>;
}

const LocationProfiles: React.FC<LocationProfilesProps> = ({
  savedLocations,
  updateLocations,
}) => {
  // State for the currently selected location
  const [selectedLocationName, setSelectedLocationName] = useState<string>("");
  const [locationNameInput, setLocationNameInput] = useState("");
  const [locationStatus, setLocationStatus] = useState("");

  // Current location being edited
  const [location, setLocation] = useState<Location>({
    id: crypto.randomUUID(),
    streetAddress: "",
    city: "",
    country: "CAN",
    province: "ON",
    postalCode: "",
    phoneNumber: "",
    faxNumber: "",
  });

  // Handler for location form changes
  const handleLocationChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    if (name === "country") {
      const newCountry = value as CountryCode;

      // Set province to null if newCountry is not CAN or USA
      setLocation((prevState) => ({
        ...prevState,
        country: newCountry,
        province:
          newCountry === "CAN" || newCountry === "USA"
            ? prevState.province
            : "",
      }));
    } else {
      setLocation((prevState) => ({
        ...prevState,
        [name]: value,
      }));
    }
  };

  // Handler for location selection from dropdown
  const handleLocationSelect = (selectedName: string) => {
    setSelectedLocationName(selectedName);

    if (selectedName && savedLocations[selectedName]) {
      setLocation(savedLocations[selectedName]);
      setLocationNameInput(selectedName);
    } else {
      // Reset form if "Create New" is selected
      setLocation({
        id: crypto.randomUUID(),
        streetAddress: "",
        city: "",
        country: "CAN",
        province: "ON",
        postalCode: "",
        phoneNumber: "",
        faxNumber: "",
      });
      setLocationNameInput("");
    }

    setLocationStatus("");
  };

  // Save current location
  const saveLocation = async () => {
    if (!locationNameInput.trim()) {
      setLocationStatus("Please enter a name for this location profile");
      return;
    }

    try {
      // Create updated savedLocations object
      const updatedLocations = {
        ...savedLocations,
        [locationNameInput]: location,
      };

      // Save to storage via parent component
      const success = await updateLocations(updatedLocations);

      if (success) {
        setSelectedLocationName(locationNameInput);
        setLocationStatus(
          `Location "${locationNameInput}" saved successfully!`,
        );

        // Clear status after 3 seconds
        setTimeout(() => setLocationStatus(""), 3000);
      } else {
        setLocationStatus("Failed to save location profile");
      }
    } catch (error) {
      console.error("Error saving location:", error);
      setLocationStatus("Failed to save location profile");
    }
  };

  // Delete selected location
  const deleteLocation = async () => {
    if (!selectedLocationName || !savedLocations[selectedLocationName]) {
      setLocationStatus("Please select a location to delete");
      return;
    }

    if (
      window.confirm(
        `Are you sure you want to delete the location "${selectedLocationName}"?`,
      )
    ) {
      try {
        // Create a copy of savedLocations without the selected one
        const { [selectedLocationName]: _, ...remainingLocations } =
          savedLocations;

        // Save updated locations to storage via parent component
        const success = await updateLocations(remainingLocations);

        if (success) {
          setSelectedLocationName("");
          setLocationNameInput("");

          // Reset form
          setLocation({
            id: crypto.randomUUID(),
            streetAddress: "",
            city: "",
            country: "CAN",
            province: "ON",
            postalCode: "",
            phoneNumber: "",
            faxNumber: "",
          });

          setLocationStatus(
            `Location "${selectedLocationName}" deleted successfully!`,
          );

          // Clear status after 3 seconds
          setTimeout(() => setLocationStatus(""), 3000);
        } else {
          setLocationStatus("Failed to delete location profile");
        }
      } catch (error) {
        console.error("Error deleting location:", error);
        setLocationStatus("Failed to delete location profile");
      }
    }
  };

  return (
    <section className="settings-section">
      <h2>Location Profiles</h2>

      <ProfileSelector
        profiles={Object.keys(savedLocations)}
        selectedProfile={selectedLocationName}
        onSelectProfile={handleLocationSelect}
        profileNameInput={locationNameInput}
        onProfileNameChange={setLocationNameInput}
        label="Location"
      />

      {locationStatus && <div className="status-message">{locationStatus}</div>}

      <div className="form-content">
        <div className="form-group">
          <label htmlFor="streetAddress">Street Address:</label>
          <input
            type="text"
            id="streetAddress"
            name="streetAddress"
            value={location.streetAddress}
            onChange={handleLocationChange}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="city">City:</label>
            <input
              type="text"
              id="city"
              name="city"
              value={location.city}
              onChange={handleLocationChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="postalCode">Postal Code:</label>
            <input
              type="text"
              id="postalCode"
              name="postalCode"
              value={location.postalCode}
              onChange={handleLocationChange}
              placeholder="e.g., A1A 1A1"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="country">Country:</label>
            <select
              id="country"
              name="country"
              value={location.country}
              onChange={handleLocationChange}
            >
              <option value="" disabled>
                Select a country
              </option>
              {Object.entries(countryData).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div
            className="form-group"
            style={{
              visibility:
                location.country === "CAN" || location.country === "USA"
                  ? "visible"
                  : "hidden",
            }}
          >
            <label htmlFor="province">Province/State:</label>
            <select
              id="province"
              name="province"
              value={location.province}
              onChange={handleLocationChange}
            >
              <option value="" disabled>
                Select a province/state
              </option>
              {Object.entries(provinceData).map(
                ([code, name]) =>
                  name && (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ),
              )}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="phoneNumber">Phone Number:</label>
            <input
              type="tel"
              id="phoneNumber"
              name="phoneNumber"
              value={location.phoneNumber}
              onChange={handleLocationChange}
              placeholder="e.g., (123) 456-7890"
            />
          </div>

          <div className="form-group">
            <label htmlFor="faxNumber">Fax Number:</label>
            <input
              type="tel"
              id="faxNumber"
              name="faxNumber"
              value={location.faxNumber}
              onChange={handleLocationChange}
              placeholder="e.g., (123) 456-7890"
            />
          </div>
        </div>
      </div>

      <div className="profile-actions">
        <button type="button" onClick={saveLocation}>
          Save Location
        </button>
        <button
          type="button"
          onClick={deleteLocation}
          disabled={!selectedLocationName}
          className="delete-button"
        >
          Delete Location
        </button>
      </div>
    </section>
  );
};

export default LocationProfiles;
