# Repository conventions

## How to use this

Every repository in every one of my projects applies this whole document unless its own brief says otherwise. Hand it to coding agents together with the repository's brief and say "apply the repository conventions". Requirements marked **MUST** are non-negotiable; an agent asks before deviating from one. Placeholders look like `<REPO>`.

Organization setup is in [organization-conventions.md](organization-conventions.md). Copy the [project files](README.md#what-a-project-keeps) from `JWall-Engineering/repository-template`. The template owns the settings script and shared tests. If a project inherited them, follow [After setup](#after-setup).

## Commit messages

**MUST:** every commit is a single-line Conventional Commit with a type and a scope, at most 100 characters. Details go in the pull request description, never in the commit.

- Format: `type(scope): subject`, with an imperative, lowercase subject and no trailing period.
- Breaking changes are marked with `!` before the colon: `feat(api)!: drop the v1 routes`.
- The only thing allowed after the header is a blank line followed by `Co-authored-by: Name <email>` trailers, which credit a pairing human or an AI model. The key matches in any letter case, so Claude Code's `Co-Authored-By:` passes. Nothing else: no body, no `Closes #12`, no `Signed-off-by`.
- Merge commits and git's default `Revert "..."` messages are rejected. Write a revert as `revert(scope): subject`.
- The one exception to the lowercase subject is Dependabot, which always writes `chore(deps): Bump ...`; the local `subject-lowercase` rule allows exactly that header and nothing else.

### Types

**MUST:** one closed set of types, identical in every repository. Never add a type.

| Type | Use it for | Release |
| --- | --- | --- |
| `feat` | A new capability or a change in behavior | minor |
| `fix` | A bug fix | patch |
| `perf` | The same behavior, faster or cheaper | patch |
| `revert` | Undoing an earlier commit | patch |
| `docs` | Documentation only | none |
| `refactor` | Restructuring with no change in behavior | none |
| `test` | Tests only | none |
| `build` | The build system, packaging, toolchains | none |
| `ci` | CI workflows | none |
| `style` | Formatting only | none |
| `chore` | Upkeep: dependencies, tooling, releases | none |

Any type marked with `!` bumps the major version (the minor version while `0.x`).

### Scopes

**MUST:** every repository defines its own closed set of scopes, and every commit names exactly one of them.

- Scopes name the parts of *this* repository, for example `search`, `nnue` and `uci` in a chess engine, or `foundation`, `config` and `cli` in Jaws. There is no shared list across repositories.
- Each scope is short, kebab-case and stable. Five to ten is typical; a scope that would be used once is too narrow, and one that covers half the repository is too broad.
- Every set includes `deps` and `release`, because Dependabot writes `chore(deps): ...` and Release Please writes `chore(release): ...`.
- The set lives in `SCOPES` in `commitlint.config.mjs`, with a one-line meaning for each, and the Scopes table in `CONTRIBUTING.md` mirrors it in the same order. A test fails when they drift.
- A change that spans two scopes is either two pull requests or belongs to the scope it is mostly about. Lists such as `feat(api,ui)` are rejected.
- Adding, renaming or removing a scope goes through a pull request like any other change.

| Message | Valid |
| --- | --- |
| `feat(search): add aspiration windows` | Yes |
| `fix(uci): parse movetime` + blank line + `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` | Yes |
| `feat: add aspiration windows` | No, no scope |
| `feat(engine): add aspiration windows` | No, `engine` is not one of the repository's scopes |
| `feat(search,uci): add aspiration windows` | No, two scopes |
| `feat(search): add aspiration windows` + blank line + `This adds…` | No, body text |
| `Added aspiration windows` | No, not conventional |

## Commitlint

Copy `commitlint.config.mjs`, `tools/commitlint/`, `tools/workflows/` and `.pre-commit-config.yaml`. Set `SCOPES` and the matching table in `CONTRIBUTING.md` for the project. The config extends `@commitlint/config-conventional` with the following rules.

```js
// commitlint.config.mjs (abridged)
export const TYPES = ["feat", "fix", "perf", "revert", "docs", "refactor",
  "test", "build", "ci", "style", "chore"];               // the same everywhere

export const SCOPES = {                                    // this repository's own
  search: "Alpha-beta search, move ordering and pruning",
  uci: "The UCI protocol front end",
  deps: "Dependency updates, mostly Dependabot's",
  release: "Release Please's release pull requests and its config",
};

rules: {
  "header-max-length": [2, "always", 100],
  "type-enum": [2, "always", TYPES],
  "scope-enum": [2, "always", Object.keys(SCOPES)],
  "scope-empty": [2, "never"],
  "single-scope": [2, "always"],          // local rule: one scope, not a list
  "subject-case": [0],
  "subject-lowercase": [2, "always"],     // local rule: lowercase, except Dependabot's `chore(deps): Bump`
  "only-coauthor-trailers": [2, "always"], // local rule: nothing after the header but trailers
}
```

- Keep the three local rule modules that the config imports. The built-in body and footer rules can't express "only co-author trailers" reliably.
- Merge the template's commitlint dependencies and `commitlint` command into the project's `package.json` and update `package-lock.json`. For a new package, copy both files, set the project metadata and replace the template's `test` command with `node --test "tools/**/*.test.mjs"`. If the project already has tests, run this command alongside them. It checks the project's scopes and action pins.
- Only `repository-template` runs the shared unit tests in `tests/` and `scripts/test-commitlint.sh` against the valid and invalid fixtures. Maintain those examples against the template's scopes.
- **Local:** a `commit-msg` hook through `pre-commit`, documented in `CONTRIBUTING.md`. It's a convenience only.
- **CI is authoritative:** it lints every commit in the pull request range (base..head), and lints the pull request title through the same config, because squash merges use the title as the commit message.

## Pull requests

**MUST:** after the initial scaffold commit, every change reaches `main` through a pull request. The pull request description carries the detail that commits don't.

- The title is a valid commit header, scope included. It becomes the squash commit on `main`, so it's the line people read in `git log`.
- One template, `.github/pull_request_template.md`, with Summary, Why, Changes and Verification sections and a four-item checklist. Fill in every section; write "n/a" rather than deleting one. For a fix, Why names the bug, its root cause and how to reproduce it.
- A repository may add **one** section of its own, between Verification and Checklist, when its CI or review depends on a measurement no other repository has: braveheart's **Bench and SPRT** (the Bench job reads its last `Bench:` line), the trainer's **Nets**, self-play's **Data**. It is still filled in on every pull request ("n/a" when it doesn't apply), its CONTRIBUTING.md names it, and the four standard sections and the checklist stay as they are. A second extra section, or one that only restates Verification, belongs in Verification instead.
- Link the issue with `Closes #<n>` in the description, never in a commit.
- One logical change per pull request: if the title can't describe it in one line, split it.

