import "@/assets/style.css";
import React, { useState, useEffect } from "react";

interface Provider {
  name: string;
  designation: "physician" | "nurse";
  hstNumber: number | undefined;
}

interface Location {
  streetAddress: string;
  postalCode: string;
  phoneNumber: string;
  faxNumber: string;
}

export default function SettingsPage() {
  const [provider, setProvider] = useState<Provider>({
    name: "",
    designation: "physician",
    hstNumber: undefined,
  });

  const [location, setLocation] = useState<Location>({
    streetAddress: "",
    postalCode: "",
    phoneNumber: "",
    faxNumber: "",
  });

  const designations = ["physician", "nurse"] as const;

  useEffect(() => {
    chrome.storage.local.get(["provider", "location"], (result) => {
      if (result.provider) {
        setProvider(result.provider as Provider);
      }
      if (result.location) {
        setLocation(result.location as Location);
      }
    });
  }, []);

  const handleProviderChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setProvider((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLocation((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    chrome.storage.local.set({ provider, location }, () => {
      console.log("Settings saved to storage (unencrypted).");
      alert("Settings saved (unencrypted)!");
    });
  };

  return (
    <div>
      <h1>Settings</h1>
      <form onSubmit={handleSubmit}>
        <h2>Provider Information</h2>
        <div>
          <label htmlFor="providerName">Provider Name:</label>
          <input
            type="text"
            id="providerName"
            name="name"
            value={provider.name}
            onChange={handleProviderChange}
          />
        </div>
        <div>
          <label htmlFor="designation">Designation:</label>
          <select
            id="designation"
            name="designation"
            value={provider.designation}
            onChange={handleProviderChange}
          >
            {designations.map((designation) => (
              <option key={designation} value={designation}>
                {designation}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="hstNumber">HST Number:</label>
          <input
            type="text"
            id="hstNumber"
            name="hstNumber"
            value={provider?.hstNumber}
            onChange={handleProviderChange}
          />
        </div>

        <h2>Location Information</h2>
        <div>
          <label htmlFor="streetAddress">Street Address:</label>
          <input
            type="text"
            id="streetAddress"
            name="streetAddress"
            value={location.streetAddress}
            onChange={handleLocationChange}
          />
        </div>
        <div>
          <label htmlFor="postalCode">Postal Code:</label>
          <input
            type="text"
            id="postalCode"
            name="postalCode"
            value={location.postalCode}
            onChange={handleLocationChange}
          />
        </div>
        <div>
          <label htmlFor="phoneNumber">Phone Number:</label>
          <input
            type="text"
            id="phoneNumber"
            name="phoneNumber"
            value={location.phoneNumber}
            onChange={handleLocationChange}
          />
        </div>
        <div>
          <label htmlFor="faxNumber">Fax Number:</label>
          <input
            type="text"
            id="faxNumber"
            name="faxNumber"
            value={location.faxNumber}
            onChange={handleLocationChange}
          />
        </div>

        <button type="submit">Save Settings</button>
      </form>
    </div>
  );
}
