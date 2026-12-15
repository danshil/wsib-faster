/**
 * All content-script features, in the order they run and appear on the
 * options page. To add one: create a module with `defineFeature` and list it here.
 */
import expandWorkingArea from "./expand-working-area";
import disclaimer from "./disclaimer";
import defaultValues from "./default-values";
import savedMedications from "./saved-medications";
import dateShortcuts from "./date-shortcuts";
import countryOrder from "./country-order";
import functionalAbilities from "./functional-abilities";
import discussedRtw from "./discussed-rtw";
import doubleNavigation from "./double-navigation";
import shortcutTitles from "./shortcut-titles";
import workerSignature from "./worker-signature";
import providerLocation from "./provider-location";
import profilePicker from "./profile-picker";
import createForm from "./create-form";
import selectAction from "./select-action";
import invalidCharacters from "./invalid-characters";
import textboxes from "./textboxes";

/** Run order (the order the old content script used). */
export const features = [
  textboxes,
  expandWorkingArea,
  doubleNavigation,
  invalidCharacters,
  functionalAbilities,
  discussedRtw,
  countryOrder,
  dateShortcuts,
  defaultValues,
  savedMedications,
  shortcutTitles,
  createForm,
  selectAction,
  providerLocation,
  profilePicker,
  disclaimer,
  workerSignature,
];

/** Order on the options page (shown under their groups). */
export const featuresForDisplay = [
  disclaimer,
  selectAction,
  createForm,
  providerLocation,
  profilePicker,
  defaultValues,
  dateShortcuts,
  savedMedications,
  countryOrder,
  functionalAbilities,
  discussedRtw,
  workerSignature,
  expandWorkingArea,
  doubleNavigation,
  shortcutTitles,
  textboxes,
  invalidCharacters,
];

export { featureGroups, isEnabled, type Feature } from "./define";
