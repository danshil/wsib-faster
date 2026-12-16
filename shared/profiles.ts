/**
 * List rules for saved providers and locations, shared by the side panel
 * and the settings page: unique labels, a single default, label order.
 */
import { mergeByName } from "@/shared/backup";
import type { Location, Provider } from "@/shared/schemas";
import { DesignationOptions } from "@/shared/types";

type Named = { profileName: string; isDefault: boolean };

const byLabel = (a: Named, b: Named) =>
  a.profileName.localeCompare(b.profileName, undefined, {
    numeric: true,
    sensitivity: "base",
  });

/**
 * Saves `profile`, replacing the one labelled `previousName` (or adding it).
 * Refuses a label that another profile already has.
 */
export function saveProfile<P extends Named>(
  list: P[],
  previousName: string | undefined,
  profile: P
): { list: P[] } | { error: string } {
  if (
    profile.profileName !== previousName &&
    list.some((p) => p.profileName === profile.profileName)
  ) {
    return {
      error: `A profile labelled "${profile.profileName}" already exists.`,
    };
  }
  return {
    list: list
      .filter((p) => p.profileName !== previousName)
      .map((p) => (profile.isDefault ? { ...p, isDefault: false } : p))
      .concat(profile)
      .sort(byLabel),
  };
}

export function makeDefault<P extends Named>(list: P[], name: string): P[] {
  return list.map((p) => ({ ...p, isDefault: p.profileName === name }));
}

export function removeProfile<P extends Named>(list: P[], name: string): P[] {
  return list.filter((p) => p.profileName !== name);
}

/** Puts back a deleted profile (for Undo); it keeps its default. */
export function restoreProfile<P extends Named>(list: P[], profile: P): P[] {
  return mergeByName(list, [profile]).merged;
}

const parts = (...values: (string | undefined)[]) =>
  values.map((v) => v?.trim()).filter(Boolean);

/** e.g. "Dr Example · Physician". */
export function providerSummary(p: Provider): string {
  const designation =
    p.designation === "Other" && p.otherDesignation?.trim()
      ? p.otherDesignation
      : p.designation && DesignationOptions[p.designation];
  return parts(p.providerName, designation).join(" · ");
}

/** e.g. "100 King St W, Toronto ON" (country added outside Canada). */
export function locationSummary(l: Location): string {
  return parts(
    l.streetAddress,
    parts(l.city, l.province).join(" "),
    l.country === "CAN" ? undefined : l.country
  ).join(", ");
}

/** Starting values for a new provider ("Create new" and "Add provider"). */
export const emptyProvider: Provider = {
  type: "provider",
  profileName: "",
  isDefault: false,
  providerName: "",
  designation: "",
  otherDesignation: "",
  invoiceNum: "",
  hstNumber: "",
};

/** Starting values for a new location: Ontario, Canada, as on the forms. */
export const emptyLocation: Location = {
  type: "location",
  profileName: "",
  isDefault: false,
  streetAddress: "",
  city: "",
  postalCode: "",
  country: "CAN",
  province: "ON",
  phoneNumber: "",
  faxNumber: "",
};
