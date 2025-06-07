import { useFormContext } from "react-hook-form";
import { Location, ProvinceData, StateData, CountryData } from "@/assets/types";

const canadianPostalCodeRegex = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/;
const usZipCodeRegex = /^\d{5}(?:[-\s]\d{4})?$/;

export default function LocationFields() {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<Location>();

  const watchCountry = watch("country");

  return (
    <>
      <div className="form-group">
        <label htmlFor="streetAddress">Street Address:</label>
        <input type="text" id="streetAddress" {...register("streetAddress")} />
        {errors.streetAddress && (
          <p className="error-message">{errors.streetAddress.message}</p>
        )}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="city">City:</label>
          <input type="text" id="city" {...register("city")} />
          {errors.city && (
            <p className="error-message">{errors.city.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="postalCode">Postal/Zip Code:</label>
          <input
            type="text"
            id="postalCode"
            {...register("postalCode", {
              validate: (v: string) => {
                if (!v) return true;
                switch (watchCountry) {
                  case "CAN":
                    return (
                      canadianPostalCodeRegex.test(v) ||
                      "Invalid Canadian Postal Code (e.g., A1A 1A1)"
                    );
                  case "USA":
                    return (
                      usZipCodeRegex.test(v) ||
                      "Invalid US ZIP Code (e.g., 12345 or 12345-6789)"
                    );
                  default:
                    return true;
                }
              },
            })}
          />
          {errors.postalCode && (
            <p className="error-message">{errors.postalCode.message}</p>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="country">Country:</label>
          <select
            id="country"
            {...register("country", {
              onChange: (e) => {
                setValue("province", "", { shouldValidate: true });
              },
            })}
            defaultValue="CAN"
          >
            <option value="" disabled>
              Select a country
            </option>
            {Object.entries(CountryData).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
          {errors.country && (
            <p className="error-message">{errors.country.message}</p>
          )}
        </div>

        {watchCountry === "CAN" && (
          <div className="form-group">
            <label htmlFor="province">Province:</label>
            <select id="province" {...register("province")}>
              <option value="" disabled>
                Select a province
              </option>
              {Object.entries(ProvinceData).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
            {errors.province && (
              <p className="error-message">{errors.province.message}</p>
            )}
          </div>
        )}

        {watchCountry === "USA" && (
          <div className="form-group">
            <label htmlFor="state">State:</label>
            <select id="state" {...register("province")}>
              <option value="" disabled>
                Select a state
              </option>
              {Object.entries(StateData).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
            {errors.province && (
              <p className="error-message">{errors.province.message}</p>
            )}
          </div>
        )}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="phoneNumber">Phone Number:</label>
          <input type="tel" id="phoneNumber" {...register("phoneNumber")} />
          {errors.phoneNumber && (
            <p className="error-message">{errors.phoneNumber.message}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="faxNumber">Fax Number:</label>
          <input type="tel" id="faxNumber" {...register("faxNumber")} />
          {errors.faxNumber && (
            <p className="error-message">{errors.faxNumber.message}</p>
          )}
        </div>
      </div>
    </>
  );
}
