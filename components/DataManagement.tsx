import { storage } from "wxt/utils/storage";
import { browser, type Browser } from "wxt/browser";
import toCapitalize from "@/utils/toCapitalize";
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
        throw Error("Invalid backup file: missing required fields.");
      }

      setImportData(data);

      const [savedProviders, savedLocations] = await storage.getItems([
        "local:savedProviders",
        "local:savedLocations",
      ]);

      if (savedProviders?.value || savedLocations?.value) {
        setShowImportConfirmDialog(true);
      } else {
        // Pass the data directly: `importData` state is not updated until the
        // next render, so reading it here would always be undefined.
        await proceedWithImport(data);
      }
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

  const proceedWithImport = async (data = importData) => {
    try {
      if (!data) throw Error("No data to import");
      const { type, snapshot } = data;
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
            Download a backup of all your provider and location profiles as a
            JSON file.
          </p>
        </CardHeader>
        <CardContent className="mb-5">
          <Button
            className="mx-1"
            onClick={() => handleExportData(Data.Providers)}
          >
            <ContactRound /> Export Providers
          </Button>
          <Button
            className="mx-1"
            onClick={() => handleExportData(Data.Locations)}
          >
            <Hospital /> Export Locations
          </Button>
          <Button
            className="mx-1"
            onClick={() => handleExportData(Data.Snapshot)}
          >
            <Download /> Export All
          </Button>
        </CardContent>
        <CardHeader>
          <h3 className="scroll-m-20 text-2xl font-semibold tracking-tight">
            Import Profiles
          </h3>
          <p className="mb-3 text-lg/7 has-[em]:text-center">
            Restore profiles from a previously exported backup file.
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
          <AlertDialogAction onClick={() => proceedWithImport()}>
            Import and Overwrite
          </AlertDialogAction>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
