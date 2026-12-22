// zod/mini: this also runs on every portal page, where size is start-up time.
// Its built-in messages are off; shared/zod-messages.ts turns them on.
import * as z from "zod/mini";
import {
  CountryData,
  DesignationOptions,
  type DesignationKey,
  type CountryKey,
  ProvinceData,
  SubnationalRegion,
  type SubnationalRegionKey,
  StateData,
} from "@/shared/types";
import {
  medicationFields,
  noMedication,
  tooLong,
  type Medication,
} from "@/shared/medications";

const canadianPostalCodeRegex = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/;
const usZipCodeRegex = /^\d{5}(?:[-\s]\d{4})?$/;

/**
 * Field limits, mostly taken from the portal's own `maxlength` attributes
 * (the smaller of Form 8 and FAF); exceptions are noted. The content scripts set `.value` directly,
 * which bypasses `maxlength`, so over-long values must be caught here.
 */
export const MaxLength = {
  providerName: 25, // Form 8 professionalName / providerSignature
  otherDesignation: 50, // FAF designationOther
  streetAddress: 30, // Form 8 provStreet (FAF allows 45)
  city: 20,
  postalCode: 11,
  // The portal's phone/fax boxes say 15, but WSIB accepts longer numbers,
  // e.g. 16 characters with an extension ("4165550100,12345"). Checked by the
  // project owner on live submissions, December 2026.
  phone: 25,
  // WSIB's guide: "Your own invoice number (maximum 11 characters alpha or
  // numeric)". The portal's box allows 15, so 11 always fits.
  invoiceNum: 11,
} as const;

/** Trimmed text of at most `n` characters. */
const text = (n: number) =>
  z.string().check(z.trim(), z.maxLength(n, tooLong(n)));

const BaseProfileSchema = z.object({
  profileName: z.string().check(
    z.trim(),
    z.minLength(1, { message: "This field is required" }),
    z.refine((val) => val !== "__new__", {
      message: `"__new__" is a reserved label. Choose another.`,
    })
  ),
  isDefault: z.boolean(),
});

export const ProviderSchema = z.object({
  ...BaseProfileSchema.shape,
  type: z.literal("provider"),
  providerName: text(MaxLength.providerName),
  designation: z.union([
    z.enum(Object.keys(DesignationOptions) as DesignationKey[]),
    z.literal(""),
  ]),
  otherDesignation: z.optional(text(MaxLength.otherDesignation)),
  invoiceNum: z.string().check(
    z.trim(),
    z.regex(/^[A-Za-z0-9]{0,11}$/, {
      message: `Up to ${MaxLength.invoiceNum} letters or numbers, no spaces or symbols`,
    })
  ),
  hstNumber: z.union([
    z.string().check(
      z.trim(),
      z.regex(/^(\d{9}RT\d{4}|)$/, {
        message: "HST number must be in the format 123456789RT1234",
      })
    ),
    z.literal(""),
  ]),
});

export const LocationSchema = z
  .object({
    ...BaseProfileSchema.shape,
    type: z.literal("location"),
    streetAddress: text(MaxLength.streetAddress),
    city: text(MaxLength.city),
    postalCode: text(MaxLength.postalCode),
    country: z.union([
      z.enum(Object.keys(CountryData) as CountryKey[]),
      z.literal(""),
    ]),
    province: z.union([
      z.enum(Object.keys(SubnationalRegion) as SubnationalRegionKey[]),
      z.literal(""),
    ]),
    phoneNumber: text(MaxLength.phone),
    faxNumber: text(MaxLength.phone),
  })
  .check(
    z.superRefine((data, ctx) => {
      if (data.postalCode && data.postalCode.length > 0) {
        if (
          data.country === "CAN" &&
          !canadianPostalCodeRegex.test(data.postalCode)
        ) {
          ctx.addIssue({
            code: "custom",
            message: "Invalid Canadian postal code (e.g., A1A 1A1)",
            path: ["postalCode"],
          });
        }
        if (data.country === "USA" && !usZipCodeRegex.test(data.postalCode)) {
          ctx.addIssue({
            code: "custom",
            message: "Invalid US ZIP code (e.g., 12345 or 12345-6789)",
            path: ["postalCode"],
          });
        }
      }
      if (data.province) {
        if (data.country === "CAN" && !(data.province in ProvinceData)) {
          ctx.addIssue({
            code: "custom",
            message: "Not a valid province for Canada",
            path: ["province"],
          });
        } else if (data.country === "USA" && !(data.province in StateData)) {
          ctx.addIssue({
            code: "custom",
            message: "Not a valid state for the USA",
            path: ["province"],
          });
        }
      }
    })
  );

export type Location = z.infer<typeof LocationSchema>;
export type Provider = z.infer<typeof ProviderSchema>;

const [med, dose, frequency, duration] = medicationFields;

/** One saved medication; same rules as `checkMedication`. */
export const MedicationSchema = z.object({
  medication: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, noMedication),
      z.maxLength(med.max, tooLong(med.max))
    ),
  dose: text(dose.max),
  frequency: text(frequency.max),
  duration: text(duration.max),
}) satisfies z.ZodMiniType<Medication>;
