import { storage } from "wxt/utils/storage";
import { storageConfig } from "@/shared/storage";
import {
  createBackup,
  mergeByName,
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
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  ContactRound,
  Hospital,
  Shredder,
  Upload,
  Download,
} from "lucide-react";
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
  const [providers, locations, settings] = await Promise.all([
    storageConfig.savedProviders.getValue(),
    storageConfig.savedLocations.getValue(),
    storageConfig.settings.getValue(),
  ]);
  const p = read.providers && mergeByName(providers, read.providers);
  const l = read.locations && mergeByName(locations, read.locations);

  const parts = [
    p && describeMerge(p, "provider"),
    l && describeMerge(l, "location"),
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
      const [providers, locations, settings] = await Promise.all([
        storageConfig.savedProviders.getValue(),
        storageConfig.savedLocations.getValue(),
        storageConfig.settings.getValue(),
      ]);
      const backup = createBackup(kind, { providers, locations, settings });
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
      const { needsFixing, skipped } = plan.read;
      const skippedNote = skipped
        ? `${plural(skipped, "entry")} in the file ${skipped === 1 ? "was not a profile" : "were not profiles"} and ${skipped === 1 ? "was" : "were"} skipped.`
        : undefined;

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
      toast.success("All data has been cleared.");
    } catch (error) {
      console.error("Clear failed:", error);
      toast.error("Failed to clear data. Please try again.");
    } finally {
      setShowClearDialog(false);
    }
  };

  return (
    <Card className="my-4">
      <CardHeader>
        <h2 className="scroll-m-20 border-b pb-1 text-3xl font-semibold tracking-tight">
          Data Management
        </h2>
        <p className="text-lg/7 has-[em]:text-center">
          Manage your provider and location profiles for quick form filling.
        </p>
      </CardHeader>

      <CardContent>
        <CardHeader>
          <h3 className="scroll-m-20 text-2xl font-semibold tracking-tight">
            Export Profiles
          </h3>
          <p className="mb-3 text-lg/7 has-[em]:text-center">
            Download your profiles as a JSON file. "Export All" also includes
            your feature settings.
          </p>
        </CardHeader>
        <CardContent className="mb-5">
          <Button
            className="mx-1"
            onClick={() => handleExportData("providers")}
          >
            <ContactRound /> Export Providers
          </Button>
          <Button
            className="mx-1"
            onClick={() => handleExportData("locations")}
          >
            <Hospital /> Export Locations
          </Button>
          <Button className="mx-1" onClick={() => handleExportData("snapshot")}>
            <Download /> Export All
          </Button>
        </CardContent>
        <CardHeader>
          <h3 className="scroll-m-20 text-2xl font-semibold tracking-tight">
            Import Profiles
          </h3>
          <p className="mb-3 text-lg/7 has-[em]:text-center">
            Add profiles from a backup file: choose it, or drop it anywhere on
            this page. A profile with the same name as one you already have
            replaces it; your other profiles are kept.
          </p>
        </CardHeader>
        <CardContent className="mb-5">
          <input
            className="hidden"
            id="input-file"
            type="file"
            accept=".json"
            ref={fileInputRef}
            onChange={handleImportData}
          />
          <Button onClick={() => fileInputRef.current?.click()}>
            <Upload /> Import from File
          </Button>
        </CardContent>
        <CardHeader>
          <h3 className="scroll-m-20 text-2xl font-semibold tracking-tight">
            Delete All Data
          </h3>
          <p className="mb-3 text-lg/7 has-[em]:text-center">
            This action cannot be undone.
          </p>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            onClick={() => setShowClearDialog(true)}
          >
            <Shredder />
            Clear All Data
          </Button>
        </CardContent>
      </CardContent>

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
            <AlertDialogTitle>Clear All Data?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all profiles. This action cannot be
              undone. Consider exporting your data first as a backup.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogAction
            onClick={handleClearAllData}
            className={buttonVariants({ variant: "destructive" })}
          >
            Clear All Data
          </AlertDialogAction>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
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
          <AlertDialogAction onClick={() => pending && finishImport(pending)}>
            Import
          </AlertDialogAction>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
