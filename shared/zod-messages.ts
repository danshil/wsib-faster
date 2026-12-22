/**
 * Turns on Zod's built-in English messages, which zod/mini leaves out. For
 * the side panel and the settings page: the content script shows none.
 */
import { config } from "zod/mini";
import en from "zod/v4/locales/en.js";

config(en());
