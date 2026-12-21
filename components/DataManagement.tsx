import { storage } from "wxt/utils/storage";
import { storageConfig } from "@/shared/storage";
import { features, isEnabled } from "@/features";
import {
  createBackup,
  mergeByName,
  mergeMedications,
  readBackup,
  type BackupKind,
  type ReadBackup,
} from "@/shared/backup";
import { useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Download, Trash2, Upload } from "lucide-react";
import { SettingsGroup, SettingsRow, SettingsSection } from "./SettingsPanel";
import { Toaster } from "./ui/sonner";
import { toast } from "sonner";
import { useFileDrop } from "@/hooks/useFileDrop";
import toCapitalize from "@/utils/toCapitalize";

type Pending = {
  read: ReadBackup;
  summary: string;
  /** Existing profiles the import would replace. */
  replaced: number;
  apply: () => Promise<void>;
};

function plural(n: number, word: string) {
  if (n === 1) return `1 ${word}`;
  return `${n} ${word.endsWith("y") ? word.slice(0, -1) + "ies" : word + "s"}`;
}

function describeMerge(
  { added, replaced }: { added: number; replaced: number },
  noun: string
) {
  const parts = [
    added && plural(added, `new ${noun}`),
    replaced && `${replaced} ${noun}${replaced === 1 ? "" : "s"} replaced`,
  ].filter(Boolean);
  return parts.length ? parts.join(" and ") : `no ${noun}s`;
}

