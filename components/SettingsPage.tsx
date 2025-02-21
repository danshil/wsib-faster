import "@/assets/style.css";
import React, { useState, useEffect } from "react";
import {
  Provider,
  Location,
  Designation,
  designation,
  provinceData,
  countryData,
} from "@/assets/types";

export default function SettingsPage() {
  const [provider, setProvider] = useState<Provider>({
    id: crypto.randomUUID(),
    name: import.meta.env.WXT_PROVIDER || "",
    designation: import.meta.env.WXT_DESIGNATION || "",
    invoiceNum: import.meta.env.WXT_INVOICE_NUM || "",
    hstNumber: import.meta.env.WXT_REGISTRATION_NUM || "",
  });

  const [location, setLocation] = useState<Location>({
    id: crypto.randomUUID(),
    streetAddress: import.meta.env.WXT_STREET || "",
    city: import.meta.env.WXT_CITY || "",
    country: import.meta.env.WXT_COUNTRY || "",
    province: import.meta.env.WXT_PROVINCE || "",
    postalCode: import.meta.env.WXT_POSTAL_CODE || "",
    phoneNumber: import.meta.env.WXT_PHONE || "",
    faxNumber: import.meta.env.WXT_FAX || "",
  });

  useEffect(() => {
    browser.storage.local.get(["provider", "location"], (result) => {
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

    browser.storage.local.set({ provider, location }, () => {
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
            {Object.entries(designation).map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="invoiceNum">Invoice Number:</label>
          <input
            type="text"
            id="invoiceNumber"
            name="invoiceNum"
            value={provider?.invoiceNum}
            onChange={handleProviderChange}
          />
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
          <label htmlFor="city">City:</label>
          <input
            type="text"
            id="city"
            name="city"
            value={location.city}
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

        {/* Country and Province Inputs */}
        <div>
          <label htmlFor="country">Country:</label>
          <input
            list="countryOptions"
            id="country"
            name="country"
            value={location.country}
            onChange={handleLocationChange}
          />
          <datalist id="countryOptions">
            {Object.entries(countryData).map(([code, name]) => (
              <option key={code} value={name} />
            ))}
          </datalist>
        </div>

        <div>
          <label htmlFor="province">Province:</label>
          <input
            list="provinceOptions"
            id="province"
            name="province"
            value={location.province}
            onChange={handleLocationChange}
          />
          <datalist id="provinceOptions">
            {Object.entries(provinceData).map(([code, name]) => (
              <option key={code} value={name} />
            ))}
          </datalist>
        </div>

        <button type="submit">Save Settings</button>
      </form>
    </div>
  );
}
