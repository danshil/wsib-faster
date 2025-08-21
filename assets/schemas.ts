import { z } from "zod";
import {
  CountryData,
  DesignationOptions,
  DesignationKey,
  CountryKey,
  ProvinceData,
  SubnationalRegion,
  SubnationalRegionKey,
  StateData,
} from "./types";

const canadianPostalCodeRegex = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/;
const usZipCodeRegex = /^\d{5}(?:[-\s]\d{4})?$/;

export const BaseProfileSchema = z.object({
  profileName: z.string().min(1, { message: "Profile name is required" }),
  isDefault: z.boolean().default(false),
});

export const ProviderSchema = z
  .strictObject({
    ...BaseProfileSchema.shape,
    providerName: z.string().optional(),
    designation: z
      .enum(Object.keys(DesignationOptions) as DesignationKey[])
      .optional(),
    otherDesignation: z.string().optional(),
    invoiceNum: z
      .string()
      .regex(/^\d{9}$/, {
        message: "Invoice must be nine digits and can only contain numbers.",
      })
      .optional(),
    hstNumber: z
      .string()
      .regex(/^\d{9}RT\d{4}$/, {
        message: "HST number must be in the format 123456789RT1234",
      })
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.designation === "Other" &&
      (!data.otherDesignation || data.otherDesignation.trim() === "")
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Please specify the designation",
        path: ["otherDesignation"],
      });
    }
  });

export const LocationSchema = z
  .strictObject({
    ...BaseProfileSchema.shape,
    streetAddress: z.string().optional(),
    city: z.string().optional(),
    postalCode: z.string().optional(),
    country: z
      .enum(Object.keys(CountryData) as CountryKey[])
      .default("CAN")
      .optional(),
    province: z
      .enum(Object.keys(SubnationalRegion) as SubnationalRegionKey[])
      .optional(), // This will hold province or state code
    phoneNumber: z.string().optional(),
    faxNumber: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.postalCode && data.postalCode.length > 0) {
      if (
        data.country === "CAN" &&
        !canadianPostalCodeRegex.test(data.postalCode)
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Invalid Canadian Postal Code (e.g., A1A 1A1)",
          path: ["postalCode"],
        });
      }
      if (data.country === "USA" && !usZipCodeRegex.test(data.postalCode)) {
        ctx.addIssue({
          code: "custom",
          message: "Invalid US ZIP Code (e.g., 12345 or 12345-6789)",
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
