import React, { useState } from "react";
import { Provider, designation } from "@/assets/types";
import ProfileSelector from "./ProfileSelector";

interface ProviderProfilesProps {
  savedProviders: Record<string, Provider>;
  updateProviders: (providers: Record<string, Provider>) => Promise<boolean>;
}

const ProviderProfiles: React.FC<ProviderProfilesProps> = ({
  savedProviders,
  updateProviders,
}) => {
  // State for the currently selected provider
  const [selectedProviderName, setSelectedProviderName] = useState<string>("");
  const [providerNameInput, setProviderNameInput] = useState("");
  const [providerStatus, setProviderStatus] = useState("");

  // Current provider being edited
  const [provider, setProvider] = useState<Provider>({
    id: crypto.randomUUID(),
    name: "",
    designation: "",
    invoiceNum: "",
    hstNumber: "",
  });

  // Handler for provider form changes
  const handleProviderChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setProvider((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  };

  // Handler for provider selection from dropdown
  const handleProviderSelect = (selectedName: string) => {
    setSelectedProviderName(selectedName);

    if (selectedName && savedProviders[selectedName]) {
      setProvider(savedProviders[selectedName]);
      setProviderNameInput(selectedName);
    } else {
      // Reset form if "Create New" is selected
      setProvider({
        id: crypto.randomUUID(),
        name: "",
        designation: "",
        invoiceNum: "",
        hstNumber: "",
      });
      setProviderNameInput("");
    }

    setProviderStatus("");
  };

  // Save current provider
  const saveProvider = async () => {
    if (!providerNameInput.trim()) {
      setProviderStatus("Please enter a name for this provider profile");
      return;
    }

    try {
      // Create updated savedProviders object
      const updatedProviders = {
        ...savedProviders,
        [providerNameInput]: provider,
      };

      // Save to storage via parent component
      const success = await updateProviders(updatedProviders);

      if (success) {
        setSelectedProviderName(providerNameInput);
        setProviderStatus(
          `Provider "${providerNameInput}" saved successfully!`,
        );

        // Clear status after 3 seconds
        setTimeout(() => setProviderStatus(""), 3000);
      } else {
        setProviderStatus("Failed to save provider profile");
      }
    } catch (error) {
      console.error("Error saving provider:", error);
      setProviderStatus("Failed to save provider profile");
    }
  };

  // Delete selected provider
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
        // Create a copy of savedProviders without the selected one
        const { [selectedProviderName]: _, ...remainingProviders } =
          savedProviders;

        // Save updated providers to storage via parent component
        const success = await updateProviders(remainingProviders);

        if (success) {
          setSelectedProviderName("");
          setProviderNameInput("");

          // Reset form
          setProvider({
            id: crypto.randomUUID(),
            name: "",
            designation: "",
            invoiceNum: "",
            hstNumber: "",
          });

          setProviderStatus(
            `Provider "${selectedProviderName}" deleted successfully!`,
          );

          // Clear status after 3 seconds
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

  return (
    <section className="settings-section">
      <h2>Provider Profiles</h2>

      <ProfileSelector
        profiles={Object.keys(savedProviders)}
        selectedProfile={selectedProviderName}
        onSelectProfile={handleProviderSelect}
        profileNameInput={providerNameInput}
        onProfileNameChange={setProviderNameInput}
        label="Provider"
      />

      {providerStatus && <div className="status-message">{providerStatus}</div>}

      <div className="form-content">
        <div className="form-group">
          <label htmlFor="providerName">Provider Name:</label>
          <input
            type="text"
            id="providerName"
            name="name"
            value={provider.name}
            onChange={handleProviderChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="designation">Designation:</label>
          <select
            id="designation"
            name="designation"
            value={provider.designation}
            onChange={handleProviderChange}
          >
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
          <input
            type="text"
            id="invoiceNumber"
            name="invoiceNum"
            value={provider.invoiceNum}
            onChange={handleProviderChange}
            placeholder="e.g., INV-001"
          />
        </div>

        <div className="form-group">
          <label htmlFor="hstNumber">HST Number:</label>
          <input
            type="text"
            id="hstNumber"
            name="hstNumber"
            value={provider.hstNumber}
            onChange={handleProviderChange}
            placeholder="e.g., 123456789RT0001"
          />
        </div>
      </div>

      <div className="profile-actions">
        <button type="button" onClick={saveProvider}>
          Save Provider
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
    </section>
  );
};

export default ProviderProfiles;
