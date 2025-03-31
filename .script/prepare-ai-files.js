import fs from "node:fs";
import path from "node:path";

// --- Configuration ---
const SOURCE_DIRS = ["components", "assets", "entrypoints"];
const ROOT_FILES_TO_COPY = ["package.json", "tsconfig.json", "wxt.config.ts"];
const TARGET_DIR_NAME = ".ai";
const SEPARATOR = "_";
const OUTPUT_EXT = "txt";
const INCLUDE_EXTENSIONS = [".ts", ".tsx"];
// --- End Configuration ---

const BASE_DIR = process.cwd();
const TARGET_DIR_ABS = path.join(BASE_DIR, TARGET_DIR_NAME);

function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    console.log(`Ensuring target directory exists: '${dirPath}'`);
    try {
      fs.mkdirSync(dirPath, { recursive: true });
    } catch (err) {
      console.error(
        `Error: Could not create target directory '${dirPath}'. Check permissions.`,
        err
      );
      process.exit(1);
    }
  } else if (!fs.statSync(dirPath).isDirectory()) {
    console.error(`Error: '${dirPath}' exists but is not a directory.`);
    process.exit(1);
  }
  console.log("Target directory ready.");
}

// --- Script Logic ---
ensureDirectoryExists(TARGET_DIR_ABS);
console.log("Starting file processing...");
let fileCount = 0;

// 1. Process Source Directories
console.log("--- Processing Source Directories ---");
SOURCE_DIRS.forEach((sourceDirRel) => {
  const sourceDirAbs = path.join(BASE_DIR, sourceDirRel);

  if (
    !fs.existsSync(sourceDirAbs) ||
    !fs.statSync(sourceDirAbs).isDirectory()
  ) {
    console.warn(
      `Warning: Source directory '${sourceDirAbs}' not found or is not a directory. Skipping.`
    );
    return;
  }

  console.log(`Processing files in: '${sourceDirAbs}'`);

  try {
    // Use recursive: true WITHOUT withFileTypes.
    // This returns relative path strings like 'subdir/file.ts'
    const relativeFilePaths = fs.readdirSync(sourceDirAbs, {
      recursive: true, // Requires Node v18.17.0+ or v20.1.0+
      encoding: "utf8",
    });

    relativeFilePaths.forEach((relativePath) => {
      // Construct the full absolute path to the source file
      const filePathAbs = path.join(sourceDirAbs, relativePath);

      try {
        // Check if it's a file and has the desired extension
        const stat = fs.statSync(filePathAbs); // Need stat to confirm it's a file
        if (
          !stat.isFile() ||
          !INCLUDE_EXTENSIONS.includes(path.extname(relativePath).toLowerCase())
        ) {
          // Skip directories encountered or files with wrong extension
          return;
        }

        // relativePath already contains the path relative to sourceDirAbs (e.g., 'button/index.tsx')
        const parsedPath = path.parse(relativePath);

        const sourceDirBaseSanitized = sourceDirRel.replace(/\s+/g, SEPARATOR);

        // Construct relative path without extension for the filename base
        // Combine directory (if any) and name from the parsed relative path
        const relativeBasePath = parsedPath.dir
          ? path.join(parsedPath.dir, parsedPath.name)
          : parsedPath.name;

        // Sanitize the relative path for the target filename
        const relativePathSanitized = relativeBasePath
          .replace(new RegExp(`\\${path.sep}`, "g"), SEPARATOR) // Replace path separators
          .replace(/\s+/g, SEPARATOR); // Replace spaces

        // Construct the final base name for the target file
        const newFilenameBase = `${sourceDirBaseSanitized}${SEPARATOR}${relativePathSanitized}`;

        const newFilename = `${newFilenameBase}.${OUTPUT_EXT}`;
        const targetFilePath = path.join(TARGET_DIR_ABS, newFilename);

        fs.copyFileSync(filePathAbs, targetFilePath);
        console.log(
          `  Copied: '${filePathAbs}' -> '${targetFilePath}' (as .${OUTPUT_EXT})`
        );
        fileCount++;
      } catch (fileError) {
        // Handle potential errors during individual file processing
        if (fileError.code === "ENOENT") {
          // This might happen if the file is deleted between readdir and stat/copy
          console.warn(
            `  Warning: File not found during processing (maybe deleted): '${filePathAbs}'`
          );
        } else if (fileError.code === "EACCES") {
          console.error(
            `  Error: Permission denied for file '${filePathAbs}'. Check read/write permissions.`
          );
          process.exit(1); // Exit on permission error
        } else {
          console.error(`  Error processing file '${filePathAbs}':`, fileError);
          process.exit(1); // Exit on other file errors
        }
      }
    });
  } catch (readError) {
    if (readError.code === "EACCES") {
      console.error(
        `Error: Permission denied reading directory '${sourceDirAbs}'.`
      );
    } else if (
      readError.message &&
      readError.message.includes("recursive") &&
      (readError.code === "ERR_FEATURE_UNAVAILABLE" ||
        readError.code === "EINVAL" ||
        readError.code === "UNKNOWN")
    ) {
      // Different Node versions might throw different errors for unsupported options
      console.error(
        `Error: The 'recursive' option for readdirSync requires Node.js v18.17.0+ or v20.1.0+. Your current Node.js version might not support it. Please upgrade Node.js or modify the script to manually recurse directories.`
      );
      process.exit(1);
    } else {
      console.error(`Error reading directory '${sourceDirAbs}':`, readError);
    }
    process.exit(1); // Exit on directory read error
  }

  console.log(`Finished processing: '${sourceDirAbs}'`);
});
console.log("--- Finished Processing Source Directories ---");

