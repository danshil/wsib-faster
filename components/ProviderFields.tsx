import { useFormContext } from "react-hook-form";
import { Provider, DesignationOptions } from "@/assets/types";

export default function ProviderFields() {
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext<Provider>();

  const watchDesignation = watch("designation");

  return (
    <>
      <div>
        <label htmlFor="providerName">Provider Name:</label>
        <input type="text" id="providerName" {...register("providerName")} />
        {errors.providerName && <p>{errors.providerName.message}</p>}
      </div>

      <div>
        <label htmlFor="designation">Designation:</label>
        <select id="designation" {...register("designation")}>
          <option value="" disabled>
            Select a designation
          </option>
          {Object.entries(DesignationOptions).map(([key, value]) => (
            <option key={key} value={key}>
              {value}
            </option>
          ))}
        </select>
        {errors.designation && <p>{errors.designation.message}</p>}
      </div>

      {watchDesignation === "Other" && (
        <div>
          <label htmlFor="otherDesignation">Specify Other Designation:</label>
          <input id="otherDesignation" {...register("otherDesignation")} />
          {errors.otherDesignation && <p>{errors.otherDesignation.message}</p>}
        </div>
      )}

      <div>
        <label htmlFor="invoiceNumber">Invoice Number:</label>
        <input
          type="text"
          inputMode="numeric"
          id="invoiceNumber"
          {...register("invoiceNum")}
        />
        {errors.invoiceNum && <p>{errors.invoiceNum.message}</p>}
      </div>

      <div>
        <label htmlFor="hstNumber">HST Number:</label>
        <input type="text" id="hstNumber" {...register("hstNumber")} />
        {errors.hstNumber && <p>{errors.hstNumber.message}</p>}
      </div>
    </>
  );
}
