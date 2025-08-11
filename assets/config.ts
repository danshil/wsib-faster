import { ProfileMap, Provider, Location } from "@/assets/types";

export const sensibleDefaultFieldValues: [string, string, boolean][] = [
  ["claimNumber", "NOCLAIM", false],
  ["formType", "Form8", false],
  ["dataElements(countryCode)", "CAN", false],
  ["dataElements(province)", "ON", false],
  ["dataElements(workerCountryCode)", "CAN", false],
  ["dataElements(workerProvince)", "ON", false],
  ["dataElements(employerCountryCode)", "CAN", false],
  ["dataElements(employerProvince)", "ON", false],
  ["dataElements(followupAppointment)", "followupAppointment_AsNeeded", false],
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
    { fallback: {} }
  ),
  savedLocations: storage.defineItem<ProfileMap<Location>>(
    "local:savedLocations",
    { fallback: {} }
  ),
  lastProviderId: storage.defineItem<string>("session:lastProvider", {
    fallback: undefined,
  }),
  lastLocationId: storage.defineItem<string>("session:lastLocation", {
    fallback: undefined,
  }),
  legalContent: storage.defineItem<string>("local:legalContent", {
    fallback: "",
  }),
};
