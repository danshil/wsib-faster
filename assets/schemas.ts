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
  profileName: z.string().min(1, { error: "This field is required" }),
  isDefault: z.boolean().optional().default(false),
});

export const ProviderSchema = z
  .object({
    ...BaseProfileSchema.shape,
    providerName: z.string().optional(),
    designation: z
      .enum(Object.keys(DesignationOptions) as DesignationKey[])
      .optional()
      .or(z.literal(" ").transform(() => undefined)),
    otherDesignation: z.string().optional(),
    invoiceNum: z
      .string()
      .regex(/^\d{9}$/, {
        error:
          "Invoice must be nine digits and can only contain numbers, e.g. 123456789",
      })
      .optional()
      .or(z.literal("").transform(() => undefined)),
    hstNumber: z
      .string()
      .regex(/^\d{9}RT\d{4}$/, {
        error: "HST number must be in the format 123456789RT1234",
      })
      .optional()
      .or(z.literal("").transform(() => undefined)),
  })
  .superRefine((data, ctx) => {
    if (
      data.designation === "Other" &&
      (!data.otherDesignation || data.otherDesignation.trim() === "")
    ) {
      ctx.addIssue({
        code: "custom",
        error: "Please specify the designation",
        path: ["otherDesignation"],
      });
    }
  });

export const LocationSchema = z
  .object({
    ...BaseProfileSchema.shape,
    streetAddress: z.string().optional(),
    city: z.string().optional(),
    postalCode: z.string().optional(),
    country: z
      .enum(Object.keys(CountryData) as CountryKey[])
      .optional()
      .or(z.literal("").transform(() => undefined)),
    province: z
      .enum(Object.keys(SubnationalRegion) as SubnationalRegionKey[])
      .optional()
      .or(z.literal(" ").transform(() => undefined)),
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
          error: "Invalid Canadian Postal Code (e.g., A1A 1A1)",
          path: ["postalCode"],
        });
      }
      if (data.country === "USA" && !usZipCodeRegex.test(data.postalCode)) {
        ctx.addIssue({
          code: "custom",
          error: "Invalid US ZIP Code (e.g., 12345 or 12345-6789)",
          path: ["postalCode"],
        });
      }
    }
    if (data.province) {
      if (data.country === "CAN" && !(data.province in ProvinceData)) {
        ctx.addIssue({
          code: "custom",
          error: "Not a valid province for Canada",
          path: ["province"],
        });
      } else if (data.country === "USA" && !(data.province in StateData)) {
        ctx.addIssue({
          code: "custom",
          error: "Not a valid state for the USA",
          path: ["province"],
        });
      }
    }
  });
