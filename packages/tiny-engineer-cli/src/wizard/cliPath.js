import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Default hook command: the `tiny-engineer` on PATH. In this fork that is the
 * checkout linked with `npm link` in packages/tiny-engineer-cli, not the npm release.
 */
export const DEFAULT_CLI = "tiny-engineer";

/**
 * Absolute path to this package's `bin/tiny-engineer.js` (local checkout / CLI development).
 * @returns {string}
 */
export function resolveCliBinPath() {
  const here = dirname(fileURLToPath(import.meta.url));
  return join(here, "..", "..", "bin", "tiny-engineer.js");
}

/**
 * Shell command that runs `hook <ide>`.
 * Default: `tiny-engineer hook <ide>` (CLI on PATH, see `npm link`).
 * Pass `binPath` for a local `node …/tiny-engineer.js hook <ide>` override.
 * @param {string} ideId
 * @param {string} [binPath]
 * @returns {string}
 */
export function hookCommandFor(ideId, binPath) {
  if (binPath) {
    return `node ${JSON.stringify(binPath)} hook ${ideId}`;
  }
  return `${DEFAULT_CLI} hook ${ideId}`;
}
