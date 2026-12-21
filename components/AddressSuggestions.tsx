import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { storageConfig } from "@/shared/storage";
import { SettingsGroup, SettingsRow, SettingsSection } from "./SettingsPanel";

/** The API key that employer address suggestions need. */
export default function AddressSuggestions() {
  const [saved, setSaved] = useState("");
  const [key, setKey] = useState("");

  useEffect(() => {
    const show = (value: string) => {
      setSaved(value);
      setKey(value);
    };
    storageConfig.googlePlacesKey.getValue().then(show);
    return storageConfig.googlePlacesKey.watch((value) => show(value ?? ""));
  }, []);

  const changed = key.trim() !== saved;

  return (
    <SettingsSection
      title="Employer address suggestions"
      description="Turn these on under Features. Only what you type in the employer's address box is sent to Google, never the patient's details."
    >
      <SettingsGroup>
        <SettingsRow
          htmlFor="google-places-key"
          title="Google Places API key"
          description="From your own Google Cloud project, with “Places API (New)” enabled. Limit the key to that API. Google may charge for use. Not included in backups."
          control={
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                storageConfig.googlePlacesKey.setValue(key.trim());
              }}
            >
              <Input
                id="google-places-key"
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={key}
                onChange={(event) => setKey(event.target.value)}
              />
              <Button type="submit" variant="outline" disabled={!changed}>
                {changed || !saved ? "Save" : "Saved"}
              </Button>
            </form>
          }
        />
      </SettingsGroup>
    </SettingsSection>
  );
}
