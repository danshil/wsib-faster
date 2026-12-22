import { useEffect, useState } from "react";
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
import { SettingsSection } from "./SettingsPanel";
import ManagedList, { useReportDirty } from "./ManagedList";

const saved = storageConfig.savedMedications;
const empty: Medication = {
  medication: "",
  dose: "",
  frequency: "",
  duration: "",
};

function EditRow({
  medication,
  onDone,
  setDirty,
}: {
  /** Undefined for a new entry. */
  medication: Medication | undefined;
  onDone: () => void;
  setDirty: (dirty: boolean) => void;
}) {
  const [draft, setDraft] = useState<Medication>(medication ?? empty);
  useReportDirty(
    medicationKey(draft) !== medicationKey(medication ?? empty),
    setDirty
  );
  const [problem, setProblem] = useState<string>();

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const parsed = MedicationSchema.safeParse(draft);
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]?.message);
      return;
    }
    const current = await saved.getValue();
    await saved.setValue(
      medication
        ? replaceMedication(current, medication, parsed.data)
        : addMedication(current, parsed.data).list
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
      description="Save a row on Form 8's Treatment page, or add one here."
    >
      <ManagedList
        items={list}
        itemKey={medicationKey}
        title={medicationLabel}
        itemName={medicationLabel}
        renderEditor={(m, close, setDirty) => (
          <EditRow medication={m} onDone={close} setDirty={setDirty} />
        )}
        onDelete={remove}
        addLabel="Add medication"
        emptyText="No saved medications yet."
      />
    </SettingsSection>
  );
}
