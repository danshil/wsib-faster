import React, { useState, useEffect } from "react";
import {
  Location,
  provinceData,
  countryData,
  CountryCode,
  ProvinceCode,
} from "@/assets/types";
import ProfileSelector from "./ProfileSelector";
import { useForm, FormProvider } from "react-hook-form";

interface LocationProfilesProps {
  savedLocations: Record<string, Location>;
  updateLocations: (locations: Record<string, Location>) => Promise<boolean>;
  defaultLocation: Location | undefined;
}

const createDefaultLocation = (): Location => ({
  id: crypto.randomUUID(),
  profileName: "",
  streetAddress: "",
  city: "",
  country: "CAN",
  province: "ON",
  postalCode: "",
  phoneNumber: "",
  faxNumber: "",
  isDefault: false,
});

const LocationProfiles: React.FC<LocationProfilesProps> = ({
  savedLocations,
  updateLocations,
  defaultLocation,
}) => {
  const [selectedLocationName, setSelectedLocationName] = useState<string>("");
  const [locationNameInput, setLocationNameInput] = useState("");
  const [locationStatus, setLocationStatus] = useState("");

  const methods = useForm<Location>({
    defaultValues: defaultLocation ?? createDefaultLocation(),
  });

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = methods;

  const handleLocationSelect = (selectedName: string) => {
    setSelectedLocationName(selectedName);

    if (selectedName && savedLocations[selectedName]) {
      reset(savedLocations[selectedName]);
      setLocationNameInput(selectedName);
    } else {
      reset(createDefaultLocation());
      setLocationNameInput("");
    }

    setLocationStatus("");
  };

  useEffect(() => {
    if (selectedLocationName && savedLocations[selectedLocationName]) {
      reset(savedLocations[selectedLocationName]);
      setLocationNameInput(selectedLocationName);
    }
  }, [selectedLocationName, savedLocations, reset]);

  const saveLocation = async (data: Location) => {
    const profileName = data.profileName;
    if (!profileName || !profileName.trim()) {
      setLocationStatus("Please enter a name for this location profile");
      return;
    }

    try {
      const updatedLocations: Record<string, Location> = { ...savedLocations };

      if (data.isDefault) {
        for (const key in updatedLocations) {
          updatedLocations[key] = {
            ...updatedLocations[key],
            isDefault: false,
          };
        }
      }

      updatedLocations[profileName] = { ...data };

      const success = await updateLocations(updatedLocations);

      if (success) {
        setSelectedLocationName(profileName);
        setLocationStatus(`Location "${profileName}" saved successfully!`);

        setTimeout(() => setLocationStatus(""), 3000);
      } else {
        setLocationStatus("Failed to save location profile");
      }
    } catch (error) {
      console.error("Error saving location:", error);
      setLocationStatus("Failed to save location profile");
    }
  };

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
        const { [selectedLocationName]: _, ...remainingLocations } =
          savedLocations;

        const success = await updateLocations(remainingLocations);

        if (success) {
          setSelectedLocationName("");
          setLocationNameInput("");

          reset(createDefaultLocation());

          setLocationStatus(
            `Location "${selectedLocationName}" deleted successfully!`,
          );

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

  const onSubmit = handleSubmit(saveLocation);

  return (
    <section className="settings-section">
      <h2>Location Profiles</h2>
      <FormProvider {...methods}>
        <ProfileSelector
          profiles={Object.keys(savedLocations)}
          selectedProfile={selectedLocationName}
          onSelectProfile={handleLocationSelect}
          label="Location"
        />
        {locationStatus && (
          <div className="status-message">{locationStatus}</div>
        )}
        <form onSubmit={onSubmit} className="form=content">
          <div className="form-group">
            <label htmlFor="streetAddress">Street Address:</label>
            <input
              type="text"
              id="streetAddress"
              {...register("streetAddress")}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="city">City:</label>
              <input type="text" id="city" {...register("city")} />
            </div>

            <div className="form-group">
              <label htmlFor="postalCode">Postal Code:</label>
              <input type="text" id="postalCode" {...register("postalCode")} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="country">Country:</label>
              <select id="country" {...register("country")}>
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

            <div className="form-group">
              <label htmlFor="province">Province/State:</label>
              <select id="province" {...register("province")}>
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
              <input type="tel" id="phoneNumber" {...register("phoneNumber")} />
            </div>

            <div className="form-group">
              <label htmlFor="faxNumber">Fax Number:</label>
              <input type="tel" id="faxNumber" {...register("faxNumber")} />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="isDefault">Set as Default:</label>
            <input type="checkbox" id="isDefault" {...register("isDefault")} />
          </div>

          <div className="profile-actions">
            <button type="submit">Save Location</button>
            <button
              type="button"
              onClick={deleteLocation}
              disabled={!selectedLocationName}
              className="delete-button"
            >
              Delete Location
            </button>
          </div>
        </form>
      </FormProvider>
    </section>
  );
};

export default LocationProfiles;
