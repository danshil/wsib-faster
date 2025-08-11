# AI Agent Instructions for wsib-faster

This document provides essential knowledge for AI coding agents to be immediately productive in the `wsib-faster` codebase.

## 1. Project Overview

`wsib-faster` is a browser extension designed to accelerate field completion on the Telus WSIB portal. It's built using WXT (a browser extension framework), React for the options UI, and TypeScript.

## 2. Architecture and Data Flow

The extension consists of three main parts:

- **Content Scripts (`entrypoints/content.ts`, `entrypoints/disclaimer.content.ts`):** These scripts run directly on the Telus WSIB portal pages. They are responsible for:
  - Autofilling form fields based on predefined configurations (`assets/config.ts`).
  - Manipulating the DOM to improve user experience (e.g., expanding working areas, fixing back buttons).
  - Storing and retrieving data from browser storage for form fields.

- **Background Script (`entrypoints/background/index.ts`):** This script runs in the background and handles:
  - Managing the browser's side panel.
  - Listening for browser events (e.g., tab updates, extension installation).
  - Navigating to the Telus WSIB portal.
  - Setting session storage access levels.

- **Options Page (`entrypoints/options.html` -> `assets/options.tsx` -> `components/*.tsx`):** This is the user interface for configuring the extension.
  - It's a React application that allows users to manage "Provider" and "Location" profiles.
  - Data is managed using `react-hook-form` and persisted to browser storage via `wxt`'s storage API (configured in `assets/config.ts`).
  - `ProfileManager.tsx` is a generic component for handling profile CRUD operations.
  - `ProviderFields.tsx` and `LocationFields.tsx` define the specific input fields and validation rules for each profile type.

**Data Flow Summary:**
User configurations (Provider/Location profiles) are saved in browser storage via the Options Page. The Content Script then reads these configurations from storage to autofill fields on the Telus WSIB portal.

## 3. Critical Developer Workflows

- **Development Server:**

  ```bash
  npm run dev
  # or for Firefox
  npm run dev:firefox
  ```

  This command starts the WXT development server and opens the extension in a browser for testing.

- **Building for Production:**

  ```bash
  npm run build
  # or for Firefox
  npm run build:firefox
  ```

  This command compiles the extension for production deployment.

- **Running Tests:**
  ```bash
  npm test
  ```
  Tests are written using `vitest`. Test files are typically located alongside the code they test (e.g., `utils/string-utils.test.ts`, `assets/defaultProfiles.test.ts`).

## 4. Project-Specific Conventions and Patterns

- **WXT Framework:** The project heavily relies on the WXT framework for browser extension development. Familiarize yourself with WXT's `defineContentScript`, `defineBackground`, and storage APIs.
- **React Hook Form:** Forms in the options page use `react-hook-form` for state management, validation, and submission.
- **Tailwind CSS:** Styling is done using Tailwind CSS.
- **Path Aliases:** The project uses path aliases (e.g., `@/assets`, `@/components`, `@/utils`) for easier imports. These are configured in `tsconfig.json` and `wxt.config.ts`.
- **Browser Storage:** Configuration and profile data are stored using `wxt`'s browser storage API, abstracted through `storageConfig` in `assets/config.ts`.

## 5. Key Files and Directories

- `assets/`: Contains shared assets like configuration (`config.ts`), types (`types.ts`), default profile data (`defaultProfiles.ts`), and the main options page entry point (`options.tsx`).
- `components/`: Houses reusable React components for the options page UI.
- `entrypoints/`: Contains the main entry points for the browser extension (content scripts, background script, options page HTML).
- `utils/`: Contains utility functions.
- `wxt.config.ts`: WXT framework configuration.
- `vitest.config.js`: Vitest test runner configuration.
- `tsconfig.json`: TypeScript configuration.
- `eslint.config.js`: ESLint configuration.
