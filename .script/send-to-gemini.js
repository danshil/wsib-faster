import { GoogleGenAI } from "@google/genai";
import fsPromises from "node:fs/promises";
import fs from "node:fs";
import path from "node:path";

// --- Configuration ---
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL_NAME = "gemini-2.5-pro-exp-03-25";
const AI_DIR_NAME = ".ai";
const FILES_TO_INCLUDE = ["package.json", "tsconfig.json"];
const PROMPT_MESSAGE = `
Analyze the following project files for potential improvements, best practices adherence, consistency, and any obvious bugs or anti-patterns.
The files with the '.txt' extension originated from '.ts' or '.tsx' files.
Provide a summary of your findings.
`;
// --- End Configuration ---

if (!API_KEY) {
  console.error(
    "Error: API key not found. Set the WXT_PROFILE_NAME_PROVIDER environment variable."
  );
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

async function readFileContent(filePath) {
  try {
    const absolutePath = path.resolve(process.cwd(), filePath);
    console.log(`  Reading file: ${absolutePath}`);
    const content = await fsPromises.readFile(absolutePath, "utf8");
    return `--- START FILE: ${filePath} ---\n${content}\n--- END FILE: ${filePath} ---\n\n`;
  } catch (error) {
    if (error.code === "ENOENT") {
      console.warn(`  Warning: File not found, skipping: ${filePath}`);
    } else {
      console.error(`  Error reading file ${filePath}:`, error);
    }
    return "";
  }
}

async function main() {
  console.log("Starting Gemini analysis process...");

  let fileContentsString = "";

  console.log("Reading static files...");
  for (const fileName of FILES_TO_INCLUDE) {
    fileContentsString += await readFileContent(fileName);
  }

  console.log(`Reading files from '${AI_DIR_NAME}' directory...`);
  const aiDirPath = path.resolve(process.cwd(), AI_DIR_NAME);
  try {
    if (fs.existsSync(aiDirPath)) {
      const aiFiles = await fsPromises.readdir(aiDirPath);
      for (const fileName of aiFiles) {
        const filePath = path.join(AI_DIR_NAME, fileName);
        try {
          const stat = await fsPromises.stat(
            path.resolve(process.cwd(), filePath)
          );
          if (stat.isFile()) {
            fileContentsString += await readFileContent(filePath);
          } else {
            console.log(`  Skipping directory entry: ${filePath}`);
          }
        } catch (statError) {
          console.warn(
            `  Warning: Could not stat file, skipping: ${filePath}`,
            statError
          );
        }
      }
    } else {
      console.warn(`Warning: Directory not found, skipping: ${aiDirPath}`);
    }
  } catch (error) {
    console.error(`Error reading directory ${aiDirPath}:`, error);
  }

  if (!fileContentsString.trim()) {
    console.error("Error: No file content could be read. Aborting analysis.");
    return;
  }

  const contents = [
    {
      role: "user",
      parts: [{ text: PROMPT_MESSAGE + fileContentsString }],
    },
  ];

  console.log(`\nSending request to Gemini model: ${MODEL_NAME}...`);
  // console.log('Combined file content size (approx chars):', fileContentsString.length); // For debugging size

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents,
    });
    console.log(response);
    if (response?.candidates) {
      const candidate = response.candidates[0];
      if (
        candidate.finishReason === "STOP" ||
        candidate.finishReason === "MAX_TOKENS"
      ) {
        if (candidate?.content && candidate?.content?.parts) {
          const responseText = candidate.content.parts
            .map((part) => part.text)
            .join("");
          console.log("\n--- Gemini Response ---");
          console.log(responseText);
          if (candidate.finishReason === "MAX_TOKENS") {
            console.warn(
              "Warning: The response may have been truncated because the maximum output token limit was reached."
            );
          }
        } else {
          console.warn(
            "Warning: Gemini response candidate received, but no content parts found."
          );
        }
      } else {
        console.warn(
          `Warning: Content generation finished due to reason: ${candidate.finishReason}`
        );
      }
    } else {
      console.error(
        "Error: No valid response or candidates received from Gemini."
      );
      console.log("Full Response Object:", console.log(response));
    }
  } catch (error) {
    console.error("--- Error during Gemini API call ---");
    console.error(error);
  }

  console.log("Gemini analysis process finished.");
}

main().catch((err) => {
  console.error("Unhandled error in main function:", err);
  process.exit(1);
});
