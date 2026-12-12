# Organization conventions

## How to use this

This document covers how I set up a project large enough to get its own GitHub organization: the standard repositories, the branding, the release bot, the organization secrets, and the Jaws infrastructure behind it. Every repository inside the organization then follows [repository-conventions.md](repository-conventions.md). Requirements marked **MUST** are non-negotiable; an agent asks before deviating from one. Placeholders look like `<Org-Name>`, `<org>` (the same name, lowercase) and `<project>`.

Working examples: [Braveheart-Chess](https://github.com/Braveheart-Chess) and [Jaws-Platform](https://github.com/Jaws-Platform).

## When a project gets an organization

- A project gets its own organization once it has more than one repository, or its own brand, releases or infrastructure. Braveheart-Chess holds the engine, its trainer, its self-play data, its Lichess bot and its Homebrew tap; Jaws-Platform holds the platform and its Terraform module families.
- A single-repository project or an experiment stays on the owner's personal account, `jwallace145`, and moves into a new organization when it grows a second repository. Transferring a repository keeps redirects from the old URL.
- Everything that belongs to the project lives in its organization, so its repositories, bot, secrets and branding sit in one place, and it can be shared or handed over as a unit.

## Naming

| Thing | Pattern | Examples |
| --- | --- | --- |
| Organization | `<Org-Name>`: the project's name, Title-Case, hyphenated | `Braveheart-Chess`, `Jaws-Platform` |
| Main repository | `<project>`, lowercase | `braveheart`, `jaws` |
| Other repositories | `<project>-<part>`, lowercase kebab-case | `braveheart-trainer`, `braveheart-lichess-bot` |
| Branding repository | `<project>-branding` | `braveheart-branding`, `jaws-branding` |
| GitHub Apps | Display name `<Org Name> <Purpose>`, slug `<org>-<purpose>`. Never end a name in "bot": GitHub appends `[bot]` to the login | `JWall Engineering Releases` (`jwall-engineering-releases[bot]`), `jaws-platform-comments` |

Names an ecosystem fixes keep its pattern: `.github`, `homebrew-tap`, `terraform-aws-<name>`.

## Standard repositories

**MUST:** every organization has these repositories, and each one follows the repository conventions.

| Repository | What it holds |
| --- | --- |
| `.github` | The organization profile, `profile/README.md`: what the project is, how its pieces fit, and a table of every repository and every GitHub App. It also provides default community health files for any repository that has none of its own (every repository still ships its own). |
| `<project>-branding` | The project's logo, avatar, README banner, social preview, favicons and fonts, the scripts that render them, and the README header standard. See [Branding](#branding). |
| `<project>` and `<project>-<part>` | The project itself. |

Update `profile/README.md` whenever a repository or an App is added or retired.

## Branding

**MUST:** every organization has a `<project>-branding` repository from the start, and every other repository links to its files instead of copying them, so a change to the brand reaches every repository without a pull request.

- **Standard assets.** Each lives at a fixed path, documented in a table in the branding README with its size and use.

  | Asset | Size | Used for |
  | --- | --- | --- |
  | Logo | 1024 × 1024, transparent | Anywhere that supplies its own background |
  | Avatar | 1024 × 1024, solid background, fits GitHub's circle crop | The organization picture and every App's logo |
  | README banner | 1280 × 320 | The first line of every README in the organization, and the profile |
  | Social preview | 1280 × 640 | Each repository's social preview image |
  | Favicons | 32, 64 and 180 px | Sites, when the project has one |

- **Published paths never move.** Other repositories link to `https://raw.githubusercontent.com/<Org-Name>/<project>-branding/main/<path>`, so moving, renaming or removing a path is a breaking change (`feat!`) that needs every linking repository updated first. What is drawn at a path can change freely; a redrawn asset is a `feat`.
- **Assets are rendered, not hand-edited.** A script draws every asset from the original artwork and fonts committed in the repository. CI fails when a published path is missing, has the wrong size, or no longer matches what the script draws.
- **The README header standard** lives in the branding README as a copyable block: the banner linked to the organization, the repository name as the only level-one heading, then the badges (see [repository-conventions.md](repository-conventions.md#readme-header)).
- **Palette and type** are documented in the branding README: named colors with hex values and uses, and the fonts with their licenses.
- **Licensing.** Code is MIT. The artwork may be all rights reserved instead; when it is, ship `LICENSE` for the artwork and `LICENSE-CODE` for the scripts, as `braveheart-branding` does, and say so in the README.

## Release bot

**MUST:** every organization owns one release bot, a GitHub App named `<Org Name> Releases` (slug `<org>-releases`), and every repository's Release Please workflow uses it. Its commits and pull requests are authored by `<org>-releases[bot]`: the login is the slug plus the `[bot]` GitHub adds, so a name ending in "bot" would read `release-bot[bot]`.

- Release pull requests opened with `GITHUB_TOKEN` don't trigger CI. A pull request opened by an App does, so release pull requests get the same checks as any other.
- Keep the release App private to the organization that owns it. The App stays with the organization when ownership changes.
- **Settings:** leave the webhook off. Grant Contents and Pull requests read and write, with the implied Metadata read. Choose **Only select repositories** and include the repositories that use Release Please. Leave the Workflows permission off.
- **Logo:** the organization avatar from the branding repository.
- **Older organizations.** Braveheart-Chess, Jaws-Platform and the personal account still use `<org>-release-bot` Apps from before this rule. Renaming an App can change its slug and so its bot login, so each rename is its own change, together with every document that names the old login. Rulesets refer to Apps by ID and are unaffected.
- Use one App per purpose and record it in the organization profile. For example, `jwall-engineering-comments` (JWall Engineering Comments) posts plan and preview comments in the repositories that use Jaws sites. Install it only on those repositories.

## Organization secrets and variables

### Release bot secrets

**MUST:** store the release App's credentials as secrets of each publishing repository's **`release` environment**. Allow only the `main` branch and verify that the environment has no additional branch or tag policies before adding credentials. Only the `release-please` job uses that environment.

| Secret | Value |
| --- | --- |
| `RELEASE_BOT_CLIENT_ID` | The release bot's client ID |
| `RELEASE_BOT_PRIVATE_KEY` | The full contents of one of the release bot's `.pem` private keys |

For each repository, run the [settings script from the template checkout](repository-conventions.md#branch-protection-and-merging) to create the `release` environment. Verify the `main`-only rule before adding either key.

```sh
gh secret set RELEASE_BOT_CLIENT_ID   -R <Org-Name>/<repo> --env release --body "<client-id>"
gh secret set RELEASE_BOT_PRIVATE_KEY -R <Org-Name>/<repo> --env release < <org>-releases.private-key.pem
```

- The names are the same in every repository, so every workflow is identical; only the App behind the secrets differs.
- Keep the `.pem` file somewhere only you can read: a new repository needs it.
- Rotate a key by generating a new one on the App, updating each configured `release` environment, and deleting the old key from the App. An App private key can mint tokens for all repositories in the installation, even when each workflow requests a token scoped to one repository.

### Other secrets

- Keep publish and deploy credentials in protected environments. Keep `COMMENTS_APP_PRIVATE_KEY` only in repositories that post Jaws comments and scope that App to commenting. A repository writer can add a workflow that accesses a repository secret, so reserve that scope for credentials whose permissions match this trust boundary.
- Use short-lived AWS credentials through Jaws OIDC roles. Limit trust to the intended repository and reviewed branch, environment, or reusable workflow, as the role permits. Keep publishing and deployment roles out of PR jobs.
- Runtime secrets for deployed infrastructure live in AWS through Jaws, not in GitHub.

## Cloud infrastructure with Jaws

**MUST:** all cloud infrastructure for every project is created and managed by [Jaws](https://github.com/Jaws-Platform/jaws). No organization or repository keeps its own Terraform, state backends, OIDC providers, IAM roles or hand-made resources. The one exception is the hub's `owner/` folders, until `jaws bootstrap` replaces them.

- Jaws standardizes governance, tagging, cost allocation, state and least-privilege CI roles across every project, so a new project starts with all of it.
- Each repository that needs infrastructure is onboarded by one reviewed change to the hub's `config/projects.yaml`, in `JWall-Engineering/platform`, under the project's GitHub owner, and declares what it needs in a `jaws.yaml` at its root. The `Organization` and `Repository` tags tie every resource and every dollar back to the organization and repository that own it.
- If the project needs something Jaws doesn't do, it becomes a feature request on Jaws, not a workaround in the project.

The details for a repository are in [repository-conventions.md](repository-conventions.md#cloud-infrastructure-with-jaws).

## Organization settings

- Require two-factor authentication for members.
- Enable secret scanning and push protection by default where available. Verify the [repository security settings](repository-conventions.md#security-settings), including Dependabot alerts and security updates, on every repository.
- In **Settings → Actions → General**, default `GITHUB_TOKEN` to read-only, turn off Actions creating and approving pull requests, and require approval for all external contributors on public forks. Verify the effective policy on each repository. Leave private fork workflows off by default. If a project needs them, require approval and keep sending write tokens and secrets to fork workflows disabled.
- Inventory the actions and reusable workflows the organization uses. Limit execution to approved dependencies and enforce full-length SHA pinning after CI and release jobs have migrated. Verify the Jaws hub's `@live` calls during rollout. GitHub's SHA policy covers actions, and the allowlist must also permit the hub's reusable workflow paths. [GitHub Actions policy settings](https://docs.github.com/en/organizations/managing-organization-settings/disabling-or-limiting-github-actions-for-your-organization)
- Limit installed Apps and agent accounts to the repositories and permissions they need. Grant workflow write access only for work that requires it. Review App installations, bot accounts, and their access when projects are onboarded or retired. Scope release access separately from general-purpose automation.
- Verify the default-branch ruleset and check sources for every repository, including package taps and distribution repositories. Use the [repository branch protection standard](repository-conventions.md#branch-protection-and-merging).
- The default branch name for new repositories is `main`.
- Set the organization picture to the avatar, and the display name, description and URL to match the profile.

## New organization checklist

Do the steps in this order: the bot needs the organization, the secrets need the bot, and every repository's README needs the branding.

Owner (these need the GitHub web UI or owner credentials):

- [ ] Create the organization `<Org-Name>` on the free plan, with `jwallace145` as owner, and apply the [organization settings](#organization-settings).
- [ ] Create the GitHub App `<Org Name> Releases` (slug `<org>-releases`), owned by the organization, with the [release bot settings](#release-bot). Select the repositories using Release Please and generate a private key.
- [ ] Keep the release App's `.pem` key safe and add the release credentials to each participating repository's protected `release` environment. [Release bot secrets](#release-bot-secrets)
- [ ] Verify the effective [Actions and repository settings](#organization-settings) and the scope of each installed App before the first release.
- [ ] Create the organization's GitHub Projects board, named as the owner chooses, with the Status values `BACKLOG`, `IN PROGRESS`, `BLOCKED` and `DONE` and the built-in workflows on ([ways-of-working.md](ways-of-working.md#the-board)). Name it in `ai-automation`'s `config/tasks.json` once the organization is onboarded for agent tasks.
- [ ] If any repository will use Jaws sites, install `jwall-engineering-comments` (JWall Engineering Comments) on those repositories, not `jaws-platform-comments`.
- [ ] Once the branding exists, set the organization picture and the App's logo to the avatar.

Agent (each repository with the [new repository checklist](repository-conventions.md#new-repository-checklist)):

- [ ] Create `<project>-branding`: the source artwork and fonts, the render script, every standard asset, the published-paths table, the palette and the README header block.
- [ ] Create `.github`: `profile/README.md` with the banner, what the project is, and the repository and App tables.
- [ ] Create the project repositories, each with its own scopes, opening its README with the standard header.
- [ ] For each repository that needs infrastructure, prepare its onboarding change to the hub's `config/projects.yaml` (in `JWall-Engineering/platform`) and its `jaws.yaml` for the owner to review.
- [ ] Update `profile/README.md` with every repository created.