/** Saves a file with a plain download link: no extra permission needed. */
function saveFile(name: string, contents: string) {
  const url = URL.createObjectURL(
    new Blob([contents], { type: "application/json" })
  );
  const link = Object.assign(document.createElement("a"), {
    href: url,
    download: name,
  });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Works out what an import would change, without changing anything yet. */
async function planImport(read: ReadBackup): Promise<Pending> {
  const [providers, locations, medications, settings] = await Promise.all([
    storageConfig.savedProviders.getValue(),
    storageConfig.savedLocations.getValue(),
    storageConfig.savedMedications.getValue(),
    storageConfig.settings.getValue(),
  ]);
  const p = read.providers && mergeByName(providers, read.providers);
  const l = read.locations && mergeByName(locations, read.locations);
  const m = read.medications && mergeMedications(medications, read.medications);

  const parts = [
    p && describeMerge(p, "provider"),
    l && describeMerge(l, "location"),
    m &&
      (m.added
        ? plural(m.added, "new saved medication")
        : "no new saved medications"),
    read.settings && "feature settings",
  ].filter(Boolean);

  return {
    read,
    summary: parts.length ? parts.join(", ") : "nothing",
    replaced: (p?.replaced ?? 0) + (l?.replaced ?? 0),
    async apply() {
      await Promise.all([
        p && storageConfig.savedProviders.setValue(p.merged),
        l && storageConfig.savedLocations.setValue(l.merged),
        m && storageConfig.savedMedications.setValue(m.merged),
        read.settings &&
          storageConfig.settings.setValue({ ...settings, ...read.settings }),
      ]);
    },
  };
}

export default function DataManagement() {
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [pending, setPending] = useState<Pending>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleExportData(kind: BackupKind) {
    try {
      const [providers, locations, medications, settings] = await Promise.all([
        storageConfig.savedProviders.getValue(),
        storageConfig.savedLocations.getValue(),
        storageConfig.savedMedications.getValue(),
        storageConfig.settings.getValue(),
      ]);
      const backup = createBackup(kind, {
        providers,
        locations,
        medications,
        // Every feature's on/off state, defaults included (storage keeps
        // only the switches changed), so a restore sets them all.
        settings: Object.fromEntries(
          features.map((f) => [f.id, isEnabled(settings, f)])
        ),
      });
      const day = backup.exportDate.split("T")[0];
      saveFile(
        `wsib-faster-backup-${kind}-${day}.json`,
        JSON.stringify(backup)
      );
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("Export failed");
    }
  }

  async function finishImport(plan: Pending) {
    try {
      await plan.apply();
      const { needsFixing, skipped, skippedMedications } = plan.read;
      const skippedNote =
        [
          skipped &&
            `${plural(skipped, "entry")} in the file ${skipped === 1 ? "was not a profile" : "were not profiles"} and ${skipped === 1 ? "was" : "were"} skipped.`,
          skippedMedications &&
            `${plural(skippedMedications, "saved medication")} broke the box limits and ${skippedMedications === 1 ? "was" : "were"} skipped.`,
        ]
          .filter(Boolean)
          .join(" ") || undefined;

      if (needsFixing.length === 0) {
        toast.success(`Imported ${plan.summary}.`, {
          description: skippedNote,
        });
        return;
      }
      // Stays until closed: these profiles need the user's attention.
      toast.warning(
        `Imported ${plan.summary}. ${plural(needsFixing.length, "profile")} ${needsFixing.length === 1 ? "needs" : "need"} fixing in the side panel:`,
        {
          duration: Infinity,
          closeButton: true,
          description: (
            <ul className="mt-1 list-disc pl-4">
              {needsFixing.map((p) => (
                <li key={p.type + p.profileName}>
                  {toCapitalize(p.type)} “{p.profileName}”:{" "}
                  {p.problems.join("; ")}
                </li>
              ))}
              {skippedNote && <li>{skippedNote}</li>}
            </ul>
          ),
        }
      );
    } catch (error) {
      console.error("Import failed:", error);
      toast.error("An error occurred during the import.");
    } finally {
      setPending(undefined);
    }
  }

  async function importFile(file: File) {
    try {
      if (!file.name.toLowerCase().endsWith(".json")) {
        throw new Error("Choose a .json backup file from WSIB Faster.");
      }
      const plan = await planImport(readBackup(JSON.parse(await file.text())));
      // Ask first only when the import would replace something.
      if (plan.replaced > 0) setPending(plan);
      else await finishImport(plan);
    } catch (error) {
      console.error("Import failed:", error);
      toast.error(
        error instanceof SyntaxError
          ? "This file is not a WSIB Faster backup."
          : error instanceof Error
            ? error.message
            : "Failed to import data"
      );
    }
  }

  const isDragging = useFileDrop(importFile);

  const handleImportData = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) await importFile(file);
    // Reset the file input so the same file can be chosen again.
    event.target.value = "";
  };

  const handleClearAllData = async () => {
    try {
      await storage.clear("local");
      toast.success("All data deleted.");
    } catch (error) {
      console.error("Clear failed:", error);
      toast.error("Could not delete the data. Try again.");
    } finally {
      setShowClearDialog(false);
    }
  };

  return (
    <SettingsSection title="Profiles and backups">
      <SettingsGroup>
        <SettingsRow
          title="Back up"
          description="Download your providers, locations, saved medications or feature settings as a file. “Everything” has all four."
          control={
            <>
              <Button
                variant="outline"
                onClick={() => handleExportData("providers")}
              >
                <Download /> Providers
              </Button>
              <Button
                variant="outline"
                onClick={() => handleExportData("locations")}
              >
                <Download /> Locations
              </Button>
              <Button
                variant="outline"
                onClick={() => handleExportData("medications")}
              >
                <Download /> Medications
              </Button>
              <Button
                variant="outline"
                onClick={() => handleExportData("features")}
              >
                <Download /> Features
              </Button>
              <Button onClick={() => handleExportData("snapshot")}>
                <Download /> Everything
              </Button>
            </>
          }
        />
        <SettingsRow
          title="Restore from a backup"
          description="Adds the profiles and saved medications in the file, and applies any feature settings in it. A profile with the same name as yours replaces it; your others are kept. You can also drop the file anywhere on this page."
          control={
            <>
              <input
                className="hidden"
                id="input-file"
                type="file"
                accept=".json"
                ref={fileInputRef}
                onChange={handleImportData}
              />
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload /> Choose file
              </Button>
            </>
          }
        />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow
          title="Delete all data"
          description="Removes every profile, saved medication and setting from this browser. Back up first: this can't be undone."
          control={
            <Button
              variant="destructive"
              onClick={() => setShowClearDialog(true)}
            >
              <Trash2 /> Delete all data
            </Button>
          }
        />
      </SettingsGroup>

      <Toaster position="top-center" />

      {isDragging && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-(--brand-purple)/95 p-8 backdrop-blur-sm"
        >
          <div className="flex flex-col items-center gap-3 rounded-lg border-4 border-dashed border-(--brand-wsib-green) px-16 py-12 text-center text-white">
            <Upload className="size-12" />
            <p className="text-2xl font-semibold">Drop to import</p>
            <p className="text-lg">
              Profiles with the same name are replaced; others are kept.
            </p>
          </div>
        </div>
      )}

      <AlertDialog open={showClearDialog} onOpenChange={setShowClearDialog}>
        <AlertDialogContent className="select-none">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all data?</AlertDialogTitle>
            <AlertDialogDescription>
              Every profile, saved medication and feature setting will be
              removed from this browser. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleClearAllData}
              className={buttonVariants({ variant: "destructive" })}
            >
              Delete all data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={pending !== undefined}
        onOpenChange={(open) => !open && setPending(undefined)}
      >
        <AlertDialogContent className="select-none">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Replace profiles with the same name?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This file has {pending?.summary}. Profiles in the file replace
              your profiles with the same name. Your other profiles are kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => pending && finishImport(pending)}>
              Import and replace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsSection>
  );
}
