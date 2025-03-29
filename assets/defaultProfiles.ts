import { Location, Provider } from "./types";

// Functions to create *new* default objects
export const createDefaultProvider = (): Provider => ({
  id: crypto.randomUUID(),
  profileName: import.meta.env.WXT_PROFILE_NAME_PROVIDER || "",
  providerName: import.meta.env.WXT_PROVIDER || "",
  designation: import.meta.env.WXT_DESIGNATION || "",
  invoiceNum: import.meta.env.WXT_INVOICE_NUM || "",
  hstNumber: import.meta.env.WXT_HST_REGISTRATION_NUM || "",
  isDefault: false,
});

export const createDefaultLocation = (): Location => ({
  id: crypto.randomUUID(),
  profileName: import.meta.env.WXT_PROFILE_NAME_LOCATION || "",
  streetAddress: import.meta.env.WXT_STREET || "",
  city: import.meta.env.WXT_CITY || "",
  postalCode: import.meta.env.WXT_POSTAL_CODE || "",
  country: import.meta.env.WXT_COUNTRY || "CAN",
  province: import.meta.env.WXT_PROVINCE || "",
  phoneNumber: import.meta.env.WXT_PHONE || "",
  faxNumber: import.meta.env.WXT_FAX || "",
  isDefault: false,
});