**Coding agents** follow the same rules. Use `AGENTS.md` as the sole agent instruction file for every coding tool.

1. Never push to `main`; always work on a branch.
2. One-line commits with a type and one of the repository's scopes; `Co-authored-by` trailers are the only thing allowed after it.
3. Open pull requests with the template's sections, in order, every one filled in: `gh pr create --title "<header>" --body-file <file>`.
4. Run the repository's checks locally before opening the pull request.

## Issues

- Issues start from the issue forms in `.github/ISSUE_TEMPLATE/`. Blank issues are turned off (`config.yml`).

  | Form | For | Label |
  | --- | --- | --- |
  | `bug.yml` | Something is broken: what happened, reproduction, version, logs | `bug` |
  | `feature.yml` | A new capability: problem, proposal, done when, alternatives | `enhancement` |
  | `task.yml` | Work that changes no behavior: what, why, done when | `task` |

- Issue titles are plain, specific sentences ("Search hangs on positions with a single legal move"). The Conventional Commit belongs on the pull request that closes it.
- The template's [settings script](#branch-protection-and-merging) creates the three labels.
- Every open issue goes on its organization's board, and the pull request that does the work says `Closes #<number>`. [ways-of-working.md](ways-of-working.md) covers the board, its statuses and assignees.

## Branch protection and merging

