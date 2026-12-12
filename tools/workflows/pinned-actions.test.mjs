import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { unpinnedUses } from "./pinned-actions.mjs";

// The workflows GitHub runs, and the actions this repository defines.
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const workflowAndActionFiles = () =>
  readdirSync(path.join(ROOT, ".github"), { recursive: true })
    .map((file) => path.join(".github", file))
    .filter((file) => /^\.github\/(workflows\/[^/]+|actions\/.+\/action)\.ya?ml$/.test(file))
    .sort();

test("every action this repository's workflows use is pinned to a commit", () => {
  const files = workflowAndActionFiles();
  assert.notEqual(files.length, 0, "found no workflow files to check");
  const unpinned = files.flatMap((file) =>
    unpinnedUses(readFileSync(path.join(ROOT, file), "utf8")).map(
      ({ line, uses, problem }) => `${file}:${line} ${uses} (${problem})`,
    ),
  );
  assert.deepEqual(unpinned, []);
});
