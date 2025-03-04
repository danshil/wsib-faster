import React, { useState, useEffect } from "react";
import { Provider, designation } from "@/assets/types";
import ProfileSelector from "./ProfileSelector";
import { useForm, FormProvider } from "react-hook-form";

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
});

const ProviderProfiles: React.FC<ProviderProfilesProps> = ({
  savedProviders,
  updateProviders,
  defaultProvider,
}) => {
  const [selectedProviderName, setSelectedProviderName] = useState<string>("");
  const [providerNameInput, setProviderNameInput] = useState("");
  const [providerStatus, setProviderStatus] = useState("");

  const methods = useForm<Provider>({
    defaultValues: defaultProvider ?? createDefaultProvider(),
  });

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = methods;

  const handleProviderSelect = (selectedName: string) => {
    setSelectedProviderName(selectedName);

    if (selectedName && savedProviders[selectedName]) {
      reset(savedProviders[selectedName]);
      setProviderNameInput(selectedName);
    } else {
      reset(createDefaultProvider());
      setProviderNameInput("");
    }

    setProviderStatus("");
  };

  useEffect(() => {
    if (selectedProviderName && savedProviders[selectedProviderName]) {
      reset(savedProviders[selectedProviderName]);
      setProviderNameInput(selectedProviderName);
    }
  }, [selectedProviderName, savedProviders, reset]);

  const saveProvider = async (data: Provider) => {
    const profileName = data.profileName;

    if (!profileName || !profileName.trim()) {
      setProviderStatus("Please enter a name for this provider profile");
      return;
    }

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

      updatedProviders[profileName] = { ...data };

      const success = await updateProviders(updatedProviders);

      if (success) {
        setSelectedProviderName(profileName);
        setProviderStatus(`Provider "${profileName}" saved successfully!`);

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
        `Are you sure you want to delete the provider "${selectedProviderName}"?`,
      )
    ) {
      try {
        const { [selectedProviderName]: _, ...remainingProviders } =
          savedProviders;

        const success = await updateProviders(remainingProviders);

        if (success) {
          setSelectedProviderName("");
          setProviderNameInput("");

          reset(createDefaultProvider());

          setProviderStatus(
            `Provider "${selectedProviderName}" deleted successfully!`,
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

  return (
    <section className="settings-section">
      <h2>Provider Profiles</h2>

      <FormProvider {...methods}>
        <ProfileSelector
          profiles={Object.keys(savedProviders)}
          selectedProfile={selectedProviderName}
          onSelectProfile={handleProviderSelect}
          label="Provider"
        />

        {providerStatus && (
          <div className="status-message">{providerStatus}</div>
        )}

        <form onSubmit={onSubmit} className="form-content">
          <div className="form-group">
            <label htmlFor="providerName">Provider Name:</label>
            <input
              type="text"
              id="providerName"
              {...register("providerName")}
            />
          </div>

          <div className="form-group">
            <label htmlFor="designation">Designation:</label>
            <select id="designation" {...register("designation")}>
              <option value="" disabled>
                Select a designation
              </option>
              {Object.entries(designation).map(([key, value]) => (
                <option key={key} value={key}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="invoiceNumber">Invoice Number:</label>
            <input type="text" id="invoiceNumber" {...register("invoiceNum")} />
          </div>

          <div className="form-group">
            <label htmlFor="hstNumber">HST Number:</label>
            <input type="text" id="hstNumber" {...register("hstNumber")} />
          </div>

          <div className="form-group">
            <label htmlFor="isDefault">Set as Default:</label>
            <input type="checkbox" id="isDefault" {...register("isDefault")} />
          </div>

          <div className="profile-actions">
            <button type="submit">Save Provider</button>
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
    </section>
  );
};

export default ProviderProfiles;
