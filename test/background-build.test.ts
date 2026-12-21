// @vitest-environment node
/**
 * Starts the *built* background script. It shares chunks with the settings
 * page, and once ended up loading React, which needs a page: the background
 * crashed on start, and with it the side panel. Tests of the source files
 * cannot see that, so this one builds the extension.
 */
import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { afterAll, beforeAll, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
let outDir: string;

/** Runs a module in its own Node process: no DOM, like a service worker. */
async function runModule(code: string) {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ["--input-type=module", "--eval", code],
    { cwd: root, env: { ...process.env, NODE_ENV: "production", VITEST: "" } }
  );
  return stdout;
}

beforeAll(async () => {
  outDir = await mkdtemp(join(tmpdir(), "wsib-faster-build-"));
  await runModule(`
    import { build } from "wxt";
    await build({ outDir: ${JSON.stringify(outDir)}, logger: {
      debug() {}, log() {}, info() {}, warn() {}, success() {}, fatal: console.error, error: console.error, level: 0,
    } });
  `);
  // Tells Node that the built .js files are modules.
  await writeFile(join(outDir, "package.json"), '{ "type": "module" }');
}, 60_000);

afterAll(() => rm(outDir, { recursive: true, force: true }));

it("starts without a page, and listens for messages and clicks", async () => {
  const background = pathToFileURL(join(outDir, "chrome-mv3/background.js"));
  const stdout = await runModule(`
    // Stands in for every chrome.* API and notes which ones are called.
    const calls = [];
    const api = (path) => new Proxy(() => {}, {
      get: (_, name) => api([...path, String(name)]),
      apply: () => { calls.push(path.join(".")); return Promise.resolve({}); },
    });
    globalThis.chrome = api([]);
    await import(${JSON.stringify(background.href)});
    console.log(JSON.stringify(calls));
    process.exit(0);
  `);
  expect(JSON.parse(stdout)).toEqual(
    expect.arrayContaining([
      "sidePanel.setPanelBehavior",
      "storage.session.setAccessLevel",
      "runtime.onMessage.addListener",
      "action.onClicked.addListener",
    ])
  );
});
