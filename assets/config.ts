import { ProfileMap, Provider, Location } from "@/assets/types";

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

// export const buttonsForShortcut = {
//   editButton: "i",
//   saveButton: "s",
//   submitButton: "b",
//   cancelButton: "c",
//   printViewButton: "p",
//   viewHistoryButton: "w",
//   exitButton: "x",
//   nextButton: "n",
//   previousButton: "u",
//   searchButton: "s",
//   resetButton: "r",
// };

export const storageConfig = {
  savedProviders: storage.defineItem<ProfileMap<Provider>>(
    "local:savedProviders",
    {
      fallback: {},
      version: 2,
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
      },
    }
  ),
  savedLocations: storage.defineItem<ProfileMap<Location>>(
    "local:savedLocations",
    {
      fallback: {},
      version: 2,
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
      },
    }
  ),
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
};
