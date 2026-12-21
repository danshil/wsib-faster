/**
 * Employer address suggestions and the patient's province from a postal code.
 * Google is never contacted: `fetch` and the background are replaced.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { browser } from "wxt/browser";
import {
  addressDetails,
  suggestAddresses,
} from "@/entrypoints/background/places";
import { handleMessage } from "@/entrypoints/background/scripts";
import { runFeatures } from "@/features";
import { addEmployerSuggestions } from "@/features/employer-address";
import {
  parseAddress,
  provinceFromPostalCode,
  type Address,
} from "@/shared/address";
import { createBackup } from "@/shared/backup";
import { storageConfig } from "@/shared/storage";
import autoFill from "@/utils/autoFill";
import { addPortalProvinceScript, loadPage, makeReadOnly } from "./portal";

const field = (name: string) =>
  document.querySelector<HTMLInputElement>(`[name="dataElements(${name})"]`)!;
const options = () => [
  ...document.querySelectorAll<HTMLElement>(
    "#wsib-faster-employer-address [role=option]"
  ),
];
const message = () =>
  document.querySelector("#wsib-faster-employer-address [role=status]")!
    .textContent;
const component = (type: string, longText: string, shortText = longText) => ({
  types: [type],
  longText,
  shortText,
});

const address: Address = {
  street: "100 Example Street, #4",
  city: "Ottawa",
  province: "ON",
  postalCode: "K1A 0A1",
};

beforeEach(() => {
  fakeBrowser.reset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("parseAddress", () => {
  it("builds the portal's fields from Google's parts", () => {
    expect(
      parseAddress([
        component("subpremise", "4"),
        component("street_number", "100"),
        component("route", "Example Street"),
        component("locality", "Ottawa"),
        component("administrative_area_level_1", "Ontario", "ON"),
        component("postal_code", "K1A 0A1"),
      ])
    ).toEqual(address);
  });

  it("leaves out what Google does not have, and partial postal codes", () => {
    expect(
      parseAddress([
        component("route", "Example Street"),
        component("postal_code", "K1A"),
        component("administrative_area_level_1", "New York", "NY"),
      ])
    ).toEqual({
      street: "Example Street",
      city: "",
      province: "",
      postalCode: "",
    });
  });

  it("keeps a unit that already has a name", () => {
    expect(
      parseAddress([
        component("street_number", "1"),
        component("route", "A Street"),
        component("subpremise", "Unit 7"),
      ]).street
    ).toBe("1 A Street, Unit 7");
  });
});

describe("provinceFromPostalCode", () => {
  it.each([
    ["K1A 0A1", "ON"],
    ["h9x1a1", "QC"],
    [" V5K-0A1 ", "BC"],
    ["X0A 0H0", "NU"],
    ["X1A 1A1", "NT"],
    ["H9X", undefined],
    ["90210", undefined],
    ["D1A 1A1", undefined],
    ["", undefined],
  ])("%s → %s", (code, province) => {
    expect(provinceFromPostalCode(code)).toBe(province);
  });
});

describe("requests to Google", () => {
  const reply = (body: unknown, status = 200) => {
    const fetch = vi.fn<typeof globalThis.fetch>(
      async () => new Response(JSON.stringify(body), { status })
    );
    vi.stubGlobal("fetch", fetch);
    return fetch;
  };

  it("sends nothing without a key", async () => {
    const fetch = reply({});
    expect(await suggestAddresses("100 Ex", "s")).toEqual({
      ok: false,
      reason: "noKey",
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("sends only the typed text, with the key in a header", async () => {
    await storageConfig.googlePlacesKey.setValue("test-key");
    const fetch = reply({
      suggestions: [
        {
          placePrediction: {
            placeId: "p1",
            structuredFormat: {
              mainText: { text: "100 Example Street" },
              secondaryText: { text: "Ottawa, ON" },
            },
          },
        },
        { queryPrediction: { text: { text: "ignored" } } },
      ],
    });
    expect(await suggestAddresses("100 Ex", "s1")).toEqual({
      ok: true,
      value: [
        { placeId: "p1", main: "100 Example Street", secondary: "Ottawa, ON" },
      ],
    });
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe("https://places.googleapis.com/v1/places:autocomplete");
    expect(JSON.parse(String(init?.body))).toEqual({
      input: "100 Ex",
      sessionToken: "s1",
      includedRegionCodes: ["ca"],
      languageCode: "en",
    });
    expect(new Headers(init?.headers).get("X-Goog-Api-Key")).toBe("test-key");
  });

  it("asks for the address parts only", async () => {
    await storageConfig.googlePlacesKey.setValue("test-key");
    const fetch = reply({
      addressComponents: [component("locality", "Ottawa")],
    });
    expect(await addressDetails("a/b", "s 1")).toMatchObject({
      ok: true,
      value: { city: "Ottawa" },
    });
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(
      "https://places.googleapis.com/v1/places/a%2Fb?languageCode=en&sessionToken=s+1"
    );
    expect(new Headers(init?.headers).get("X-Goog-FieldMask")).toBe(
      "addressComponents"
    );
  });

  it.each([
    [403, {}, "denied"],
    [400, { error: { details: [{ reason: "API_KEY_INVALID" }] } }, "denied"],
    [400, {}, "unavailable"],
    [429, {}, "unavailable"],
    [500, {}, "unavailable"],
  ])("reports a %i as a reason", async (status, body, reason) => {
    await storageConfig.googlePlacesKey.setValue("test-key");
    reply(body, status);
    expect(await suggestAddresses("100 Ex", "s")).toEqual({
      ok: false,
      reason,
    });
  });

  it("copes with no connection", async () => {
    await storageConfig.googlePlacesKey.setValue("test-key");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    expect(await suggestAddresses("100 Ex", "s")).toEqual({
      ok: false,
      reason: "unavailable",
    });
  });

  it("answers the page's messages, and only well-formed ones", async () => {
    const answer = vi.fn();
    expect(
      handleMessage(
        { type: "suggestAddresses", input: "100 Ex", session: "s" },
        {},
        answer
      )
    ).toBe(true);
    await vi.waitFor(() =>
      expect(answer).toHaveBeenCalledWith({ ok: false, reason: "noKey" })
    );
    expect(handleMessage({ type: "suggestAddresses" }, {}, answer)).toBe(false);
  });
});

describe("employer address on the FAF", () => {
  const suggestions = {
    ok: true,
    value: [
      { placeId: "p1", main: "100 Example Street", secondary: "Ottawa, ON" },
      { placeId: "p2", main: "100 Example Road", secondary: "Toronto, ON" },
    ],
  };
  let send: ReturnType<typeof vi.fn>;

  const answerWith = (details: unknown = { ok: true, value: address }) => {
    send = vi.fn(async (m: { type: string }) =>
      m.type === "suggestAddresses" ? suggestions : details
    );
    vi.spyOn(browser.runtime, "sendMessage").mockImplementation(send as never);
  };
  const type = async (text: string) => {
    const street = field("employerStreet");
    street.focus();
    street.value = text;
    street.dispatchEvent(new Event("input", { bubbles: true }));
    await vi.advanceTimersByTimeAsync(400);
  };
  const press = (key: string) => {
    const event = new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
    });
    field("employerStreet").dispatchEvent(event);
    return event;
  };
  const pick = async (i = 0) => {
    options()[i]!.click();
    await vi.advanceTimersByTimeAsync(0);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    loadPage("fafWorkerDetails");
    addPortalProvinceScript();
    answerWith();
    addEmployerSuggestions();
  });

  it("waits for a pause and three characters", async () => {
    await type("10");
    expect(send).not.toHaveBeenCalled();
    const street = field("employerStreet");
    for (const text of ["100", "100 ", "100 E"]) {
      street.value = text;
      street.dispatchEvent(new Event("input", { bubbles: true }));
    }
    await vi.advanceTimersByTimeAsync(400);
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0]![0]).toMatchObject({ input: "100 E" });
    expect(options().map((o) => o.textContent)).toEqual([
      "100 Example Street Ottawa, ON",
      "100 Example Road Toronto, ON",
    ]);
  });

  it("never sends the patient's address", async () => {
    for (const name of ["workerStreet", "workerCity", "workerPostalCode"]) {
      field(name).value = "PATIENT";
      field(name).dispatchEvent(new Event("input", { bubbles: true }));
    }
    await vi.advanceTimersByTimeAsync(1000);
    expect(send).not.toHaveBeenCalled();
    await type("100 Ex");
    await pick();
    expect(JSON.stringify(send.mock.calls)).not.toContain("PATIENT");
    expect(field("workerStreet").value).toBe("PATIENT");
  });

  it("replaces the whole address with the choice", async () => {
    await type("100 Ex");
    await pick();
    expect(field("employerStreet").value).toBe("100 Example Street, #4");
    expect(field("employerCity").value).toBe("Ottawa");
    expect(field("employerCountryCode").value).toBe("CAN");
    expect(field("employerProvince").value).toBe("ON");
    expect(field("employerPostalCode").value).toBe("K1A 0A1");
    expect(options()).toEqual([]);
    // Filling the box must not look like typing.
    await vi.advanceTimersByTimeAsync(1000);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("empties what the choice lacks, and says so", async () => {
    field("employerPostalCode").value = "H9X 1A1";
    answerWith({ ok: true, value: { ...address, postalCode: "" } });
    await type("100 Ex");
    await pick();
    expect(field("employerPostalCode").value).toBe("");
    expect(message()).toContain("postal code");
  });

  it("flags text over the limit until it is shortened", async () => {
    const street = "12345 Boulevard Saint-Jean-Baptiste Ouest, #1204";
    answerWith({ ok: true, value: { ...address, street } });
    await type("12345");
    await pick();
    expect(field("employerStreet").value).toBe(street);
    expect(message()).toContain("48 characters");
    expect(message()).toContain("45");
    await type("12345 Boul. Saint-Jean-Baptiste O, #1204");
    expect(message()).toBe("");
  });

  it("works from the keyboard", async () => {
    await type("100 Ex");
    // Nothing highlighted: Enter keeps its usual meaning.
    expect(press("Enter").defaultPrevented).toBe(false);
    await type("100 Exa");
    press("ArrowDown");
    press("ArrowDown");
    const street = field("employerStreet");
    expect(street.getAttribute("aria-activedescendant")).toBe(options()[1]!.id);
    expect(press("Enter").defaultPrevented).toBe(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(send.mock.calls.at(-1)![0]).toMatchObject({ placeId: "p2" });

    await type("100 Ex");
    press("Escape");
    expect(options()).toEqual([]);
    expect(street.getAttribute("aria-expanded")).toBe("false");
  });

  it("ignores an answer that arrives after more typing", async () => {
    let first!: (value: unknown) => void;
    send.mockImplementationOnce(() => new Promise((r) => (first = r)));
    await type("100");
    await type("10");
    first(suggestions);
    await vi.advanceTimersByTimeAsync(0);
    expect(options()).toEqual([]);
  });

  it("leaves the form alone if typing goes on after a choice", async () => {
    let details!: (value: unknown) => void;
    await type("100 Ex");
    send.mockImplementationOnce(() => new Promise((r) => (details = r)));
    await pick();
    await type("7 ");
    details({ ok: true, value: address });
    await vi.advanceTimersByTimeAsync(0);
    expect(field("employerStreet").value).toBe("7 ");
    expect(field("employerCity").value).toBe("");
  });

  it("does not open the list after the box is left", async () => {
    let late!: (value: unknown) => void;
    send.mockImplementationOnce(() => new Promise((r) => (late = r)));
    await type("100 Ex");
    field("employerCity").focus();
    late(suggestions);
    await vi.advanceTimersByTimeAsync(0);
    expect(options()).toEqual([]);
  });

  it("uses one session per address", async () => {
    await type("100 Ex");
    await pick();
    await type("200 Ex");
    const sessions = send.mock.calls.map(([m]) => m.session);
    expect(sessions[0]).toBe(sessions[1]);
    expect(sessions[2]).not.toBe(sessions[0]);
  });

  it("stops asking once the key is missing or refused", async () => {
    send.mockResolvedValue({ ok: false, reason: "denied" });
    await type("100 Ex");
    expect(message()).toContain("API key");
    await type("100 Exa");
    expect(send).toHaveBeenCalledOnce();
  });

  it("keeps working after a failed request", async () => {
    send.mockRejectedValueOnce(new Error("no receiver"));
    await type("100 Ex");
    expect(message()).toContain("not available");
    send.mockResolvedValueOnce(undefined); // nobody answered
    await type("100 Exam");
    expect(message()).toContain("not available");
    await type("100 Exa");
    expect(options()).toHaveLength(2);
    expect(message()).toBe("");
  });

  it("adds nothing the portal would submit", () => {
    expect(
      document.querySelectorAll("#wsib-faster-employer-address [name]")
    ).toHaveLength(0);
  });
});

describe("when it runs", () => {
  const box = () => document.getElementById("wsib-faster-employer-address");

  it("is off until turned on", async () => {
    loadPage("fafWorkerDetails");
    await runFeatures({});
    expect(box()).toBeNull();
    await runFeatures({ employerAddress: true });
    expect(box()).not.toBeNull();
  });

  it("stays off Form 8 and read-only pages", async () => {
    loadPage("form8WorkerDetails");
    await runFeatures({ employerAddress: true });
    expect(box()).toBeNull();
    loadPage("fafWorkerDetails");
    makeReadOnly();
    await runFeatures({ employerAddress: true });
    expect(box()).toBeNull();
  });

  it("keeps the API key out of backups", async () => {
    await storageConfig.googlePlacesKey.setValue("test-key");
    const backup = createBackup("snapshot", {
      providers: [],
      locations: [],
      medications: [],
      settings: {},
    });
    expect(JSON.stringify(backup)).not.toContain("test-key");
  });
});

describe("the patient's province from the postal code", () => {
  const enter = (name: string, code: string) => {
    field(name).value = code;
    field(name).dispatchEvent(new Event("change", { bubbles: true }));
  };

  it.each([
    ["form8WorkerDetails", "postalCode", "province", "countryCode"],
    [
      "fafWorkerDetails",
      "workerPostalCode",
      "workerProvince",
      "workerCountryCode",
    ],
  ] as const)("sets it on %s", async (page, postal, province, country) => {
    loadPage(page);
    addPortalProvinceScript();
    await runFeatures({});
    expect(field(province).value).toBe("ON");

    enter(postal, "H9X 1A1");
    expect(field(province).value).toBe("QC");
    enter(postal, "M5V 1A1"); // corrected
    expect(field(province).value).toBe("ON");

    autoFill(`dataElements(${province})`, "MB", { overwrite: true });
    enter(postal, "H9X 1A1"); // the user's own choice stays
    expect(field(province).value).toBe("MB");

    autoFill(`dataElements(${country})`, "USA", { overwrite: true });
    enter(postal, "K1A 0A1");
    expect(field(province).value).toBe("");
  });
});
