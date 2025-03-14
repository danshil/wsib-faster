import React, { useState, useEffect } from "react";
import { Provider, designationOptions } from "@/assets/types";
import ProfileSelector from "./ProfileSelector";
import { useForm, FormProvider, SubmitHandler } from "react-hook-form";

interface ProviderProfilesProps {
  savedProviders: Record<string, Provider>;
  updateProviders: (providers: Record<string, Provider>) => Promise<boolean>;
  defaultProvider: Provider | undefined;
}

const createDefaultProvider = (): Provider => ({
  id: crypto.randomUUID(),
  profileName: "",
  providerName: "",
  designation: "",
  invoiceNum: "",
  hstNumber: "",
  isDefault: false,
  isSelected: false,
});

const ProviderProfiles: React.FC<ProviderProfilesProps> = ({
  savedProviders,
  updateProviders,
  defaultProvider,
}) => {
  const [selectedProviderName, setSelectedProviderName] = useState<string>("");
  const [providerStatus, setProviderStatus] = useState("");

  const methods = useForm<Provider>({
    defaultValues: defaultProvider ?? createDefaultProvider(),
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = methods;

  const handleProfileSelect = async (selectedName: string) => {
    setSelectedProviderName(selectedName);

    try {
      await browser.storage.session.set({ lastProvider: selectedName });
    } catch (error) {
      console.error("Error setting last selected profile:", error);
    }

    if (selectedName && savedProviders[selectedName]) {
      reset(savedProviders[selectedName]);
    } else {
      reset(createDefaultProvider());
    }

    setProviderStatus("");
  };

  const handleProfileNameChange = (profileName: string) => {
    setValue("profileName", profileName);
  };

  useEffect(() => {
    if (selectedProviderName && savedProviders[selectedProviderName]) {
      reset(savedProviders[selectedProviderName]);
    } else if (!selectedProviderName) {
      reset(createDefaultProvider());
    }
  }, [selectedProviderName, savedProviders, reset]);

  const saveProvider: SubmitHandler<Provider> = async (data) => {
    const oldProfileName = selectedProviderName;
    const newProfileName = data.profileName;

    try {
      const updatedProviders = {
        ...savedProviders,
      };

      if (data.isDefault) {
        for (const key in updatedProviders) {
          updatedProviders[key] = {
            ...updatedProviders[key],
            isDefault: false,
          };
        }
      }

      if (oldProfileName && oldProfileName !== newProfileName) {
        delete updatedProviders[oldProfileName];
        updatedProviders[newProfileName] = { ...data };
        setSelectedProviderName(newProfileName);
      } else {
        updatedProviders[newProfileName] = { ...data };
      }

      const success = await updateProviders(updatedProviders);

      if (success) {
        setProviderStatus(`Provider "${newProfileName}" saved successfully!`);
        setTimeout(() => setProviderStatus(""), 3000);
      } else {
        setProviderStatus("Failed to save provider profile");
      }
    } catch (error) {
      console.error("Error saving provider:", error);
      setProviderStatus("Failed to save provider profile");
    }
  };

  const deleteProvider = async () => {
    if (!selectedProviderName || !savedProviders[selectedProviderName]) {
      setProviderStatus("Please select a provider to delete");
      return;
    }

    if (
      window.confirm(
        `Are you sure you want to delete the provider "${selectedProviderName}"?`
      )
    ) {
      try {
        const { [selectedProviderName]: _, ...remainingProviders } =
          savedProviders;

        const success = await updateProviders(remainingProviders);

        if (success) {
          setSelectedProviderName("");
          reset(createDefaultProvider());

          setProviderStatus(
            `Provider "${selectedProviderName}" deleted successfully!`
          );

          setTimeout(() => setProviderStatus(""), 3000);
        } else {
          setProviderStatus("Failed to delete provider profile");
        }
      } catch (error) {
        console.error("Error deleting provider:", error);
        setProviderStatus("Failed to delete provider profile");
      }
    }
  };

  const onSubmit = handleSubmit(saveProvider);
  const [watchProviderName, watchProfileName] = watch([
    "designation",
    "profileName",
  ]);

  return (
    <section className="settings-section">
      <h2>Provider Profiles</h2>

      <FormProvider {...methods}>
        <ProfileSelector
          profiles={Object.keys(savedProviders)}
          selectedProfile={selectedProviderName}
          onSelectProfile={handleProfileSelect}
          onProfileNameChange={handleProfileNameChange}
          label="Provider"
        />

        <form onSubmit={onSubmit} className="form-content">
          <div className="form-group">
            <label htmlFor="providerName">Provider Name:</label>
            <input
              type="text"
              id="providerName"
              {...register("providerName", {
                required: "Provider name is required",
              })}
            />
            {errors.providerName && (
              <p className="error-message">{errors.providerName.message}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="designation">Designation:</label>
            <select id="designation" {...register("designation")}>
              <option value="" disabled>
                Select a designation
              </option>
              {Object.entries(designationOptions).map(([key, value]) => (
                <option key={key} value={key}>
                  {value}
                </option>
              ))}
            </select>
            {errors.designation && (
              <p className="error-message">{errors.designation.message}</p>
            )}
          </div>

          {watchProviderName === "Other" && (
            <div className="form-group">
              <label htmlFor="otherDesignation">if other,</label>
              <input id="otherDesignation" {...register("otherDesignation")} />
              {errors.designation && (
                <p className="error-message">{errors.designation.message}</p>
              )}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="invoiceNumber">Invoice Number:</label>
            <input
              type="text"
              inputMode="numeric"
              id="invoiceNumber"
              {...register("invoiceNum", {
                minLength: {
                  value: 9,
                  message: "Invoice must be nine digits",
                },
                maxLength: {
                  value: 9,
                  message: "Invoice must be nine digits",
                },
                pattern: {
                  value: /\d+/,
                  message: "Invoice can only contain numbers",
                },
              })}
            />
            {errors.invoiceNum && (
              <p className="error-message">{errors.invoiceNum.message}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="hstNumber">HST Number:</label>
            <input
              type="text"
              id="hstNumber"
              {...register("hstNumber", {
                pattern: {
                  value: /^\d{9}RT\d{4}$/,
                  message: "HST number must be in the format 123456789RT1234",
                },
              })}
            />
            {errors.hstNumber && (
              <p className="error-message">{errors.hstNumber.message}</p>
            )}
          </div>

          <div className="profile-actions">
            <button type="submit" disabled={isSubmitting}>
              {watchProfileName ? `Update Provider` : `Save Provider`}
            </button>
            <button
              type="button"
              onClick={deleteProvider}
              disabled={!selectedProviderName}
              className="delete-button"
            >
              Delete Provider
            </button>
          </div>
        </form>
      </FormProvider>
      {providerStatus && <div className="status-message">{providerStatus}</div>}
    </section>
  );
};

export default ProviderProfiles;
