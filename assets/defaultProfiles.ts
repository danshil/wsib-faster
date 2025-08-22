import type { Location, Provider } from "./types";
import type { DefaultValues } from "react-hook-form";

export const defaultProvider: DefaultValues<Provider> = {
  profileName: import.meta.env.WXT_PROFILE_NAME_PROVIDER || "",
  providerName: import.meta.env.WXT_PROVIDER || undefined,
  designation: import.meta.env.WXT_DESIGNATION || undefined,
  invoiceNum: import.meta.env.WXT_INVOICE_NUM || undefined,
  hstNumber: import.meta.env.WXT_HST_REGISTRATION_NUM || undefined,
  isDefault: !!import.meta.env.WXT_ISDEFAULT,
};

export const defaultLocation: DefaultValues<Location> = {
  profileName: import.meta.env.WXT_PROFILE_NAME_LOCATION || "",
  streetAddress: import.meta.env.WXT_STREET || undefined,
  city: import.meta.env.WXT_CITY || undefined,
  postalCode: import.meta.env.WXT_POSTAL_CODE || undefined,
  country: import.meta.env.WXT_COUNTRY || "CAN",
  province: import.meta.env.WXT_PROVINCE || undefined,
  phoneNumber: import.meta.env.WXT_PHONE || undefined,
  faxNumber: import.meta.env.WXT_FAX || undefined,
  isDefault: !!import.meta.env.WXT_ISDEFAULT,
};
