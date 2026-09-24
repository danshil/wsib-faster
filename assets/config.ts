import type { Provider, Location } from "@/assets/schemas";
import type { ProfileMap } from "@/assets/types";

export const sensibleDefaultFieldValues: [string, string][] = [
  ["claimNumber", "NOCLAIM"],
  ["formType", "Form8"],
  ["dataElements(countryCode)", "CAN"],
  ["dataElements(province)", "ON"],
  ["dataElements(workerCountryCode)", "CAN"],
  ["dataElements(workerProvince)", "ON"],
  ["dataElements(employerCountryCode)", "CAN"],
  ["dataElements(employerProvince)", "ON"],
  ["dataElements(followupAppointment)", "followupAppointment_AsNeeded"],
];

export const countrySelectionFields = [
  "countrySelectId",
  "workerCountrySelectId",
  "employerCountrySelectId",
  "providerCountrySelectId",
];

export const radioButtonFields = [
  "BendTwist",
  "Climb",
  "Kneel",
  "Lift",
  "OperateHeavyEquipment",
  "OperateMotorVehicle",
  "PushPull",
  "Sit",
  "Stand",
  "UsePublicTransportation",
  "UseUpperExtremities",
  "Walk",
];

export const dateFields = [
  "dateOfBirth",
  "accidentDT",
  "serviceDate",
  "RTWResumeDutiesStartDate",
  "RTWModifiedDutiesStartDate",
  "nextAppointmentDT",
  "refAppointmentDate",
  "assessmentDate",
  "dateOfAccident",
];

export const featureList = [
  {
    id: "expandWorkingArea",
    label:
      "Expand the form entry working area size to take up more screen space",
  },
  {
    id: "autoClickDisclaimer",
    label: "Auto-click disclaimer if you've clicked it in the past",
  },
  {
    id: "autoFillValues",
    label:
      "Auto-fill sensible default values for claim number, form type, country and province",
  },
  {
    id: "dateSelection",
    label:
      "Add 'TODAY' button to date fields to allow for faster correct date selection",
  },
  {
    id: "countrySelection",
    label: "Move Canada and USA to the top of country selection lists",
  },
  {
    id: "autoClickRadioButtons",
    label: "Auto-click 'No' for functional abilities if not checked",
  },
  {
    id: "discussedRTW",
    label: "Auto-select 'Yes' for 'Discussed Return to Work'",
  },
  {
    id: "doubleNavigation",
    label: "Add navigation buttons to top of page for easier navigation",
  },
  {
    id: "shortcutsTitle",
    label: "Show keyboard shortcuts when hovering over tooltips",
  },
  {
    id: "fixBackButton",
    label:
      "Fix the 'Back' button behavior on the 'What would you like to do?' eProvider Reporting page",
  },
  {
    id: "autoSign",
    label: "Auto-fill signature based on worker name",
  },
  {
    id: "fillProviderLocation",
    label: "Auto-fill Provider and Location details from storage",
  },
  {
    id: "fixCreateForm",
    label: "Fix Create a new Form functionality in eProvider Reporting",
  },
  {
    id: "selectAction",
    label:
      "Automate selecting create a new form (the most common action), and if editing a form selects a location",
  },
  {
    id: "notifyIfInvalidCharacters",
    label:
      "Adds validity checks while typing to alert if the invalid characters <, >, and & are being inputted.",
  },
  {
    id: "fixTextboxes",
    label: "Fix textbox sizing and functionality so that it is more intuitive.",
  },
];

export const storageConfig = {
  savedProviders: storage.defineItem<Provider[]>("local:savedProviders", {
    fallback: [],
    version: 3,
    migrations: {
      2: (
        oldProviders: ProfileMap<Omit<Provider, "type">>
      ): ProfileMap<Provider> => {
        return Object.fromEntries(
          Object.entries(oldProviders).map(([key, value]) => [
            key,
            { ...value, type: "provider" },
          ])
        );
      },
      3: (oldProviders: ProfileMap<Provider>): Provider[] => {
        return Object.values(oldProviders).sort((a, b) =>
          a.profileName.localeCompare(b.profileName, undefined, {
            numeric: true,
            sensitivity: "base",
          })
        );
      },
    },
  }),
  savedLocations: storage.defineItem<Location[]>("local:savedLocations", {
    fallback: [],
    version: 3,
    migrations: {
      2: (
        oldLocations: ProfileMap<Omit<Location, "type">>
      ): ProfileMap<Location> => {
        return Object.fromEntries(
          Object.entries(oldLocations).map(([key, value]) => [
            key,
            { ...value, type: "location" },
          ])
        );
      },
      3: (oldProviders: ProfileMap<Location>): Location[] => {
        return Object.values(oldProviders).sort((a, b) =>
          a.profileName.localeCompare(b.profileName, undefined, {
            numeric: true,
            sensitivity: "base",
          })
        );
      },
    },
  }),
  lastProviderName: storage.defineItem<string | undefined>(
    "session:lastProviderName",
    {
      fallback: undefined,
    }
  ),
  lastLocationName: storage.defineItem<string | undefined>(
    "session:lastLocationName",
    {
      fallback: undefined,
    }
  ),
  settings: storage.defineItem<Record<string, boolean>>("local:settings", {
    fallback: Object.fromEntries(
      featureList.map((feature) => [feature.id, true])
    ),
  }),
};
