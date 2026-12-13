import type { ContentScriptContext } from "wxt/utils/content-script-context";

export interface FeatureContext {
  /** WXT's content-script context: use it for listeners that must be removed on reload. */
  ctx?: ContentScriptContext;
}

export interface Feature {
  /** Stable id: the key in `local:settings`. Never rename without a migration. */
  id: string;
  /** Shown on the options page. Canadian spelling. */
  label: string;
  /** Used when the user has never toggled this feature. */
  defaultEnabled: boolean;
  /** Optional page filter; the feature runs everywhere on the portal if omitted. */
  appliesTo?: (location: Location) => boolean;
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
