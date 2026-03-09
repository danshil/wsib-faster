import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Switch, SwitchLabel } from "@/components/ui/switch";

export default function Features() {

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
      <CardContent>
        <SelectionField
          id="disclaimer"
          featureText="Auto-click disclaimer (if you've clicked it in the past)"
        />
      </CardContent>
    </Card>
  );
}

function SelectionField({
  id,
  featureText,
}: {
  id: string;
  featureText: string;
}) {
  return (
    <div className="flex items-center space-x-2">
      <Switch id={id} />
      <SwitchLabel htmlFor={id}>{featureText}</SwitchLabel>
    </div>
  );
}
