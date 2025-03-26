import React from "react";
import { useFormContext } from "react-hook-form";
import { Provider, designationOptions } from "@/assets/types";

export default function ProviderFields() {
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext<Provider>();

  const watchDesignation = watch("designation");

  return (
    <>
      <div className="form-group">
        <label htmlFor="providerName">Provider Name:</label>
        <input
          type="text"
          id="providerName"
          {...register("providerName", {
            required: "Provider name is required",
          })}
        />
        {errors.providerName && (
          <p className="error-message">{errors.providerName.message}</p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="designation">Designation:</label>
        <select id="designation" {...register("designation")}>
          <option value="" disabled>
            Select a designation
          </option>
          {Object.entries(designationOptions)
            .filter(([key]) => key !== "")
            .map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
        </select>
        {errors.designation && (
          <p className="error-message">{errors.designation.message}</p>
        )}
      </div>

      {watchDesignation === "Other" && (
        <div className="form-group">
          <label htmlFor="otherDesignation">Specify Other Designation:</label>
          <input
            id="otherDesignation"
            {...register("otherDesignation", {
              required:
                watchDesignation === "Other"
                  ? "Please specify the designation"
                  : false,
            })}
          />
          {errors.otherDesignation && (
            <p className="error-message">{errors.otherDesignation.message}</p>
          )}
        </div>
      )}

      <div className="form-group">
        <label htmlFor="invoiceNumber">Invoice Number:</label>
        <input
          type="text"
          inputMode="numeric"
          id="invoiceNumber"
          {...register("invoiceNum", {
            minLength: { value: 9, message: "Invoice must be nine digits" },
            maxLength: { value: 9, message: "Invoice must be nine digits" },
            pattern: {
              value: /^\d*$/,
              message: "Invoice can only contain numbers",
            },
          })}
        />
        {errors.invoiceNum && (
          <p className="error-message">{errors.invoiceNum.message}</p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="hstNumber">HST Number:</label>
        <input
          type="text"
          id="hstNumber"
          {...register("hstNumber", {
            pattern: {
              value: /^(\d{9}RT\d{4})?$/,
              message: "HST number must be in the format 123456789RT1234",
            },
          })}
        />
        {errors.hstNumber && (
          <p className="error-message">{errors.hstNumber.message}</p>
        )}
      </div>
    </>
  );
}
