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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ContactRound,
  Hospital,
  Shredder,
  Upload,
  Download,
} from "lucide-react";
import { Toaster } from "./ui/sonner";
import { toast } from "sonner";

enum Data {
  Providers = "providers",
  Locations = "locations",
  Snapshot = "snapshot",
}

type ExportData = {
  type: Data;
  snapshot: Record<string, unknown>;
  exportDate: string;
};

export default function DataManagement() {
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [showImportConfirmDialog, setShowImportConfirmDialog] = useState(false);
  const [importData, setImportData] = useState<ExportData>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleExportData(type: Data) {
    try {
      let snapshot;
      switch (type) {
        case Data.Providers:
          snapshot = await storage.snapshot("local", {
            excludeKeys: ["legalContent", "savedLocations"],
          });
          break;
        case Data.Locations:
          snapshot = await storage.snapshot("local", {
            excludeKeys: ["legalContent", "savedProviders"],
          });
          break;
        case Data.Snapshot:
          snapshot = await storage.snapshot("local");
          break;
        default:
          throw new Error("Invalid export type");
      }

      const exportDate = new Date().toISOString();

      const exportData: ExportData = {
        type,
        snapshot,
        exportDate,
      };

      const dataStr = JSON.stringify(exportData);
      const blob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);

      const downloadId = await browser.downloads.download({
        filename: `wsib-faster-backup-${type}-${exportDate.split("T")[0]}.json`,
        saveAs: true,
        url,
      });

      URL.revokeObjectURL(url);

      const onDownloadChanged = (delta: Browser.downloads.DownloadDelta) => {
        if (delta.id === downloadId && delta.state) {
          if (delta.state.current === "complete") {
            toast.success(`${toCapitalize(type)} data exported successfully`);
            browser.downloads.onChanged.removeListener(onDownloadChanged);
          } else if (delta.state.current === "interrupted") {
            browser.downloads.onChanged.removeListener(onDownloadChanged);
          }
        }
      };
      browser.downloads.onChanged.addListener(onDownloadChanged);
    } catch (error) {
      console.error("Export failed:", error);
      toast.error(`Export failed`);
    }
  }

  const handleImportData = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    try {
      const file = event.target.files?.[0];
      if (!file) return;

      const data = JSON.parse(await file.text());

      if (!data.type || !data.snapshot) {
        throw new Error("Invalid backup file: missing required fields.");
      }

      setImportData(data);
      setShowImportConfirmDialog(true);
    } catch (error) {
      console.error("Import failed:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to import data"
      );
    } finally {
      // Reset file input to allow re-uploading the same file
      event.target.value = "";
    }
  };

  const proceedWithImport = async () => {
    if (!importData) return;

    try {
      const { type, snapshot } = importData;
      await storage.restoreSnapshot("local", snapshot);
      toast.success(`${toCapitalize(type)} data imported successfully`);
    } catch (error) {
      console.error("Import process failed:", error);
      toast.error("An error occurred during the import process.");
    } finally {
      setShowImportConfirmDialog(false);
    }
  };

  const handleClearAllData = async () => {
    try {
      storage.clear("local");
      toast.success("All data has been cleared.");
    } catch (error) {
      console.error("Clear failed:", error);
      toast.error("Failed to clear data. Please try again.");
    } finally {
      setShowClearDialog(false);
    }
  };

  return (
    <>
      <Card className="select-none">
        <CardHeader>
          <CardTitle>Data Management</CardTitle>
          <CardDescription>
            Export, import, or delete your profiles
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Card className="dark:bg-muted bg-muted">
            <CardHeader>
              <CardTitle>Export Profiles</CardTitle>
              <CardDescription>
                Download a backup of all your provider and location profiles as
                a JSON file.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex gap-1">
              <Button onClick={() => handleExportData(Data.Providers)}>
                <ContactRound /> Export Providers
              </Button>
              <Button onClick={() => handleExportData(Data.Locations)}>
                <Hospital /> Export Locations
              </Button>
              <Button onClick={() => handleExportData(Data.Snapshot)}>
                <Download /> Export All
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Import Profiles</CardTitle>
              <CardDescription>
                Restore profiles from a previously exported backup file.
              </CardDescription>
            </CardHeader>
            <CardContent>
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
          </Card>
          <Card className="bg-red-300 dark:bg-red-950">
            <CardHeader>
              <CardTitle>Delete All Data</CardTitle>
              <CardDescription>This action cannot be undone.</CardDescription>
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
          </Card>
        </CardContent>
      </Card>

      <Toaster position="top-center" />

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
        open={showImportConfirmDialog}
        onOpenChange={setShowImportConfirmDialog}
      >
        <AlertDialogContent className="select-none">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Import</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to import data. If any items in the backup file have
              the same name as existing items, they will be overwritten. Do you
              want to proceed?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogAction onClick={proceedWithImport}>
            Import and Overwrite
          </AlertDialogAction>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
