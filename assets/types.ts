export interface TelusFields {
  [key: string]: [string, boolean];
}

export type ProfileType = "provider" | "location";

export interface BaseProfile {
  id: string;
  profileType: ProfileType;
  profileName: string;
  isDefault: boolean;
}

export interface Location extends BaseProfile {
  profileType: "location";
  streetAddress: string;
  city: string;
  postalCode: string;
  country: CountryCode;
  province: SubnationalRegionCode;
  phoneNumber: string;
  faxNumber: string;
}

export interface Provider extends BaseProfile {
  profileType: "provider";
  providerName: string;
  designation: Designation;
  otherDesignation?: string;
  invoiceNum: string;
  hstNumber: string;
}

export type AnyProfile = Provider | Location;
export type ProfileMap<T extends AnyProfile> = Record<string, T>;

export const DesignationOptions = {
  Physician: "Physician",
  Chiropractor: "Chiropractor",
  Physiotherapist: "Physiotherapist",
  Nurse: "Registered Nurse (Extended Class)",
  Other: "Other",
  "": "",
} as const;

export type Designation = keyof typeof DesignationOptions;

export const ProvinceData = {
  ON: "Ontario",
  AB: "Alberta",
  BC: "British Columbia",
  MB: "Manitoba",
  NB: "New Brunswick",
  NL: "Newfoundland and Labrador",
  NT: "Northwest Territories",
  NS: "Nova Scotia",
  NU: "Nunavut",
  PE: "Prince Edward Island",
  QC: "Quebec",
  SK: "Saskatchewan",
  YT: "Yukon",
  "": "",
} as const;

export type ProvinceCode = keyof typeof ProvinceData;
export type ProvinceName = (typeof ProvinceData)[ProvinceCode];

export const StateData = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
  "": "",
} as const;

export type StateCode = keyof typeof StateData;
export type StateName = (typeof StateData)[StateCode];

export type SubnationalRegion =
  | { code: ProvinceCode; name: ProvinceName; type: "province" }
  | { code: StateCode; name: StateName; type: "state" }
  | undefined;

export type SubnationalRegionCode = ProvinceCode | StateCode | undefined;

