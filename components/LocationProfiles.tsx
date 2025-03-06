import React, { useState, useEffect } from "react";
import { provinceData, stateData, countryData, Location } from "@/assets/types";
import ProfileSelector from "./ProfileSelector";
import { useForm, FormProvider, SubmitHandler } from "react-hook-form";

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
  province: "",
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
  const [locationStatus, setLocationStatus] = useState("");

  const methods = useForm<Location>({
    defaultValues: defaultLocation ?? createDefaultLocation(),
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = methods;

  const handleLocationSelect = async (selectedName: string) => {
    setSelectedLocationName(selectedName);

    try {
      await browser.storage.session.set({ lastLocation: selectedName });
    } catch (error) {
      console.error("Error setting last selected profile:", error);
    }

    if (selectedName && savedLocations[selectedName]) {
      reset(savedLocations[selectedName]);
    } else {
      reset(createDefaultLocation());
    }

    setLocationStatus("");
  };

  const handleProfileNameChange = (profileName: string) => {
    setValue("profileName", profileName);
  };

  useEffect(() => {
    if (selectedLocationName && savedLocations[selectedLocationName]) {
      reset(savedLocations[selectedLocationName]);
    } else if (!selectedLocationName) {
      reset(createDefaultLocation());
    }
  }, [selectedLocationName, savedLocations, reset]);

  const saveLocation: SubmitHandler<Location> = async (data) => {
    const oldProfileName = selectedLocationName;
    const newProfileName = data.profileName;

    try {
      const updatedLocations = {
        ...savedLocations,
      };

      if (data.isDefault) {
        for (const key in updatedLocations) {
          updatedLocations[key] = {
            ...updatedLocations[key],
            isDefault: false,
          };
        }
      }

      if (oldProfileName && oldProfileName !== newProfileName) {
        delete updatedLocations[oldProfileName];
        updatedLocations[newProfileName] = { ...data };
        setSelectedLocationName(newProfileName);
      } else {
        updatedLocations[newProfileName] = { ...data };
      }

      const success = await updateLocations(updatedLocations);

      if (success) {
        setLocationStatus(`Location "${newProfileName}" saved successfully!`);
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
        setLocationStatus("Failed to save location profile");
      }
    }
  };

  const onSubmit = handleSubmit(saveLocation);

  const [watchCountry, watchProfileName] = watch(["country", "profileName"]);

  return (
    <section className="settings-section">
      <h2>Location Profiles</h2>
      <FormProvider {...methods}>
        <ProfileSelector
          profiles={Object.keys(savedLocations)}
          selectedProfile={selectedLocationName}
          onSelectProfile={handleLocationSelect}
          onProfileNameChange={handleProfileNameChange}
          label="Location"
        />
        <form onSubmit={onSubmit} className="form=content">
          <div className="form-group">
            <label htmlFor="streetAddress">Street Address:</label>
            <input
              type="text"
              id="streetAddress"
              {...register("streetAddress")}
            />
            {errors.streetAddress && (
              <p className="error-message">{errors.streetAddress.message}</p>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="city">City:</label>
              <input type="text" id="city" {...register("city")} />
              {errors.city && (
                <p className="error-message">{errors.city.message}</p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="postalCode">Postal Code:</label>
              <input type="text" id="postalCode" {...register("postalCode")} />
              {errors.postalCode && (
                <p className="error-message">{errors.postalCode.message}</p>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="country">Country:</label>
              <select
                id="country"
                {...register("country", {
                  onChange: (e) => {
                    setValue("province", "");
                  },
                })}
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
              {errors.country && (
                <p className="error-message">{errors.country.message}</p>
              )}
            </div>

            {watchCountry === "CAN" && (
              <div className="form-group">
                <label htmlFor="province">Province:</label>
                <select id="province" {...register("province")}>
                  <option value="" disabled>
                    Select a province
                  </option>
                  {Object.entries(provinceData).map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
                {errors.province && (
                  <p className="error-message">{errors.province.message}</p>
                )}
              </div>
            )}

            {watchCountry === "USA" && (
              <div className="form-group">
                <label htmlFor="state">State:</label>
                <select id="state" {...register("province")}>
                  <option value="" disabled>
                    Select a state
                  </option>
                  {Object.entries(stateData).map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
                {errors.province && (
                  <p className="error-message">{errors.province.message}</p>
                )}
              </div>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="phoneNumber">Phone Number:</label>
              <input
                type="tel"
                id="phoneNumber"
                {...register("phoneNumber", {})}
              />
              {errors.phoneNumber && (
                <p className="error-message">{errors.phoneNumber.message}</p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="faxNumber">Fax Number:</label>
              <input type="tel" id="faxNumber" {...register("faxNumber", {})} />
              {errors.faxNumber && (
                <p className="error-message">{errors.faxNumber.message}</p>
              )}
            </div>
          </div>

          <div className="profile-actions">
            <button type="submit" disabled={isSubmitting}>
              {watchProfileName ? `Update Location` : `Save Location`}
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
        </form>
      </FormProvider>
      {locationStatus && <div className="status-message">{locationStatus}</div>}
    </section>
  );
};

export default LocationProfiles;
