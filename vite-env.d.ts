/// <reference types="vite/client" />

interface ViteTypeOptions {
  strictImportMetaEnv: unknown;
}
interface ImportMetaEnv {
  readonly WXT_PROFILE_NAME_PROVIDER: string;
  readonly WXT_PROVIDER: string;
  readonly WXT_DESIGNATION: Designation;
  readonly WXT_INVOICE_NUM: string;
  readonly WXT_HST_REGISTRATION_NUM: string;
  readonly WXT_PROFILE_NAME_LOCATION: string;
  readonly WXT_STREET: string;
  readonly WXT_CITY: string;
  readonly WXT_POSTAL_CODE: string;
  readonly WXT_COUNTRY: CountryCode;
  readonly WXT_PROVINCE: SubnationalRegionCode;
  readonly WXT_PHONE: string;
  readonly WXT_FAX: string;
  readonly WXT_ISDEFAULT: boolean;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
