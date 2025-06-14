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
        <label className="m-0.5" htmlFor="streetAddress">
          Street Address:
        </label>
        <input
          type="text"
          id="streetAddress"
          className="m-0.5 flex-1 rounded-sm bg-zinc-600 p-0.5"
          {...register("streetAddress")}
        />
        {errors.streetAddress && (
          <p className="error-message">{errors.streetAddress.message}</p>
        )}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="m-0.5" htmlFor="city">
            City:
          </label>
          <input
            type="text"
            id="city"
            className="m-0.5 flex-1 rounded-sm bg-zinc-600 p-0.5"
            {...register("city")}
          />
          {errors.city && (
            <p className="error-message">{errors.city.message}</p>
          )}
        </div>

        <div className="form-group">
          <label className="m-0.5" htmlFor="postalCode">
            Postal/Zip Code:
          </label>
          <input
            type="text"
            id="postalCode"
            className="m-0.5 flex-1 rounded-sm bg-zinc-600 p-0.5"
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
          <label className="m-0.5" htmlFor="country">
            Country:
          </label>
          <select
            id="country"
            className="m-0.5 flex-1 rounded-sm bg-zinc-600 p-0.5"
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
            <label className="m-0.5" htmlFor="province">
              Province:
            </label>
            <select
              id="province"
              className="m-0.5 flex-1 rounded-sm bg-zinc-600 p-0.5"
              {...register("province")}
            >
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
            <label className="m-0.5" htmlFor="state">
              State:
            </label>
            <select
              id="state"
              className="m-0.5 flex-1 rounded-sm bg-zinc-600 p-0.5"
              {...register("province")}
            >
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
          <label className="m-0.5" htmlFor="phoneNumber">
            Phone Number:
          </label>
          <input
            type="tel"
            id="phoneNumber"
            className="m-0.5 flex-1 rounded-sm bg-zinc-600 p-0.5"
            {...register("phoneNumber")}
          />
          {errors.phoneNumber && (
            <p className="error-message">{errors.phoneNumber.message}</p>
          )}
        </div>

        <div className="form-group">
          <label className="m-0.5" htmlFor="faxNumber">
            Fax Number:
          </label>
          <input
            type="tel"
            id="faxNumber"
            className="m-0.5 flex-1 rounded-sm bg-zinc-600 p-0.5"
            {...register("faxNumber")}
          />
          {errors.faxNumber && (
            <p className="error-message">{errors.faxNumber.message}</p>
          )}
        </div>
      </div>
    </>
  );
}
