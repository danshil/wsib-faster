import { describe, it, expect } from "vitest";
import {
  createDefaultProvider,
  createDefaultLocation,
} from "./defaultProfiles";

describe("createDefaultProvider", () => {
  it("returns a provider object with required fields", () => {
    const provider = createDefaultProvider();
    expect(provider).toHaveProperty("id");
    expect(provider).toHaveProperty("profileName");
    expect(provider).toHaveProperty("providerName");
    expect(provider).toHaveProperty("designation");
    expect(provider).toHaveProperty("invoiceNum");
    expect(provider).toHaveProperty("hstNumber");
    expect(provider).toHaveProperty("isDefault");
  });
});

describe("createDefaultLocation", () => {
  it("returns a location object with required fields", () => {
    const location = createDefaultLocation();
    expect(location).toHaveProperty("id");
    expect(location).toHaveProperty("profileName");
    expect(location).toHaveProperty("streetAddress");
    expect(location).toHaveProperty("city");
    expect(location).toHaveProperty("postalCode");
    expect(location).toHaveProperty("country");
    expect(location).toHaveProperty("province");
    expect(location).toHaveProperty("phoneNumber");
    expect(location).toHaveProperty("faxNumber");
    expect(location).toHaveProperty("isDefault");
  });
});
