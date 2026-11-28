import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createOutput } from "../src/util/output.js";
import { createStyle } from "../src/util/style.js";
import {
  aiUsageLcdGuide,
  aiUsageLcdPrompt,
  budgetIdeIds,
} from "../src/wizard/ai-usage-lcd.js";
import { runSetup } from "../src/wizard/setup.js";

test("budgetIdeIds drops IDEs without a cost monitor", () => {
  assert.deepEqual(budgetIdeIds(["other"]), []);
  assert.deepEqual(budgetIdeIds(["other", "claude-code"]), ["claude-code"]);
});

test("aiUsageLcdPrompt names the selected IDE", () => {
  assert.match(aiUsageLcdPrompt(["claude-code"]), /Claude Code/);
});

test("aiUsageLcdGuide gives Claude Code sign-in steps", () => {
  const claude = aiUsageLcdGuide(["claude-code"]).join("\n");
  assert.match(claude, /\/login/);
  assert.match(claude, /API key/);
});

test("enabling Claude budget prints /login steps only", async () => {
  const dir = mkdtempSync(join(tmpdir(), "te-setup-"));
  const cfg = mkdtempSync(join(tmpdir(), "te-ucfg-"));
  const prev = process.env.TINY_ENGINEER_CONFIG_DIR;
  process.env.TINY_ENGINEER_CONFIG_DIR = cfg;
  /** @type {string[]} */
  const infos = [];
  const out = createOutput({
    quiet: false,
    style: createStyle({ color: false }),
    log: () => {},
    error: (m) => infos.push(String(m)),
  });
  try {
    await runSetup(out, ["claude-code", "--yes", "--url", "http://robot.test", "--ai-usage-lcd"], {
      projectRoot: dir,
    });
    assert.equal(process.exitCode, 0);
    const text = infos.join("\n");
    assert.match(text, /\/login/);
    assert.match(text, /API key/);
  } finally {
    if (prev === undefined) delete process.env.TINY_ENGINEER_CONFIG_DIR;
    else process.env.TINY_ENGINEER_CONFIG_DIR = prev;
    rmSync(dir, { recursive: true, force: true });
    rmSync(cfg, { recursive: true, force: true });
    process.exitCode = 0;
  }
});

test("interactive Claude Code setup asks about AI budget", async () => {
  const dir = mkdtempSync(join(tmpdir(), "te-setup-"));
  const cfg = mkdtempSync(join(tmpdir(), "te-ucfg-"));
  const prev = process.env.TINY_ENGINEER_CONFIG_DIR;
  process.env.TINY_ENGINEER_CONFIG_DIR = cfg;
  const out = createOutput({
    quiet: true,
    style: createStyle({ color: false }),
    log: () => {},
    error: () => {},
  });
  /** @type {string[]} */
  const questions = [];
  try {
    await runSetup(out, ["claude-code", "--url", "http://robot.test"], {
      projectRoot: dir,
      ask: async (q, def = "") => {
        if (String(q).includes("Access token")) return "";
        if (String(q).includes("Hook scope")) return "project";
        return def || "http";
      },
      confirm: async (q) => {
        questions.push(String(q));
        return !String(q).includes("AI budget");
      },
    });
    const budget = questions.find((q) => q.includes("AI budget")) ?? "";
    assert.match(budget, /Claude Code/);
  } finally {
    if (prev === undefined) delete process.env.TINY_ENGINEER_CONFIG_DIR;
    else process.env.TINY_ENGINEER_CONFIG_DIR = prev;
    rmSync(dir, { recursive: true, force: true });
    rmSync(cfg, { recursive: true, force: true });
    process.exitCode = 0;
  }
});
