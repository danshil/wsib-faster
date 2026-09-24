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
} from "./types";

const canadianPostalCodeRegex = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/;
const usZipCodeRegex = /^\d{5}(?:[-\s]\d{4})?$/;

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
  providerName: z.string().trim(),
  designation: z
    .enum(Object.keys(DesignationOptions) as DesignationKey[])
    .or(z.literal("")),
  otherDesignation: z.string().optional(),
  invoiceNum: z
    .string()
    .trim()
    .regex(/^\d{9}$/, {
      message:
        "Invoice must be nine digits and can only contain numbers, e.g. 123456789",
    })
    .or(z.literal("")),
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
    streetAddress: z.string().trim(),
    city: z.string().trim(),
    postalCode: z.string().trim(),
    country: z.enum(Object.keys(CountryData) as CountryKey[]).or(z.literal("")),
    province: z
      .enum(Object.keys(SubnationalRegion) as SubnationalRegionKey[])
      .or(z.literal("")),
    phoneNumber: z.string().trim(),
    faxNumber: z.string().trim(),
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
