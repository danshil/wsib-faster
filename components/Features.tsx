import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Switch, SwitchLabel } from "@/components/ui/switch";
import { useEffect, useState } from "react";
import { featuresForDisplay, isEnabled } from "@/features";
import { storageConfig } from "@/shared/storage";

export default function Features() {
  const [settings, setSettings] = useState<Record<string, boolean>>({});

  useEffect(() => {
    storageConfig.settings.getValue().then(setSettings);
  }, []);

  const toggleFeature = (id: string, enabled: boolean) => {
    const newFeatures = { ...settings, [id]: enabled };
    setSettings(newFeatures);
    storageConfig.settings.setValue(newFeatures);
  };

  return (
    <Card className="my-4">
      <CardHeader>
        <h2 className="scroll-m-20 border-b pb-1 text-3xl font-semibold tracking-tight">
          Features
        </h2>
        <p className="text-lg/7 has-[em]:text-center">
          Enable or disable features
        </p>
      </CardHeader>
      <CardContent className="grid gap-4">
        {featuresForDisplay.map((feature) => (
          <SelectionField
            key={feature.id}
            id={feature.id}
            featureText={feature.label}
            checked={isEnabled(settings, feature)}
            onCheckedChange={(enabled) => toggleFeature(feature.id, enabled)}
          />
        ))}
      </CardContent>
    </Card>
  );
}

function SelectionField({
  id,
  featureText,
  checked,
  onCheckedChange,
}: {
  id: string;
  featureText: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center space-x-2">
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <SwitchLabel htmlFor={id}>{featureText}</SwitchLabel>
    </div>
  );
}
