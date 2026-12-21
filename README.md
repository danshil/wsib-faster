# wsib-faster

_A browser extension to accelerate field completion on the [Telus WSIB portal](https://www.wsib.ca/en/online-services-health-care-providers)_

## 🙋‍♂️ Author

This extension was created by [danshil](https://github.com/danshil/) as a UX project to learn web technologies and create a more pleasant data entry experience for providers who serve the people of Ontario, Canada.

It is not affiliated with Telus or WSIB. (If you work for either organization and want to learn more, please reach out.)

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
- The extension makes no external network requests, with one exception that is off by default: employer address suggestions. If you turn them on and add your own Google API key, the text you type in the employer's address box on the FAF, and the suggestion you choose, are sent to Google. The patient's address and other details are never sent.
- Provider defaults (i.e., physician information and location) may be stored, but these are not considered PHI under PHIPA.
- Saved medications hold only the medication, dose, frequency and duration that you choose to save, never anything about the patient.
