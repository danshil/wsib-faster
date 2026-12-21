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
import selectAction from "./select-action";
import invalidCharacters from "./invalid-characters";
import textboxes from "./textboxes";
import employerAddress from "./employer-address";
import provinceFromPostalCode from "./province-from-postal-code";
import { isEnabled, type FeatureContext } from "./define";
import { hasEditableField } from "@/portal/fields";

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
  provinceFromPostalCode,
  employerAddress,
  savedMedications,
  shortcutTitles,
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
  providerLocation,
  profilePicker,
  defaultValues,
  dateShortcuts,
  savedMedications,
  provinceFromPostalCode,
  employerAddress,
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

/**
 * Runs each enabled feature that applies to this page. Features that edit
 * the form are skipped when no field can be edited: WSIB Faster adds nothing
 * to a page that is only for review.
 */
export async function runFeatures(
  settings: Record<string, boolean>,
  context: FeatureContext = {}
) {
  const editable = hasEditableField();
  for (const feature of features) {
    if (!isEnabled(settings, feature)) continue;
    if (feature.appliesTo && !feature.appliesTo(location)) continue;
    if (feature.editsForm && !editable) continue;
    try {
      await feature.run(context);
    } catch (error) {
      // One broken feature (e.g. after a portal change) must not stop the rest.
      console.error(`WSIB Faster: feature "${feature.id}" failed`, error);
    }
  }
}

export { featureGroups, isEnabled, type Feature } from "./define";
