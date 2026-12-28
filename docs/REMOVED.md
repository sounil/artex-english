# What was removed or disabled, and why

This edition keeps two rules: the application is **English only**, and it has **no dependency on
code or services outside this project's control** (no built-in destination it contacts on its own,
no fixed image namespace or module owned by someone else, no runtime download of code). This page
records everything taken out or switched off to keep those rules, why, and how to restore it if you
decide you want it. The base is `linminer/ARTEX070` 0.13.13.4 (see [PROVENANCE.md](PROVENANCE.md)).

Sections:

1. [Removed or disabled from the `linminer/ARTEX070` base](#1-removed-or-disabled-from-the-linminerartex070-base)
2. [Already removed upstream (features of this repository's earlier tree)](#2-already-removed-upstream)
3. [Not carried over from this repository's earlier tree](#3-not-carried-over-from-this-repositorys-earlier-tree)
4. [Reviewed and deliberately kept](#4-reviewed-and-deliberately-kept)

---

## 1. Removed or disabled from the `linminer/ARTEX070` base

### Network destinations and dependencies

| What | Where it was | Why | Now / to restore |
|---|---|---|---|
| **Built-in update-check URL** `https://api.github.com/repos/BaaRai/ARTEX/releases/latest` | `server/update_check.go` | The opt-in update check asked a repository this project does not control which version is current, and the banner linked to that repository's releases page | No default source: needs `ARTEX_UPDATE_CHECK=1` **and** `ARTEX_UPDATE_CHECK_URL` (an endpoint you control, GitHub releases API format). The banner names the version and links nowhere (`web/src/app/(main)/_components/main-content.tsx`) |
| **Proxy-test destination** `https://api.ipify.org` | `server/server.go` (`globalProxyTestURL`) | "Test proxy" sent a request to a third-party IP-echo service | Set `ARTEX_PROXY_TEST_URL` to a URL you control; unset, the test reports it is not configured and sends nothing |
| **`replace github.com/Autumn-27/norma => github.com/BaaRai/Norma v0.4.13`** and the module requirement | `go.mod`, `go.sum` | The build downloaded the agent SDK from a third party's repository | The SDK is vendored in [`norma/`](../norma/) from that exact version (checksum-verified). Upgrade only by reviewing a new version's source ([`norma/NOTICE.md`](../norma/NOTICE.md)) |
| **Runtime `npm install -g @vscode/ripgrep`** | `norma/tool/ripgrep.go` (vendored SDK) | When `rg` was missing, the SDK installed code from the npm registry at runtime. ARTEX already suppressed it with `NORMA_RIPGREP_NO_INSTALL=1`; the code path is now gone too | Grep uses an `rg` on `PATH` (the images bundle it) or the pure-Go fallback. To restore, install ripgrep in the image |
| **Go module path** `github.com/Autumn-27/artex` | `go.mod`, every Go import | A host-qualified module path lets Go tooling resolve this code's packages to a download from the old upstream location | Module is named `artex`. Do not restore |
| **Default image namespace** `ghcr.io/linminer/artex-*` | `docker-compose.ghcr.yml`, `deploy/helm/artex/values.yaml` | Running the prebuilt-image stack pulled images built and controlled by someone else | `ARTEX_REGISTRY` (compose) and `images.*.repository` (Helm) are required, with no default. Point them at images your own release workflow publishes (`ghcr.io/<owner>/...`) |
| **Public Interactsh OAST servers** (`oast.pro`, `oast.live`, `oast.site`, `oast.online`, `oast.fun`, `oast.me`) | `egress-guard/lists/base-domains.txt` | The default egress allowlist let task traffic reach third-party servers that accept arbitrary data, a possible exfiltration channel | Commented out. Prefer a self-hosted Interactsh server (Settings → DNSLog) added to `scope-domains.txt`; or uncomment the lines if you accept public OAST |
| **WAFIR schema URL** `https://linminer.github.io/ARTEX070/waf-rule-format/wafir-0.1.schema.json` | `wafir/types.go` (`SchemaURL`), `docs/waf-rule-format/wafir-0.1.schema.json` (`$id`), test vectors | Every generated WAF rule carried it as `$schema`; schema-aware editors fetch that URL when a rule file is opened | `urn:artex:wafir:0.1`, which nothing fetches; vectors regenerated with `WAFIR_GEN=1`. Rules exported by other instances with the old value still parse and verify |
| **Issue/PR triage bot** | `.github/workflows/bot.yml`, `.github/scripts/bot.sh` | Hardcoded to the `BaaRai` maintainer, and sent issue and pull-request text to `api.deepseek.com` | Removed. Restoring it would send repository content to a third-party API |
| **README badges** from `badgen.net` / `img.shields.io` querying `linminer/ARTEX070` | `README.md` | Third-party image services queried with another project's repository; shown that project's data | Removed |
| **Links to upstream repositories** (issues, PRs, commits, releases, compare views) | `README.md`, `CHANGELOG.md` link definitions, `docs/*.md`, `SECURITY.md`, `CONTRIBUTING.md`, `INSTALL.md`, Helm `Chart.yaml`, issue template | Readers were sent to repositories this project does not control, including for security reports and installation | Upstream repositories are named as plain text (for example `PR #764 (BaaRai/ARTEX)`); security reports, issues and installation point at this repository |

### Localization

| What | Where it was | Why | Now |
|---|---|---|---|
| Language picker in Preferences | `web/src/app/(main)/_components/sidebar/layout-controls.tsx` | English-only UI | Removed |
| Locale detection, stored preference (`artex.locale`), `LOCALES`, `setLocale` | `web/src/i18n/index.ts` | English-only UI | `t()` returns the English text and fills `{placeholders}`; `intlLocale` is `en-US` |
| Dictionaries `fr`, `pt-BR`, `tr`, `vi`, `zh-CN` | `web/src/i18n/locales/*.json` | English-only UI | Removed |
| Dictionary checker | `web/scripts/check-i18n.mjs` | Nothing left to check | Removed; `test:i18n` now asserts the English-only behavior, and CI runs the CJK gate `scripts/check-web-cjk.py` on the built UI |

---

## 2. Already removed upstream

These were features of this repository's earlier tree (the 0.3.15 line). `linminer/ARTEX070` had
already removed them, so this edition does not have them.

| What | Why upstream removed it / what replaces it |
|---|---|
| **One-click self-update** (`selfupdate/`, `server/update.go`, the Settings update card and top-bar badge) | ARTEX became Docker-only; you update by rebuilding or pulling images. Only the notification-only update check remains (section 1) |
| **Hardcoded public DNS resolvers** for asset enrichment (Cloudflare, Google, Quad9, OpenDNS) | Enrichment uses `ARTEX_DNS_RESOLVERS` or the host's `/etc/resolv.conf`, and is off if neither is set |
| **`artex-enrich/1.0` enrichment User-Agent**, the Chinese guard marker, the `:8787` default port | Replaced by Go's default User-Agent (or the opt-in `ARTEX-Assessment/1.0` label), an English marker and `:7878`. The detection rules keep the old values as legacy indicators ([detections/README.md](../detections/README.md#indicators-across-builds)) |

---

## 3. Not carried over from this repository's earlier tree

The previous `main` (`e56b0fc`) was a separate English-only snapshot of the 0.3.15 line. Its own
features were carried over where they still apply (detection rules and tests, the defense guide,
the CJK gate, the doc-link check, the pre-commit hook, MAINTAINING, CODE_OF_CONDUCT). These were not:

| What | Why |
|---|---|
| `web/messages/en.json`, `next-intl` setup (`web/src/i18n/config.ts`, `request.ts`, `datetime.ts`, `intl-runtime-provider.tsx`), `web/src/lib/builtin-i18n.ts`, `agent-i18n.ts` | The base has its own string layer; it is now English-only through `t()` |
| `agent/outputlang.go` | Replaced by the base's code-owned `EnglishOnlyDirective` (`agent/prompt.go`) |
| `llmrec/stoptrace.go` (refusal / content-filter stop reasons in run traces) | The base has its own equivalent (`agent/providerstop.go`, refusal handling in `llmrec` and the planner) |
| `server/tool_desc_legacy.go` (one-time migration of Chinese built-in tool descriptions) | Not in the base. Databases created by the earlier tree already ran that migration. **Upgrading a database from the earlier tree to this schema has not been tested**; back it up first |
| `*_localized_test.go` (about 60 files) and other tests of removed code | They tested the earlier tree's code, which the base replaced |
| `.github/workflows/web.yml` | Its CJK gate is now a step in `.github/workflows/ci.yml` |
| `.github/workflows/external-links.yml`, `scripts/check-external-links.py`, `scripts/external-links-allowlist.txt` | A weekly CI job that sent a request to every external URL in the docs: a recurring outbound activity, left out under the no-uncontrolled-connections rule. Restore from `e56b0fc` if you want it |
| Issue templates `bug_report.yml`, `feature_request.yml`, `config.yml`, `PULL_REQUEST_TEMPLATE.md` | The base ships its own (`installation.yml`, `pull_request_template.md`). Restore from `e56b0fc` if you prefer them |
| `build-cloud.sh`, `start-cloud.sh`, `dev.sh` | Bare-binary build and run scripts; the base is Docker-only |
| `screenshots/en/` | The base ships its own screenshots in `screenshots/` |
| The five `noaadapter` test skips in `norma/` | Those tests pass in norma v0.4.13 |

---

## 4. Reviewed and deliberately kept

Each of these reaches the network, but only on an explicit operator action or configuration, or
pins what it downloads. All are listed in the README's
[Outbound network connections](../README.md#outbound-network-connections).

- **LLM providers, web search (off by default), notifications, Entra SSO, DNSLog, MCP servers**:
  reached only when configured.
- **`install.sh`** offers to run Docker's installer from `get.docker.com`; **`update.sh`** offers
  `git pull` from your checkout's own `origin`.
- **`Dockerfile.mcp-rea`** downloads a jadx jar from a third-party GitHub release, verified against a
  pinned SHA-256. **`wordlists/fetch-seclists.sh`** (run by hand) downloads pinned, checksum-verified
  wordlists. **`docker-compose.ghidra.yml`** (optional) uses a third-party image pinned by digest.
- **`.github/dependabot.yml`** proposes dependency updates as pull requests; nothing merges without
  you.
- **Release workflow**: publishes to the namespace of the repository that runs it; Docker Hub
  publishing only if you set `DOCKERHUB_ENABLED`.
- **`cdncheck`** (linked through ProjectDiscovery `dnsx`) asks the OS for an IPv6 route at startup;
  this sends no packet, and ARTEX never creates a client that would use its built-in public resolvers.
- **CJK strings** limited to legacy data mappings, Unicode test inputs, legacy detection indicators
  and unused third-party bundle content ([MAINTAINING.md](../MAINTAINING.md#2-what-stays-in-english-and-the-allowed-cjk-exceptions)).
- **`docs/security-audit-backdoor-exfil-2026-12-16.md`**: `linminer/ARTEX070`'s own review, kept
  unchanged as upstream's claim; it describes the update check as it was before section 1's change.
