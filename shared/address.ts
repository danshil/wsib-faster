import { ProvinceData, type ProvinceKey } from "@/shared/types";

/** A Canadian address as the portal's fields take it; "" when unknown. */
export interface Address {
  street: string;
  city: string;
  province: ProvinceKey | "";
  postalCode: string;
}

export interface AddressSuggestion {
  placeId: string;
  /** Street, or the name of a business. */
  main: string;
  /** City and province. */
  secondary: string;
}

/** What the page asks the background for (see entrypoints/background/places.ts). */
export type AddressRequest =
  | { type: "suggestAddresses"; input: string; session: string }
  | { type: "addressDetails"; placeId: string; session: string };

export type AddressResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: "noKey" | "denied" | "unavailable" };

export function isAddressRequest(message: unknown): message is AddressRequest {
  if (typeof message !== "object" || message === null) return false;
  const m = message as Record<string, unknown>;
  if (typeof m.session !== "string") return false;
  return m.type === "suggestAddresses"
    ? typeof m.input === "string"
    : m.type === "addressDetails" && typeof m.placeId === "string";
}

/** One of Google's `addressComponents`. */
export interface AddressComponent {
  types?: string[];
  longText?: string;
  shortText?: string;
}

const POSTAL_CODE = /^([A-CEGHJ-NPR-TVXY]\d[A-Z])[ -]?(\d[A-Z]\d)$/;

export function parseAddress(components: AddressComponent[]): Address {
  const get = (type: string) => components.find((c) => c.types?.includes(type));
  const long = (type: string) => get(type)?.longText ?? "";

  const unit = long("subpremise");
  const province = get("administrative_area_level_1")?.shortText ?? "";
  const postalCode = long("postal_code");

  return {
    street: [
      [long("street_number"), long("route")].filter(Boolean).join(" "),
      // "4" and "12B" become "#4" and "#12B"; "Unit 7" stays as it is.
      /^\d+[A-Z]?$/i.test(unit) ? `#${unit}` : unit,
    ]
      .filter(Boolean)
      .join(", "),
    city:
      long("locality") ||
      long("sublocality") ||
      long("administrative_area_level_3"),
    province: province in ProvinceData ? (province as ProvinceKey) : "",
    // Google sometimes knows only the first half, which the portal can't use.
    postalCode: POSTAL_CODE.test(postalCode) ? postalCode : "",
  };
}

const provinceByFirstLetter: Record<string, ProvinceKey> = {
  A: "NL",
  B: "NS",
  C: "PE",
  E: "NB",
  G: "QC",
  H: "QC",
  J: "QC",
  K: "ON",
  L: "ON",
  M: "ON",
  N: "ON",
  P: "ON",
  R: "MB",
  S: "SK",
  T: "AB",
  V: "BC",
  Y: "YT",
};

/** The province of a complete Canadian postal code. */
export function provinceFromPostalCode(code: string): ProvinceKey | undefined {
  const start = POSTAL_CODE.exec(code.trim().toUpperCase())?.[1];
  if (!start) return undefined;
  // X is shared: X0A, X0B and X0C are Nunavut, the rest is the NWT.
  if (start.startsWith("X")) return /^X0[ABC]/.test(start) ? "NU" : "NT";
  return provinceByFirstLetter[start.charAt(0)];
}
