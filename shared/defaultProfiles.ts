import type { Location, Provider } from "@/shared/schemas";
import type { DefaultValues } from "react-hook-form";

export const defaultProvider: DefaultValues<Provider> = {
  type: "provider",
  profileName: import.meta.env.WXT_PROFILE_NAME_PROVIDER || "",
  providerName: import.meta.env.WXT_PROVIDER || "",
  designation: import.meta.env.WXT_DESIGNATION || "",
  invoiceNum: import.meta.env.WXT_INVOICE_NUM || "",
  hstNumber: import.meta.env.WXT_HST_REGISTRATION_NUM || "",
  isDefault: !!import.meta.env.WXT_ISDEFAULT,
};

export const defaultLocation: DefaultValues<Location> = {
  type: "location",
  profileName: import.meta.env.WXT_PROFILE_NAME_LOCATION || "",
  streetAddress: import.meta.env.WXT_STREET || "",
  city: import.meta.env.WXT_CITY || "",
  postalCode: import.meta.env.WXT_POSTAL_CODE || "",
  country: import.meta.env.WXT_COUNTRY || "CAN",
  province: import.meta.env.WXT_PROVINCE || "",
  phoneNumber: import.meta.env.WXT_PHONE || "",
  faxNumber: import.meta.env.WXT_FAX || "",
  isDefault: !!import.meta.env.WXT_ISDEFAULT,
};
