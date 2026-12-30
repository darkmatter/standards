---
description: A workflow job in a private repository must run on a self-hosted runner label (linux, macos, arc, arc-dind, kvm, or arc-kvm), never on a GitHub-hosted runner such as ubuntu-latest. Jobs in public repositories may use any runner. In a private repository, a job that publishes to npm through npm trusted publishing may name a GitHub-hosted label that no self-hosted runner available to the repository carries, such as ubuntu-24.04, with a comment beside runs-on saying why.
include: {"names": ["*.yaml", "*.yml"], "content": ["runs-on"]}
---

The organization runs its own runners, labeled `linux`, `macos`, `arc`,
`arc-dind`, `kvm`, and `arc-kvm`. A job's `runs-on` names one of them, alone or
with `self-hosted`, as in `runs-on: [self-hosted, macos]`. GitHub-hosted labels
include `ubuntu-*`, `windows-*`, and `macos-*` with a version or `-latest`. The
bare `macos` label is self-hosted, but `macos-latest` or `macos-14` is
GitHub-hosted. The rule covers workflow YAML anywhere: in `.github/workflows/`,
in strings that generate a workflow, and in docs that show one. A `runs-on`
that comes from a matrix or expression breaks the rule if any value it can take
is a GitHub-hosted label.

The rule applies to workflows that run in a private repository. A workflow
that runs in a public repository may use any runner, GitHub-hosted ones
included: standard GitHub-hosted runners cost nothing in public repositories
(https://docs.github.com/en/billing/concepts/product-billing/github-actions).
A workflow file stored in one repository but run in another, such as a
monorepo folder exported to its own repository, follows the visibility of the
repository it runs in. In any repository, `runs-on: ubuntu-latest` may still
land on darkmatter's self-hosted `arc-ubuntu` pool, which carries that label
for every repository; a job that must run on GitHub's own machines names a
versioned label such as `ubuntu-24.04`.

In a private repository, one kind of job may still use a GitHub-hosted
runner: a job that publishes to npm through npm trusted publishing, with a
comment beside `runs-on` that says why.
Such a job signs in to npm with its OIDC token (`id-token: write`, granted on
the job or on the workflow) instead of a stored npm token. npm accepts trusted
publishing only from GitHub-hosted runners
(https://docs.npmjs.com/trusted-publishers). The job names a GitHub-hosted
label that no self-hosted runner available to the repository carries, such as
`ubuntu-24.04`. It cannot use `ubuntu-latest` when a self-hosted runner also
carries that label, as darkmatter's `arc-ubuntu` pool does: the job then runs
on that runner, where trusted publishing fails. The exception looks like this:

```yaml
jobs:
  publish:
    # npm trusted publishing works only on GitHub-hosted runners. Not
    # ubuntu-latest: darkmatter's self-hosted arc-ubuntu pool carries it too.
    runs-on: ubuntu-24.04
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/checkout@v7
      # No --provenance: npm refuses provenance from private repositories.
      - run: npm publish
```

## Must

```yaml
jobs:
  release:
    runs-on: arc
    steps:
      - uses: actions/checkout@v7
```

## Never

In a private repository:

```yaml
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
```
