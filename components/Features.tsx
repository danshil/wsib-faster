import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { featureGroups, featuresForDisplay, isEnabled } from "@/features";
import type { FeatureGroup } from "@/features/define";
import { storageConfig } from "@/shared/storage";
import { SettingsGroup, SettingsRow, SettingsSection } from "./SettingsPanel";

export default function Features() {
  const [settings, setSettings] = useState<Record<string, boolean>>({});

  useEffect(() => {
    storageConfig.settings.getValue().then(setSettings);
    return storageConfig.settings.watch((value) => setSettings(value ?? {}));
  }, []);

  const toggleFeature = (id: string, enabled: boolean) => {
    const next = { ...settings, [id]: enabled };
    setSettings(next);
    storageConfig.settings.setValue(next);
  };

  return (
    <SettingsSection
      title="Features"
      description="Changes apply the next time a portal page loads."
    >
      {(Object.keys(featureGroups) as FeatureGroup[]).map((group) => (
        <SettingsGroup key={group} title={featureGroups[group]}>
          {featuresForDisplay
            .filter((feature) => feature.group === group)
            .map((feature) => (
              <SettingsRow
                key={feature.id}
                htmlFor={feature.id}
                title={feature.label}
                description={feature.description}
                control={
                  <Switch
                    id={feature.id}
                    checked={isEnabled(settings, feature)}
                    onCheckedChange={(on) => toggleFeature(feature.id, on)}
                  />
                }
              />
            ))}
        </SettingsGroup>
      ))}
    </SettingsSection>
  );
}
