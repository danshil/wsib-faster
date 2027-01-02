# wsib-faster

_A browser extension to accelerate field completion on the [Telus WSIB portal](https://www.wsib.ca/en/online-services-health-care-providers)_

## 🙋‍♂️ Author

This extension was created by [danshil](https://github.com/danshil/) as a UX project to learn web technologies and create a more pleasant data entry experience for providers who serve the people of Ontario, Canada.

It is not affiliated with Telus or WSIB. (If you work for either organization and want to learn more, please reach out.)

## 📋 Paste patient details from Epic

On page 1 of Form 8 and the FAF, paste a block like this (made-up patient) into the "Paste from Epic" box beside the form. An Epic SmartPhrase can produce it: "How do I set this up?" in the box opens the instructions.

```
First name: Jane
Last name: Sample
Date of birth: 21/12/1955
Sex: female
Phone: 416-555-0100
Street: 100 Example St, Unit 1
City: Toronto
Postal code: A1A 1A1
```

The date is DD/MM/YYYY. Other lines are ignored. Check the form before you send it: items that were blank or did not fit are left empty and named in the box.

## 🛠️ Tools

The following tools were used in the development of this extension:

[![TypeScript](https://img.shields.io/badge/TypeScript-000?style=flat&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![WXT](https://img.shields.io/badge/WXT-000?style=flat&logo=wxt&logoColor=67D55E)](https://wxt.dev/)
[![React](https://img.shields.io/badge/React-000?style=flat&logo=react&logoColor=61DAFB)](https://react.dev/)
[![React Hook Form](https://img.shields.io/badge/React%20Hook%20Form-000?style=flat&logo=reacthookform&logoColor=EC5990)](https://react-hook-form.com)
[![Zod](https://img.shields.io/badge/Zod-000?style=flat&logo=zod&logoColor=408AFF)](https://zod.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-000?style=flat&logo=tailwindcss&logoColor=06B6D4)](https://tailwindcss.com/)
[![shadcn/ui](https://img.shields.io/badge/shadcn/ui-000?style=flat&logo=shadcnui&logoColor=00000)](https://ui.shadcn.com/)

### 🤖 AI

Agentic AI was used extensively in professionalizing and improving this technology.

## 🔏 Privacy Information

- This extension does not store, log, or transmit any patient personal health information (PHI).
- The extension does not use localStorage, sessionStorage, IndexedDB, or chrome.storage for PHI.
- Patient details pasted from Epic go straight into the form. The extension holds them only in the page's memory, for "Undo all", until the page reloads.
- The extension does not make any external network requests and no data in the extension leaves the browser.
- Provider defaults (i.e., physician information and location) may be stored, but these are not considered PHI under PHIPA.
- Saved medications hold only the medication, dose, frequency and duration that you choose to save, never anything about the patient.
