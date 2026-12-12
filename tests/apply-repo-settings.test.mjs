import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";

// Stub gh in the same shell as the script. Capture the ruleset without
// making API calls or requiring credentials.
function apply(args, template = false) {
  return spawnSync("bash", ["-c", `
    gh() {
      case "$*" in
        *" --jq .visibility") echo private ;;
        *"/rulesets --input -") cat >&3 ;;
      esac
    }
    source scripts/apply-repo-settings.sh 3>&1 >/dev/null
  `, "bash", ...args], {
    cwd: new URL("../", import.meta.url),
    env: { ...process.env, IS_TEMPLATE: String(template) },
    encoding: "utf8",
  });
}

const baseline = ["commitlint", "pr-title", "commitlint-rules"];

function checkRuleset(result, names) {
  assert.equal(result.status, 0, result.stderr);
  const { rules } = JSON.parse(result.stdout);
  const checks = rules.find((rule) => rule.type === "required_status_checks");
  assert.deepEqual(
    checks.parameters.required_status_checks,
    names.map((context) => ({ context, integration_id: 15368 })),
  );
}

test("requires an explicit project target", () => {
  assert.match(apply([]).stderr, /usage:/);
});

test("the template uses the baseline GitHub Actions checks", () => {
  checkRuleset(apply([], true), baseline);
});

test("project checks extend the baseline and retain their exact names", () => {
  const extra = ["build", 'integration / test "linux"'];
  checkRuleset(apply(["example/project", ...extra, "build"]), [...baseline, ...extra]);
});
