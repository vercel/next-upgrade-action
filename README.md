# next-upgrade-action

A reusable GitHub Actions workflow that upgrades a Next.js app on a schedule. When a release matches your upgrade policy, a hosted coding agent (Codex or Claude Code) upgrades and verifies the app, then the workflow opens a pull request for you to review.

It runs the same upgrade as [`next upgrade --agent`](https://nextjs.org/docs/app/guides/upgrading/agent-upgrade), unattended in CI.

## Setup

Run this from your app's directory:

```sh
npx next@canary upgrade --ci
```

The CLI asks for the upgrade policy and the hosted agent, then uses the GitHub CLI to open a setup pull request that adds `.github/workflows/next-upgrade.yml`. It then helps you store the two repository secrets:

| Secret                          | Value                                                                                                                                                               |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_UPGRADE_AGENT_CREDENTIAL` | An OpenAI API key for Codex, an Anthropic API key for Claude Code, a Vercel AI Gateway API key for either, or a Claude subscription token from `claude setup-token` |
| `NEXT_UPGRADE_PUBLISH_TOKEN`    | A fine-grained personal access token for this repository with read and write access to Contents and Pull requests                                                   |

Setup requires:

- A GitHub.com `origin` and a signed-in GitHub CLI account that can push to the repository and add workflow files.
- A single app using npm, pnpm, or Yarn 1, with one lockfile committed alongside its `package.json` on the default branch. Workspaces, Yarn 2 and later, and Bun aren't supported.

See [Run scheduled upgrades on GitHub](https://nextjs.org/docs/app/guides/upgrading/agent-upgrade#run-scheduled-upgrades-on-github) for the full guide.

## Workflow

The setup pull request pins this workflow to a commit:

```yaml
on:
  schedule:
    - cron: "0 0 * * *" # daily
  workflow_dispatch:

jobs:
  upgrade:
    uses: vercel/next-upgrade-action/.github/workflows/next-upgrade.yml@<commit>
    with:
      next-version: <version>
      policy: security
      agent: codex
    secrets:
      agent-credential: ${{ secrets.NEXT_UPGRADE_AGENT_CREDENTIAL }}
      publish-token: ${{ secrets.NEXT_UPGRADE_PUBLISH_TOKEN }}
```

It runs daily by default. Edit the cron expression to change the schedule, or start a run from **Actions > Next.js upgrade > Run workflow**.

### Inputs

| Input                | Description                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| `next-version`       | Next.js version whose CLI checks the app. Required.                                                             |
| `policy`             | `security` (only for security advisories) or `latest` (every new stable release). Required.                     |
| `agent`              | `codex` or `claude`. Required.                                                                                  |
| `auth`               | How the agent uses `agent-credential`: `api-key` (default), `ai-gateway`, or `subscription` (Claude Code only). |
| `app-path`           | Repository-relative path of the app. Defaults to `.`.                                                           |
| `model`              | Agent model. Empty uses the agent CLI default.                                                                  |
| `effort`             | Agent reasoning effort. Empty uses the model default.                                                           |
| `telemetry-disabled` | Disable Next.js telemetry for the workflow. Defaults to `false`.                                                |

## How a run works

Each run checks whether an upgrade is needed before it starts a hosted agent:

1. If an upgrade pull request from an earlier run is still open, the workflow stops.
2. Otherwise, it checks the app against the policy. If the app is already up to date, the workflow stops.
3. If an upgrade is available, the hosted agent upgrades and verifies the app, and the workflow opens a pull request with the changes.

The agent never holds your credentials. It runs as a separate user without a GitHub token, and a local proxy injects the provider key only for an allowlist of provider endpoints. The workflow checks the agent's changes before it publishes them.
