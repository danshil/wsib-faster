import { useFormContext } from "react-hook-form";
import { Location, ProvinceData, StateData, CountryData } from "@/assets/types";
import { Label } from "./ui/label";
import { Input } from "./ui/input";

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
      <div>
        <Label htmlFor="streetAddress">Street Address:</Label>
        <input type="text" id="streetAddress" {...register("streetAddress")} />
        {errors.streetAddress && <p>{errors.streetAddress.message}</p>}
      </div>

      <div>
        <Label htmlFor="city">City:</Label>
        <input type="text" id="city" {...register("city")} />
        {errors.city && <p>{errors.city.message}</p>}
      </div>

      <div>
        <Label htmlFor="postalCode">Postal/Zip Code:</Label>
        <input type="text" id="postalCode" {...register("postalCode")} />
        {errors.postalCode && <p>{errors.postalCode.message}</p>}
      </div>

      <div>
        <Label htmlFor="country">Country:</Label>
        <select
          id="country"
          {...register("country", {
            onChange: (e) => {
              setValue("province", undefined, { shouldValidate: true });
            },
          })}
          defaultValue="CAN"
        >
          <option disabled>Select a country</option>
          {Object.entries(CountryData).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
        {errors.country && <p>{errors.country.message}</p>}
      </div>

      {watchCountry === "CAN" && (
        <div>
          <Label htmlFor="province">Province:</Label>
          <select id="province" {...register("province")}>
            <option disabled>Select a province</option>
            {Object.entries(ProvinceData).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
          {errors.province && <p>{errors.province.message}</p>}
        </div>
      )}

      {watchCountry === "USA" && (
        <div>
          <Label htmlFor="state">State:</Label>
          <select id="state" {...register("province")}>
            <option disabled>Select a state</option>
            {Object.entries(StateData).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
          {errors.province && <p>{errors.province.message}</p>}
        </div>
      )}

      <div>
        <Label htmlFor="phoneNumber">Phone Number:</Label>
        <input type="tel" id="phoneNumber" {...register("phoneNumber")} />
        {errors.phoneNumber && <p>{errors.phoneNumber.message}</p>}
      </div>

      <div>
        <Label htmlFor="faxNumber">Fax Number:</Label>
        <input type="tel" id="faxNumber" {...register("faxNumber")} />
        {errors.faxNumber && <p>{errors.faxNumber.message}</p>}
      </div>
    </>
  );
}
