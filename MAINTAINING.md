# Maintainer Guide

This document lays out how a **maintainer** keeps this codebase consistent: the English-only rule,
the no-uncontrolled-dependency rule, how to bring in upstream changes, and the checks to run.
Contribution scope and legal responsibility live in [CONTRIBUTING.md](CONTRIBUTING.md); user-facing
guidance lives in [README.md](README.md); the release mechanics live in
[docs/RELEASING.md](docs/RELEASING.md).

This tree builds on `linminer/ARTEX070` (itself a fork of `BaaRai/ARTEX`, from `Autumn-27/ARTEX` by
way of `jiwoochris/artex-global`). None of those repositories is under this project's control, so
treat anything taken from them as outside code: review it before it lands, and never point builds,
updates, images or links at them. [docs/PROVENANCE.md](docs/PROVENANCE.md) records the exact base.

---

## 1. The structure at a glance

- **English only.** The UI, server messages, logs, notifications, reports, agent prompts, tool
  descriptions and documentation are English. There is no language setting and no translation file.
- **UI strings** are written in English at the call site through `t()` from `web/src/i18n`, which
  only fills `{placeholders}`. Do not add a dictionary, a locale list or a language picker.
- **Agent output.** `EnglishOnlyDirective` in `agent/prompt.go` is appended (in code, so a stored
  prompt cannot remove it) to every agent's system prompt and the compactor's.
- **Vendored code.** The agent SDK lives in [`norma/`](norma/) (see
  [`norma/NOTICE.md`](norma/NOTICE.md)); there is no external module dependency for it.
- **Go module path** is `artex`. Never reintroduce `github.com/Autumn-27/...` (or any host) as a
  module path or a `replace` target.

---

## 2. What stays in English, and the allowed CJK exceptions

Only these deliberate Chinese, Japanese or Korean strings may remain:

- **legacy mappings for old stored data**, for example the `[模型]` model-verdict prefix read from
  databases written by earlier versions (`db/intercept.go`, `db/schema.sql`);
- **test inputs** that check Unicode handling (IDN hosts, CJK finding names, truncation);
- **detection indicators of earlier builds** in `detections/` (the Chinese guard marker
  `【ARTEX 平台管控·非目标防御】`), which current builds no longer write;
- **third-party bundle content** that is never rendered (the `@antv/g6` plugin defaults and
  `html2canvas` numeral tables in the web bundle).

The CI gate (`scripts/check-web-cjk.py`) checks the exported UI HTML. Anything else that puts CJK on
screen must be translated.

---

## 3. No dependencies on code or services outside this project's control

Every change, and especially every upstream import, must keep these true. Section 5 has the checks.

1. No built-in URL that the application contacts on its own. Opt-in features (update check, proxy
   test) take an operator-set URL and do nothing without it.
2. No fixed image namespace someone else owns in compose files, the Helm chart or docs. Releases
   publish to `ghcr.io/<owner>/...` of whichever repository runs the workflow.
3. No module fetched from an upstream owner's repository; vendor and review instead (like `norma/`).
4. No runtime install or download of code (the vendored norma no longer runs `npm install`).
5. No CI job that sends repository content to a third-party service.
6. Upstream repositories are named as plain text in docs, never as links.

---

## 4. Bringing in upstream changes

### 4.1 Inspect the difference in a disposable clone

Never add an upstream repository as a remote of this checkout. Clone it separately:

```bash
mkdir -p /tmp/artex-upstream && cd /tmp/artex-upstream
git clone https://github.com/linminer/ARTEX070 up      # outside code: review only
cd up
git log --oneline ae5b771e..origin/main                # unapplied commits since the recorded base
git diff --stat ae5b771e origin/main
```

### 4.2 Classify the changed files

- **Applies cleanly** (no file this edition changed): copy over, then rewrite
  `github.com/Autumn-27/artex/` → `artex/` and `github.com/Autumn-27/norma/` → `artex/norma/` in Go
  imports.
- **Touches a file this edition changed** (see the table in [docs/PROVENANCE.md](docs/PROVENANCE.md)):
  merge by hand and keep this edition's behavior.
- **`go.mod` changes a norma version**: obtain that version's source, verify it against upstream's
  `go.sum`, review the full diff (network, process execution, install code), update `norma/`, and
  record it in `norma/NOTICE.md`.
- **New UI locale dictionaries or language controls**: do not bring them in.
- **New outbound destinations** (any new hardcoded `http(s)://` host, image namespace, CI secret
  sent to a third party): apply section 3 before it lands.
- **Changed detection indicators** (guard marker, ports, User-Agents, schema): see 5.4.

### 4.3 Apply and record

Apply on a branch, run section 5, and update the base commit in
[docs/PROVENANCE.md](docs/PROVENANCE.md) and section 4.1 above. Record anything you remove or switch
off, with the reason, in [docs/REMOVED.md](docs/REMOVED.md).

---

## 5. Checks

### 5.1 Build and test

```bash
go build ./... && go vet ./... && go test ./...      # PostgreSQL-backed tests need ARTEX_PG_DSN
cd web && npm ci && npm run test:i18n && npm run build:static && cd ..
python3 -I scripts/check-web-cjk.py web/out          # 0 CJK leaks in the built UI
python3 -I scripts/check-doc-links.py                # internal doc links resolve
```

### 5.2 Outbound sweep

List every external host hardcoded in non-test Go and UI code and account for each one in the README's
[Outbound network connections](README.md#outbound-network-connections) table:

```bash
git grep -hoIE 'https?://[A-Za-z0-9.-]+\.[A-Za-z]{2,}' -- '*.go' ':!*_test.go' 'web/src' \
  | sort | uniq -c | sort -rn
git grep -nIiE 'linminer|BaaRai|Autumn-27|jiwoochris' -- ':!CHANGELOG.md' ':!detections' ':!docs/PROVENANCE.md'
```

The second command should print only plain-text attributions.

### 5.3 English only

`npm run build:static` followed by `scripts/check-web-cjk.py` (5.1) is the gate. For the backend,
search new or changed Go strings for CJK outside the exceptions in section 2.

### 5.4 Detection indicators still match the source

`detections/tests/run-all.sh` (Docker) runs the eight rule tests plus the harness, triage and
defense-template gates; the `detections` workflow and the pre-commit hook run it too. The indicators
test fails when a pinned indicator no longer appears in the source that emits it. When an upstream
change alters an indicator:

- keep the old value (earlier builds still run) by marking it `legacy` in
  `detections/tests/indicators/check.py` and citing `legacy:...` as its source in
  `detections/indicators/artex_indicators.csv`;
- add the new value as a current indicator, to the rules, the CSV and the MISP event, with a
  positive `sigma_match` event;
- update the table in [detections/README.md](detections/README.md#indicators-across-builds).

---

## 6. Releases

Follow [docs/RELEASING.md](docs/RELEASING.md). Images publish to `ghcr.io/<owner>/artex-*` of the
repository that runs the workflow; a new GHCR package may start private, so check its visibility. To
deploy published images, set `ARTEX_REGISTRY` (compose) or `images.*.repository` (Helm) to that
namespace.