// 2. Process Specific Root Files
console.log("\n--- Processing Root Files ---");
ROOT_FILES_TO_COPY.forEach((filename) => {
  const sourceFilePath = path.join(BASE_DIR, filename);

  if (!fs.existsSync(sourceFilePath)) {
    console.warn(`Warning: Root file '${filename}' not found. Skipping.`);
    return;
  }

  try {
    const stat = fs.statSync(sourceFilePath);
    if (!stat.isFile()) {
      console.warn(
        `Warning: '${filename}' exists but is not a file. Skipping.`
      );
      return;
    }

    // Determine the target filename (e.g., package.json -> package.txt)
    const parsedPath = path.parse(filename);
    const targetFilename = `${parsedPath.name}.${OUTPUT_EXT}`; // Use base name + .txt
    const targetFilePath = path.join(TARGET_DIR_ABS, targetFilename);

    fs.copyFileSync(sourceFilePath, targetFilePath);
    console.log(
      `  Copied: '${sourceFilePath}' -> '${targetFilePath}' (as .${OUTPUT_EXT})`
    );
    fileCount++;
  } catch (error) {
    if (error.code === "EACCES") {
      console.error(
        `  Error: Permission denied for root file '${sourceFilePath}'. Check permissions.`
      );
    } else {
      console.error(`  Error processing root file '${sourceFilePath}':`, error);
    }
    process.exit(1); // Exit on error processing root file
  }
});
console.log("--- Finished Processing Root Files ---");

// --- Final Summary ---
console.log("\nFile preparation complete.");
if (fileCount === 0) {
  console.warn(
    `Warning: No files were found and copied from the specified source directories or root file list.`
  );
} else {
  console.log(
    `Copied ${fileCount} files in total into '${TARGET_DIR_ABS}' with the '.${OUTPUT_EXT}' extension.`
  );
}
console.log(
  `You can now navigate to the '${TARGET_DIR_NAME}' directory and upload its contents to the AI.`
);
console.log(
  `IMPORTANT: Since the files are now '.${OUTPUT_EXT}', explicitly tell the AI in your prompt about the original file types (TypeScript/TSX, JSON, etc.) for best analysis.`
);

process.exit(0);
