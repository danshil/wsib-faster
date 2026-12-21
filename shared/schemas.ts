import { z } from "zod";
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
  tooLong as medicationTooLong,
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

const tooLong = (n: number) => ({
  message: `Must be ${n} characters or fewer`,
});

const BaseProfileSchema = z.object({
  profileName: z
    .string()
    .trim()
    .min(1, { message: "This field is required" })
    .refine((val) => val !== "__new__", {
      message: `"__new__" is a reserved label. Choose another.`,
    }),
  isDefault: z.boolean(),
});

export const ProviderSchema = z.object({
  ...BaseProfileSchema.shape,
  type: z.literal("provider"),
  providerName: z
    .string()
    .trim()
    .max(MaxLength.providerName, tooLong(MaxLength.providerName)),
  designation: z
    .enum(Object.keys(DesignationOptions) as DesignationKey[])
    .or(z.literal("")),
  otherDesignation: z
    .string()
    .trim()
    .max(MaxLength.otherDesignation, tooLong(MaxLength.otherDesignation))
    .optional(),
  invoiceNum: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{0,11}$/, {
      message: `Up to ${MaxLength.invoiceNum} letters or numbers, no spaces or symbols`,
    }),
  hstNumber: z
    .string()
    .trim()
    .regex(/^(\d{9}RT\d{4}|)$/, {
      message: "HST number must be in the format 123456789RT1234",
    })
    .or(z.literal("")),
});

export const LocationSchema = z
  .object({
    ...BaseProfileSchema.shape,
    type: z.literal("location"),
    streetAddress: z
      .string()
      .trim()
      .max(MaxLength.streetAddress, tooLong(MaxLength.streetAddress)),
    city: z.string().trim().max(MaxLength.city, tooLong(MaxLength.city)),
    postalCode: z
      .string()
      .trim()
      .max(MaxLength.postalCode, tooLong(MaxLength.postalCode)),
    country: z.enum(Object.keys(CountryData) as CountryKey[]).or(z.literal("")),
    province: z
      .enum(Object.keys(SubnationalRegion) as SubnationalRegionKey[])
      .or(z.literal("")),
    phoneNumber: z
      .string()
      .trim()
      .max(MaxLength.phone, tooLong(MaxLength.phone)),
    faxNumber: z.string().trim().max(MaxLength.phone, tooLong(MaxLength.phone)),
  })
  .superRefine((data, ctx) => {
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
  });

export type Location = z.infer<typeof LocationSchema>;
export type Provider = z.infer<typeof ProviderSchema>;

const [med, dose, frequency, duration] = medicationFields;

/** One saved medication; same rules as `checkMedication`. */
export const MedicationSchema = z.object({
  medication: z
    .string()
    .trim()
    .min(1, noMedication)
    .max(med.max, medicationTooLong(med.max)),
  dose: z.string().trim().max(dose.max, medicationTooLong(dose.max)),
  frequency: z
    .string()
    .trim()
    .max(frequency.max, medicationTooLong(frequency.max)),
  duration: z
    .string()
    .trim()
    .max(duration.max, medicationTooLong(duration.max)),
}) satisfies z.ZodType<Medication>;
