import type { ContentScriptContext } from "wxt/utils/content-script-context";

export interface FeatureContext {
  /** WXT's content-script context: use it for listeners that must be removed on reload. */
  ctx?: ContentScriptContext;
}

export const featureGroups = {
  reach: "Getting to the form",
  fill: "Filling in the form",
  page: "Page layout and checks",
} as const;

export type FeatureGroup = keyof typeof featureGroups;

export interface Feature {
  /** Stable id: the key in `local:settings`. Never rename without a migration. */
  id: string;
  /** Short name on the options page, in sentence case. Canadian spelling. */
  label: string;
  /** One line under the name: what it does, in plain words. */
  description: string;
  /** Where it acts; groups the options page. */
  group: FeatureGroup;
  /** Used when the user has never toggled this feature. */
  defaultEnabled: boolean;
  /** Optional page filter; the feature runs everywhere on the portal if omitted. */
  appliesTo?: (location: Location) => boolean;
  /**
   * Fills in the form or adds controls to it. Not run on pages that show the
   * form read-only, for review (see `runFeatures`).
   */
  editsForm?: boolean;
  run: (context: FeatureContext) => void | Promise<void>;
}

export function defineFeature(feature: Feature): Feature {
  return feature;
}

export function isEnabled(
  settings: Record<string, boolean>,
  feature: Pick<Feature, "id" | "defaultEnabled">
) {
  return settings[feature.id] ?? feature.defaultEnabled;
}