export const CountryData = {
  CAN: "CANADA",
  USA: "UNITED STATES",
  AFG: "AFGHANISTAN",
  ALA: "ÅLAND ISLANDS",
  ALB: "ALBANIA",
  DZA: "ALGERIA",
  ASM: "AMERICAN SAMOA",
  AND: "ANDORRA",
  AGO: "ANGOLA",
  AIA: "ANGUILLA",
  ATA: "ANTARCTICA",
  ATG: "ANTIGUA AND BARBUDA",
  ARG: "ARGENTINA",
  ARM: "ARMENIA",
  ABW: "ARUBA",
  AUS: "AUSTRALIA",
  AUT: "AUSTRIA",
  AZE: "AZERBAIJAN",
  BHS: "BAHAMAS",
  BHR: "BAHRAIN",
  BGD: "BANGLADESH",
  BRB: "BARBADOS",
  BLR: "BELARUS",
  BEL: "BELGIUM",
  BLZ: "BELIZE",
  BEN: "BENIN",
  BMU: "BERMUDA",
  BTN: "BHUTAN",
  BOL: "BOLIVIA",
  BIH: "BOSNIA AND HERZEGOVINA",
  BWA: "BOTSWANA",
  BRA: "BRAZIL",
  IOT: "BRITISH INDIAN OCEAN TERRITORY",
  BRN: "BRUNEI DARUSSALAM",
  BGR: "BULGARIA",
  BFA: "BURKINA FASO",
  BDI: "BURUNDI",
  CPV: "CABO VERDE",
  KHM: "CAMBODIA",
  CMR: "CAMEROON",
  CYM: "CAYMAN ISLANDS",
  CAF: "CENTRAL AFRICAN REPUBLIC",
  TCD: "CHAD",
  CHL: "CHILE",
  CHN: "CHINA",
  CXR: "CHRISTMAS ISLAND",
  CCK: "COCOS (KEELING) ISLANDS",
  COL: "COLOMBIA",
  COM: "COMOROS",
  COG: "CONGO",
  COD: "CONGO (DEMOCRATIC REPUBLIC OF)",
  COK: "COOK ISLANDS",
  CRI: "COSTA RICA",
  HRV: "CROATIA",
  CUB: "CUBA",
  CUW: "CURAÇAO",
  CYP: "CYPRUS",
  CZE: "CZECHIA",
  DNK: "DENMARK",
  DJI: "DJIBOUTI",
  DMA: "DOMINICA",
  DOM: "DOMINICAN REPUBLIC",
  ECU: "ECUADOR",
  EGY: "EGYPT",
  SLV: "EL SALVADOR",
  GNQ: "EQUATORIAL GUINEA",
  ERI: "ERITREA",
  EST: "ESTONIA",
  SWZ: "ESWATINI",
  ETH: "ETHIOPIA",
  FLK: "FALKLAND ISLANDS",
  FRO: "FAROE ISLANDS",
  FJI: "FIJI",
  FIN: "FINLAND",
  FRA: "FRANCE",
  GUF: "FRENCH GUIANA",
  PYF: "FRENCH POLYNESIA",
  GAB: "GABON",
  GMB: "GAMBIA",
  GEO: "GEORGIA",
  DEU: "GERMANY",
  GHA: "GHANA",
  GIB: "GIBRALTAR",
  GRC: "GREECE",
  GRL: "GREENLAND",
  GRD: "GRENADA",
  GTM: "GUATEMALA",
  GIN: "GUINEA",
  GUY: "GUYANA",
  HTI: "HAITI",
  VAT: "HOLY SEE (VATICAN CITY STATE)",
  HND: "HONDURAS",
  HUN: "HUNGARY",
  ISL: "ICELAND",
  IND: "INDIA",
  IDN: "INDONESIA",
  IRN: "IRAN",
  IRQ: "IRAQ",
  IRL: "IRELAND",
  ISR: "ISRAEL",
  ITA: "ITALY",
  JAM: "JAMAICA",
  JPN: "JAPAN",
  KAZ: "KAZAKHSTAN",
  KEN: "KENYA",
  KOR: "KOREA (SOUTH)",
  KWT: "KUWAIT",
  LVA: "LATVIA",
  LBN: "LEBANON",
  LSO: "LESOTHO",
  LBR: "LIBERIA",
  LIE: "LIECHTENSTEIN",
  LTU: "LITHUANIA",
  LUX: "LUXEMBOURG",
  MAC: "MACAO",
  MDG: "MADAGASCAR",
  MWI: "MALAWI",
  MYS: "MALAYSIA",
  MDV: "MALDIVES",
  MLI: "MALI",
  MLT: "MALTA",
  MEX: "MEXICO",
  MDA: "MOLDOVA",
  MCO: "MONACO",
  MNG: "MONGOLIA",
  MNE: "MONTENEGRO",
  MAR: "MOROCCO",
  MOZ: "MOZAMBIQUE",
  MMR: "MYANMAR",
  NAM: "NAMIBIA",
  NPL: "NEPAL",
  NLD: "NETHERLANDS",
  NZL: "NEW ZEALAND",
  NIC: "NICARAGUA",
  NGA: "NIGERIA",
  NOR: "NORWAY",
  PAK: "PAKISTAN",
  PAN: "PANAMA",
  PNG: "PAPUA NEW GUINEA",
  PER: "PERU",
  PHL: "PHILIPPINES",
  POL: "POLAND",
  PRT: "PORTUGAL",
  QAT: "QATAR",
  ROU: "ROMANIA",
  RUS: "RUSSIA",
  SAU: "SAUDI ARABIA",
  SGP: "SINGAPORE",
  ZAF: "SOUTH AFRICA",
  ESP: "SPAIN",
  SWE: "SWEDEN",
  CHE: "SWITZERLAND",
  THA: "THAILAND",
  TUR: "TURKEY",
  UKR: "UKRAINE",
  ARE: "UNITED ARAB EMIRATES",
  GBR: "UNITED KINGDOM",
  URY: "URUGUAY",
  VNM: "VIETNAM",
} as const;

export type CountryCode = keyof typeof CountryData;
export type CountryName = (typeof CountryData)[CountryCode];
