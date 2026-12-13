/**
 * All content-script features, in the order they run and appear on the
 * options page. To add one: create a module with `defineFeature` and list it here.
 */
import expandWorkingArea from "./expand-working-area";
import disclaimer from "./disclaimer";
import defaultValues from "./default-values";
import dateShortcuts from "./date-shortcuts";
import countryOrder from "./country-order";
import functionalAbilities from "./functional-abilities";
import discussedRtw from "./discussed-rtw";
import doubleNavigation from "./double-navigation";
import shortcutTitles from "./shortcut-titles";
import backButton from "./back-button";
import workerSignature from "./worker-signature";
import providerLocation from "./provider-location";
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
  backButton,
  shortcutTitles,
  createForm,
  selectAction,
  providerLocation,
  disclaimer,
  workerSignature,
];

/** Order on the options page. */
export const featuresForDisplay = [
  expandWorkingArea,
  disclaimer,
  defaultValues,
  dateShortcuts,
  countryOrder,
  functionalAbilities,
  discussedRtw,
  doubleNavigation,
  shortcutTitles,
  backButton,
  workerSignature,
  providerLocation,
  createForm,
  selectAction,
  invalidCharacters,
  textboxes,
];

export { isEnabled, type Feature } from "./define";
