import fs from "node:fs";
import path from "node:path";

// --- Configuration ---
const SOURCE_DIRS = ["components", "assets", "entrypoints"];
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
    const relativeFilePaths = fs.readdirSync(sourceDirAbs, {
      recursive: true,
      encoding: "utf8",
    });

    relativeFilePaths.forEach((relativePath) => {
      const filePathAbs = path.join(sourceDirAbs, relativePath);

      try {
        const stat = fs.statSync(filePathAbs);
        if (
          !stat.isFile() ||
          !INCLUDE_EXTENSIONS.includes(path.extname(relativePath).toLowerCase())
        ) {
          return;
        }

        const parsedPath = path.parse(relativePath);

        const sourceDirBaseSanitized = sourceDirRel.replace(/\s+/g, SEPARATOR);

        const relativeBasePath = parsedPath.dir
          ? path.join(parsedPath.dir, parsedPath.name)
          : parsedPath.name;
        const relativePathSanitized = relativeBasePath
          .replace(new RegExp(`\\${path.sep}`, "g"), SEPARATOR)
          .replace(/\s+/g, SEPARATOR);

        const newFilenameBase = `${sourceDirBaseSanitized}${SEPARATOR}${relativePathSanitized}`;

        const newFilename = `${newFilenameBase}.${OUTPUT_EXT}`;
        const targetFilePath = path.join(TARGET_DIR_ABS, newFilename);

        fs.copyFileSync(filePathAbs, targetFilePath);
        console.log(
          `  Copied: '${filePathAbs}' -> '${targetFilePath}' (as .${OUTPUT_EXT})`
        );
        fileCount++;
      } catch (fileError) {
        if (fileError.code === "ENOENT") {
          console.warn(
            `  Warning: File not found during processing, may have been deleted: '${filePathAbs}'`
          );
        } else if (fileError.code === "EACCES") {
          console.error(
            `  Error: Permission denied for file '${filePathAbs}'. Check read permissions.`
          );
        } else {
          console.error(`  Error processing file '${filePathAbs}':`, fileError);
        }
        process.exit(1); // Optional: stop on first error
      }
    });
  } catch (readError) {
    if (readError.code === "EACCES") {
      console.error(
        `Error: Permission denied reading directory '${sourceDirAbs}'.`
      );
    } else {
      console.error(`Error reading directory '${sourceDirAbs}'.`, readError);
    }
  }

  console.log(`Finished processing: '${sourceDirAbs}'`);
});

console.log("File preparation complete.");
if (fileCount === 0) {
  console.warn(
    `Warning: No files matching ${INCLUDE_EXTENSIONS.join(", ")} were found in the specified source directories.`
  );
} else {
  console.log(
    `Copied ${fileCount} files and renamed them into '${TARGET_DIR_ABS}' with the '.${OUTPUT_EXT}' extension.`
  );
}
console.log(
  "You can now navigate to the '.ai' directory and upload its contents to Google AI Studio."
);
console.log(
  `IMPORTANT: Since the files are now '.${OUTPUT_EXT}', explicitly tell Gemini in your prompt that the content is TypeScript/TSX code for best analysis.`
);

process.exit(0);
