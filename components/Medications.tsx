import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MedicationSchema } from "@/shared/schemas";
import {
  addMedication,
  medicationFields,
  medicationKey,
  medicationLabel,
  replaceMedication,
  sameMedication,
  type Medication,
} from "@/shared/medications";
import { storageConfig } from "@/shared/storage";
import { SettingsGroup, SettingsRow, SettingsSection } from "./SettingsPanel";

const saved = storageConfig.savedMedications;

function EditRow({
  medication,
  onDone,
}: {
  medication: Medication;
  onDone: () => void;
}) {
  const [draft, setDraft] = useState(medication);
  const [problem, setProblem] = useState<string>();

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const parsed = MedicationSchema.safeParse(draft);
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]?.message);
      return;
    }
    await saved.setValue(
      replaceMedication(await saved.getValue(), medication, parsed.data)
    );
    onDone();
  }

  return (
    <form
      onSubmit={save}
      onKeyDown={(e) => e.key === "Escape" && onDone()}
      className="grid gap-2 px-4 py-3"
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr]">
        {medicationFields.map((f, i) => (
          <label key={f.key} className="grid gap-1 text-sm">
            <span className="text-muted-foreground">{f.label}</span>
            <Input
              autoFocus={i === 0}
              maxLength={f.max}
              value={draft[f.key]}
              onChange={(e) => {
                setDraft({ ...draft, [f.key]: e.target.value });
                setProblem(undefined);
              }}
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {problem && (
          <p role="alert" className="text-destructive mr-auto text-sm">
            {problem}
          </p>
        )}
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit">Save</Button>
      </div>
    </form>
  );
}

export default function Medications() {
  const [list, setList] = useState<Medication[]>([]);
  const [editing, setEditing] = useState<Medication>();

  useEffect(() => {
    saved.getValue().then(setList);
    return saved.watch((value) => setList(value ?? []));
  }, []);

  async function remove(medication: Medication) {
    await saved.setValue(
      (await saved.getValue()).filter((m) => !sameMedication(m, medication))
    );
    toast(`Deleted ${medicationLabel(medication)}`, {
      action: {
        label: "Undo",
        onClick: async () =>
          saved.setValue(
            addMedication(await saved.getValue(), medication).list
          ),
      },
    });
  }

  return (
    <SettingsSection
      title="Saved medications"
      description="Save a row on Form 8's Treatment page to add it here."
    >
      <SettingsGroup>
        {list.length === 0 && (
          <p className="text-muted-foreground px-4 py-3 text-sm">
            No saved medications yet.
          </p>
        )}
        {list.map((m) => {
          const label = medicationLabel(m);
          return editing && sameMedication(editing, m) ? (
            <EditRow
              key={medicationKey(m)}
              medication={m}
              onDone={() => setEditing(undefined)}
            />
          ) : (
            <SettingsRow
              key={medicationKey(m)}
              title={label}
              control={
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(m)}
                    aria-label={`Edit ${label}`}
                  >
                    <Pencil /> Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => remove(m)}
                    aria-label={`Delete ${label}`}
                    title="Delete"
                  >
                    <Trash2 />
                  </Button>
                </>
              }
            />
          );
        })}
      </SettingsGroup>
    </SettingsSection>
  );
}