**MUST:** pull requests merge by squash or rebase only, with no merge commits and a linear history.

Once the conventions pull request has merged and each required check has reported, run the settings script from a trusted checkout of `JWall-Engineering/repository-template` with Node.js and an authenticated GitHub CLI. For example, a project with extra GitHub Actions jobs named `build` and `integration tests` would run

```sh
scripts/apply-repo-settings.sh ORG/REPO build "integration tests"
```

The script always requires `commitlint`, `pr-title` and `commitlint-rules`. Omit the extra arguments for a project with only those checks. **Each run replaces the main ruleset.** Record the exact additional check names in the project's `CONTRIBUTING.md` and pass them on every run, including later updates. For a custom ruleset or checks from other GitHub Apps, preserve their requirements and sources when applying the baseline manually.

| Setting | Value |
| --- | --- |
| Allow squash merging | On |
| Allow rebase merging | On |
| Allow merge commits | Off |
| Squash commit title | `PR_TITLE` |
| Squash commit message | `BLANK` (GitHub still adds co-author trailers) |
| Auto-delete head branches | On |

Branch ruleset on `main`:

- Require a pull request before merging
- Allowed merge methods: squash and rebase
- Require every CI job as a status check from its expected GitHub App. The setup script binds the template's checks to GitHub Actions.
- Require linear history
- Block force pushes and deletion
- No bypass actors

Apply branch protection to distribution repositories such as `homebrew-tap` too. If a repository has no CI yet, create the ruleset in **Settings → Rules → Rulesets** with the same branch protections and add required checks once CI reports them.

For changes to workflows, workflow dependencies, build and release scripts, and `CODEOWNERS`, require an independent code owner review where a second trusted maintainer is available. Enforce that review in a separate ruleset so reapplying the baseline preserves the review gate. In a single-maintainer repository, the owner reviews the full diff and checks on the latest commit before merging these changes. A bot must never be the approver.

## Security settings

**MUST:** every repository has the applicable settings below. The template's [settings script](#branch-protection-and-merging) applies them alongside the merge settings and branch ruleset.

| Setting | Value |
| --- | --- |
| Secret scanning | On |
| Push protection | On |
| Dependabot alerts | On |
| Dependabot security updates | On |
| Approval for public fork pull request workflows | **Require approval for all external contributors**, including returning contributors |
| Default workflow token permission | Read |
| Allow GitHub Actions to create and approve pull requests | Off |

