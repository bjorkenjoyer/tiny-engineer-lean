import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createOutput } from "../src/util/output.js";
import { createStyle } from "../src/util/style.js";
import { parseUninstallArgs, runUninstall } from "../src/wizard/uninstall.js";

test("parseUninstallArgs reads flags", () => {
  const args = parseUninstallArgs(["claude-code", "--yes", "--dry-run", "--global"]);
  assert.deepEqual(args.ides, ["claude-code"]);
  assert.equal(args.yes, true);
  assert.equal(args.dryRun, true);
  assert.equal(args.global, true);
});

test("parseUninstallArgs rejects --purge-env", () => {
  const args = parseUninstallArgs(["--purge-env"]);
  assert.ok(args.error?.includes("--purge-env"));
});

test("runUninstall --yes without ide exits 1", async () => {
  /** @type {string[]} */
  const errs = [];
  const out = createOutput({
    quiet: false,
    style: createStyle({ color: false }),
    log: () => {},
    error: (m) => errs.push(String(m)),
  });
  await runUninstall(out, ["--yes"]);
  assert.equal(process.exitCode, 1);
  assert.ok(errs.some((e) => e.includes("--yes requires")));
  process.exitCode = 0;
});

test("runUninstall --dry-run does not write", async () => {
  const dir = mkdtempSync(join(tmpdir(), "te-un-"));
  mkdirSync(join(dir, ".claude"), { recursive: true });
  const hooksPath = join(dir, ".claude", "settings.json");
  writeFileSync(
    hooksPath,
    JSON.stringify({
      hooks: { Stop: [{ hooks: [{ type: "command", command: 'node "/x" hook claude-code' }] }] },
    }),
    "utf8",
  );
  const before = readFileSync(hooksPath, "utf8");
  const out = createOutput({
    quiet: true,
    style: createStyle({ color: false }),
    log: () => {},
    error: () => {},
  });
  try {
    await runUninstall(out, ["claude-code", "--yes", "--dry-run"], { projectRoot: dir });
    assert.equal(process.exitCode, 0);
    assert.equal(readFileSync(hooksPath, "utf8"), before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    process.exitCode = 0;
  }
});

test("runUninstall --yes removes claude-code project hooks", async () => {
  const dir = mkdtempSync(join(tmpdir(), "te-un-"));
  mkdirSync(join(dir, ".claude"), { recursive: true });
  const hooksPath = join(dir, ".claude", "settings.json");
  writeFileSync(
    hooksPath,
    JSON.stringify({
      hooks: {
        SessionStart: [
          { hooks: [{ type: "command", command: "log.sh" }] },
          { hooks: [{ type: "command", command: 'node "/x" hook claude-code' }] },
        ],
      },
    }),
    "utf8",
  );
  const out = createOutput({
    quiet: true,
    style: createStyle({ color: false }),
    log: () => {},
    error: () => {},
  });
  try {
    await runUninstall(out, ["claude-code", "--yes"], { projectRoot: dir });
    const hooks = JSON.parse(readFileSync(hooksPath, "utf8"));
    assert.equal(hooks.hooks.SessionStart.length, 1);
    assert.equal(hooks.hooks.SessionStart[0].hooks[0].command, "log.sh");
  } finally {
    rmSync(dir, { recursive: true, force: true });
    process.exitCode = 0;
  }
});

test("runUninstall --global removes claude user hooks only", async () => {
  const dir = mkdtempSync(join(tmpdir(), "te-un-"));
  const home = mkdtempSync(join(tmpdir(), "te-home-"));
  mkdirSync(join(home, ".claude"), { recursive: true });
  mkdirSync(join(dir, ".claude"), { recursive: true });
  const userSettings = join(home, ".claude", "settings.json");
  const projectSettings = join(dir, ".claude", "settings.json");
  const body = JSON.stringify({
    hooks: {
      Stop: [
        { hooks: [{ type: "command", command: "log.sh" }] },
        { hooks: [{ type: "command", command: 'node "/x" hook claude-code', async: true }] },
      ],
    },
  });
  writeFileSync(userSettings, body, "utf8");
  writeFileSync(projectSettings, body, "utf8");
  const out = createOutput({
    quiet: true,
    style: createStyle({ color: false }),
    log: () => {},
    error: () => {},
  });
  try {
    await runUninstall(out, ["claude-code", "--yes", "--global"], { projectRoot: dir, home });
    const user = JSON.parse(readFileSync(userSettings, "utf8"));
    const project = JSON.parse(readFileSync(projectSettings, "utf8"));
    assert.equal(user.hooks.Stop.length, 1);
    assert.equal(user.hooks.Stop[0].hooks[0].command, "log.sh");
    assert.equal(project.hooks.Stop.length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(home, { recursive: true, force: true });
    process.exitCode = 0;
  }
});