- Push protection stops a credential before it is pushed. That matters most in a public repository, where a pushed secret is a published one.
- An alert only reports a vulnerable dependency. With security updates on, Dependabot also opens the pull request that fixes it, when a patched version exists. That covers the dependencies of dependencies, which the weekly updates in `.github/dependabot.yml` don't follow. The pull request takes its title prefix from that file, so it is `chore(deps): Bump ...` like any other.
- Before approving a fork workflow, inspect the current PR diff, including workflow files and any scripts or dependency changes they run. Review new commits before approving their runs. Approval allows CI to run under the fork's restricted permissions.
- Release Please opens its pull requests with the release bot's token, so nothing needs `GITHUB_TOKEN` to create or approve one.
- The script applies secret scanning, push protection, and external fork approval on public repositories. For private fork workflows, follow the [organization policy](organization-conventions.md#organization-settings).

## CI baseline

Every repository runs two workflows on `pull_request`, with these jobs, plus whatever build and test jobs the repository's brief adds to `ci.yml`:

- **`ci.yml`** runs on `opened`, `synchronize` and `reopened`, never on `edited`.
- **`pr-title.yml`** runs on those and on `edited`, so a retitled pull request is checked again. It is the only workflow that runs on `edited`, in its own concurrency group, `pr-title-<number>`.

GitHub judges a required check by the newest run of its workflow. An `edited` run of a `ci.yml` whose job calls a reusable workflow leaves that workflow's nested checks unreported, and the pull request reads as blocked, for example on a site's `plan / plan / jwall plan`. With the title check in its own workflow, an edit of the title or the body re-runs it alone.

| Job | Workflow | Checks |
| --- | --- | --- |
| `commitlint` | `ci.yml` | Every commit in base..head |
| `pr-title` | `pr-title.yml` | The title, through the same commitlint config as a commit |
| `commitlint-rules` | `ci.yml` | `npm test` checks documented scopes and action pins. The template also runs the shared unit tests and commitlint fixtures. |
| repo-specific | `ci.yml` | Build, lint, test, as the repository's brief defines |

- Each job sets least-privilege `permissions:`. Run ordinary PR build and test jobs on GitHub-hosted runners with a read-only token, no deployment environment, no secrets, and no `id-token: write`. Disable checkout credential persistence when a job only reads the repository.
- Keep PR-controlled code, scripts, and dependencies out of jobs with secrets, write tokens, or cloud identity. Keep privileged jobs from executing or publishing untrusted PR artifacts or caches. Avoid `pull_request_target`, `workflow_run`, and comment triggers for PR builds. If a privileged workflow needs one of these triggers for repository metadata, use trusted code and treat the event fields as data.
- For a Jaws plan or preview that needs credentials, use the trusted hub workflow with a narrowly scoped role. Keep it separate from jobs executing PR-controlled code. Fork checks must run without cloud credentials.
- Every action a repository doesn't own is pinned to a full commit SHA, with its version in a comment beside it: `uses: actions/checkout@<40-character sha> # v7.0.1`. A tag or a branch can be moved to other code, and a commit can't. `npm test` fails on a reference by tag or branch, and on a SHA with no version beside it (`tools/workflows/`).
- The one exception is the hub's reusable workflows, which a project calls at `@live` so that it names no Jaws version ([Cloud infrastructure with Jaws](#cloud-infrastructure-with-jaws)).
- Dependabot updates `github-actions` (and the repository's own ecosystems) weekly. It rewrites a pinned SHA and its version comment together.
- Dependabot's `commit-message.prefix` is `chore(deps)` for every ecosystem, so its pull request titles are valid headers. Its commits carry a release-notes body, so `commitlint` skips its pull requests; they are squash merged, and only the title lands on `main`.
- AWS access goes through GitHub OIDC roles that Jaws creates, never long-lived keys. The hub derives every role, so a repository stores no role ARN, as a variable or as a secret.

## Cloud infrastructure with Jaws

**MUST:** every repository that needs cloud infrastructure has it created and managed by [Jaws](https://github.com/Jaws-Platform/jaws), the common platform across all of my AWS accounts. Jaws centralizes infrastructure management, so every project gets the same governance, tagging, cost allocation, state handling, and least-privilege CI roles without reinventing them.

How a project uses Jaws:

1. **Onboard the project to Jaws.** Onboarding is one reviewed change to the hub's `config/projects.yaml`, in `JWall-Engineering/platform`, under the project's GitHub owner. It creates the project's CI roles (plan, apply, and preview, release or task as the project type needs), its state prefix in the shared state bucket, and its guardrails.
2. **Declare the infrastructure in a `jaws.yaml`** at the repository root, following the Jaws schema: `version`, `project`, `repository`, the required `tags`, and then `components` (for example `task-runner`, `dataset`, `container-image`, `lichess-bot`, `databricks-workspace`) or `domain` and `site` for a static site. The `jaws` CLI derives everything else (region, account, networking, names, state, roles). See [braveheart's `jaws.yaml`](https://github.com/Braveheart-Chess/braveheart/blob/main/jaws.yaml) for a working example.
3. **Run it from CI** by calling the hub's reusable workflows (for example `JWall-Engineering/platform/.github/workflows/site-plan.yml@live`), always at `@live`. The repository names no Jaws version, and Dependabot bumps nothing of Jaws's. It needs no role variable, because the hub derives every role. Pass secrets by name, since `secrets: inherit` stops at an organization. A repository whose workflows post comments, today a site, has the hub's comments App (`jwall-engineering-comments`) installed and holds its key as the secret `COMMENTS_APP_PRIVATE_KEY`.

Rules:

- Project repositories keep **no Terraform** and no hand-made cloud resources. Don't create state backends, OIDC providers, IAM roles, or resources outside Jaws.
- Every project file carries the standard tags (`Organization`, `Project`, `Environment`, `Repository`, `Owner`). Jaws cross-checks them and adds `ManagedBy`, and cost reporting groups by them.
- Runtime secrets for deployed infrastructure live in AWS through Jaws, not in GitHub.
- If Jaws doesn't support something a project needs (a new resource or a new use case), open a feature request on [Jaws](https://github.com/Jaws-Platform/jaws) rather than working around it locally. Ask before deviating.

## Releases with Release Please

Merging the Release Please pull request is the human-reviewed gate for every release, whether that's a package, a module version, or an infrastructure apply. Release Please owns `CHANGELOG.md` and `version.txt`; nobody edits them by hand, and nobody creates tags by hand.

- Release pull requests are authored by the organization's own GitHub App, `<org>-releases[bot]` (for example `jwall-engineering-releases[bot]`; organizations from before this rule still use `<org>-release-bot[bot]`, such as `jaws-platform-release-bot[bot]`), so CI runs on them. Pull requests opened with `GITHUB_TOKEN` don't trigger CI. The bot and its secrets are set up once per organization; see [organization-conventions.md](organization-conventions.md#release-bot).
- The `release-please` job uses the **`release` environment**, which the template's [settings script](#branch-protection-and-merging) configures for `main` only. Keep `RELEASE_BOT_CLIENT_ID` and `RELEASE_BOT_PRIVATE_KEY` in that environment. A repository on a personal account does the same with its own release App. See [release bot secrets](organization-conventions.md#release-bot-secrets).
- Give publishing and production deployment jobs credentials through protected environments, with approved branches or tags. When a second trusted maintainer is available and the plan supports it, require an independent environment reviewer for publishing and production deployment, prevent self-review, and disable admin bypass. In a single-maintainer repository, use the owner's review of the release PR as the approval gate.
- Config uses a manifest (`release-please-config.json` and `.release-please-manifest.json`), `release-type: simple` unless an ecosystem type fits better, starting at `0.1.0`.
- `pull-request-title-pattern` is `chore(release): release${component} ${version}`, so the release commit uses the `release` scope instead of Release Please's default `chore(main)`.
- Jobs that ship an artifact use `needs: release-please` and `if: needs.release-please.outputs.release_created == 'true'`.

```yaml
# .github/workflows/release-please.yml (abridged)
on:
  push:
    branches: [main]
permissions: {}
jobs:
  release-please:
    runs-on: ubuntu-latest
    environment: release   # main only; holds RELEASE_BOT_CLIENT_ID and RELEASE_BOT_PRIVATE_KEY
    permissions: { contents: write, pull-requests: write }
    outputs:
      release_created: ${{ steps.rp.outputs.release_created }}
      tag_name: ${{ steps.rp.outputs.tag_name }}
    steps:
      - uses: actions/create-github-app-token@<sha> # <version>
        id: app-token
        with:
          client-id: ${{ secrets.RELEASE_BOT_CLIENT_ID }}
          private-key: ${{ secrets.RELEASE_BOT_PRIVATE_KEY }}
      - uses: googleapis/release-please-action@<sha> # <version>
        id: rp
        with:
          token: ${{ steps.app-token.outputs.token }}
          config-file: release-please-config.json
          manifest-file: .release-please-manifest.json
```

## README header

Every README in an organization opens with the same three parts, in this order, as defined by the organization's branding repository (see [organization-conventions.md](organization-conventions.md#branding)):

1. The organization's shared banner, linked to the organization. Link to it on `main` in `<project>-branding`; never copy it in.
2. The repository's name as the only level-one heading.
3. The repository's badges, one per line in a single paragraph: package or registry version, release, CI, license, then anything else.

Then one paragraph that says what the repository is and which project it belongs to. Use Markdown image syntax with absolute URLs, so registries that render READMEs (the Terraform Registry, crates.io, npm) show the header too.

## New repository checklist

In every repository of every organization, the copyright holder is JWall Engineering LLC: `Copyright (c) <year> JWall Engineering LLC`. Public repositories use the MIT license. Private repositories ship an all-rights-reserved notice that grants no license. Every repository ships `README.md`, `CONTRIBUTING.md`, `AGENTS.md`, `LICENSE`, `.github/CODEOWNERS`, `.github/dependabot.yml`, the pull request template and the issue forms.

Agent:

- [ ] Decide the repository's scopes with the owner before writing anything else.
- [ ] Scaffold and push `chore(<scope>): initial scaffold` to `main`. This is the only direct push, ever.
- [ ] Add [commitlint](#commitlint) with project scopes and the project test command, the pre-commit hook, the pull request template, the issue forms, `AGENTS.md`, `CONTRIBUTING.md` and [CI](#ci-baseline) via a pull request.
- [ ] Add the Release Please config and workflow, via a pull request.
- [ ] If the repository needs cloud infrastructure, add its `jaws.yaml` and callers of the hub's reusable workflows at `@live`, via a pull request, once the project is onboarded in the hub. If its workflows post comments, install `jwall-engineering-comments` on it and set the secret `COMMENTS_APP_PRIVATE_KEY`.
- [ ] Apply the [branch protection](#branch-protection-and-merging) and [security settings](#security-settings) from the template checkout. Verify the ruleset, required checks and effective fork settings in GitHub.
- [ ] Verify that a commit without a scope fails CI, a multi-line commit fails CI, a one-line commit with a co-author trailer passes, a pull request title with an unknown scope fails, and an action referenced by a tag fails `npm test`.
- [ ] Complete the [after-setup cleanup](#after-setup) for any inherited files.

Owner:

- [ ] If the repository needs cloud infrastructure, onboard the project in the hub's `config/projects.yaml`.
- [ ] If this repository uses Release Please, add it to the release App's selected repositories. Verify the `release` environment allows only `main` before adding its secrets.
- [ ] Set the repository's social preview from the branding repository.
- [ ] Merge the first Release Please pull request to cut `v0.1.0`.

## After setup

**MUST:** once setup and checks are verified, remove inherited setup files from the project's tracked tree in a pull request. Apply the same steps when standardizing an existing repository. Skip this cleanup in `JWall-Engineering/repository-template`.

1. Compare inherited files with the template. Preserve project scripts, tests and fixtures, even in the same directories. Move any unique instructions from `CLAUDE.md` into `AGENTS.md`, then remove `CLAUDE.md`.
2. Remove the template's `scripts/apply-repo-settings.sh`, `scripts/test-commitlint.sh` and their shared tests and fixtures under `tests/` (including `tests/commitlint/` and `tests/workflows/`). Git drops empty directories automatically.
3. Older copies may have unit tests beside the three rule modules in `tools/commitlint/`. Remove those unit tests, keep `scopes.test.mjs` and the rule modules, and use the current `tools/workflows/` check.
4. Use the [project test command](#commitlint). Update CI, hooks and documentation to remove calls to deleted files. Tailor `CONTRIBUTING.md` and `AGENTS.md` to the project. Link to the template for the conventions and future settings changes.
5. Run `npm ci` and `npm test` from a clean checkout. Review the diff for unrelated deletions and verify that all required checks pass on the cleanup pull request.
