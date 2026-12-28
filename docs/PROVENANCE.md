# Provenance & verification

ARTEX is an autonomous offensive-security tool, so "trust me, it's safe" is not good enough:
every claim on this page is meant to be **checked**, not taken on faith. This document records
where this edition comes from, what it changes relative to the code it builds on, and how to
verify that an image you run is the reviewed code and nothing else.

## Heritage

This repository is an English-only edition of ARTEX with no dependency on code or services outside
this project's control. Its lineage, none of which is under this project's control:

1. `Autumn-27/ARTEX`, the original project (AGPL-3.0; no longer public).
2. `jiwoochris/artex-global`, the multilingual edition. This repository's first English-only tree
   (base `0.3.15-global.1`, October 2026) came from it.
3. `BaaRai/ARTEX`, a continuation of the original.
4. `linminer/ARTEX070`, a fork of `BaaRai/ARTEX` that added releases 0.4.0 through 0.13.13.4
   (retests, WAFIR, finding-graph intelligence, sandbox and egress hardening, RBAC/SSO, exploitation
   skills and more).

**Current base.** This tree is `linminer/ARTEX070` `main` at

```
ae5b771e2e0ed008072a96134c8c9c7fc99640f1
v0.13.13.4 (2026-12-22, "Merge pull request #191 from linminer/release-0.13.13.4")
```

with the changes below applied on top. The git history below that commit is `linminer/ARTEX070`'s
own; this repository's earlier English-only snapshot (`e56b0fc` on the old `main`) shares no history
with it.

## What this edition changes on top of the base

| Area | Change |
|---|---|
| Go module | Renamed from `github.com/Autumn-27/artex` to `artex`, a path no Go tool can resolve to a download |
| Agent SDK | `norma` vendored in [`norma/`](../norma/) from `BaaRai/Norma` v0.4.13 (`h1:jKxJ3gN0ZbHz41tlLAirCQDWo4tR3x3vkNt0xfdijnk=`, the base's `go.sum` pin); the `replace` to `BaaRai/Norma` is gone. No runtime `npm install` of ripgrep. Details in [`norma/NOTICE.md`](../norma/NOTICE.md) |
| English only | UI language picker, locale detection and the `fr`/`pt-BR`/`tr`/`vi`/`zh-CN` dictionaries removed; `t()` returns the English text; CJK gate on the built UI (`scripts/check-web-cjk.py`) in CI |
| Update check | No built-in URL (was `api.github.com/repos/BaaRai/ARTEX/...`): needs `ARTEX_UPDATE_CHECK=1` **and** `ARTEX_UPDATE_CHECK_URL`; the banner links nowhere |
| Proxy test | No built-in destination (was `api.ipify.org`): uses `ARTEX_PROXY_TEST_URL` |
| Images | `docker-compose.ghcr.yml` requires `ARTEX_REGISTRY` and the Helm chart requires each `images.*.repository` (both defaulted to `ghcr.io/linminer/...`) |
| Egress allowlist | Public Interactsh `oast.*` servers commented out of `egress-guard/lists/base-domains.txt` |
| WAFIR | `$schema` / `$id` is `urn:artex:wafir:0.1` (was a `linminer.github.io` URL); conformance vectors regenerated |
| CI | Upstream's issue/PR bot (sent issue text to an external LLM API) removed; detections workflow and CJK gate added |
| Detection material | `detections/`, `docs/defense-en.md` and the pre-commit hook carried over from this repository's earlier tree and updated to cover the indicators of both earlier builds and this one |
| Docs | Upstream repositories named as plain text instead of links; README, INSTALL, SECURITY, CONTRIBUTING and this page rewritten for this edition |

Every removal and the reason for it, including what this repository's earlier tree had and this one
does not, is recorded in [REMOVED.md](REMOVED.md).

No new third-party runtime dependency was added: `go.mod` loses the `norma` requirement and its
`replace` (the code is now in-tree) and gains nothing; `web/package.json` gains nothing.

### Reproduce the diff yourself

Do this in a **separate, disposable clone** of the base, never by adding an upstream repository as a
remote of your working checkout, so nothing upstream publishes can reach your branches by accident:

```bash
mkdir -p /tmp/artex-review && cd /tmp/artex-review
git clone https://github.com/linminer/ARTEX070 base        # outside code: review only
git -C base checkout ae5b771e2e0ed008072a96134c8c9c7fc99640f1
git clone <your repository URL> edition

# Everything this edition changes on top of the base (module-path renames dominate the count):
diff -r --exclude=.git base edition | less
# Dependency delta — should show only the removed norma requirement:
diff base/go.mod edition/go.mod
diff base/web/package.json edition/web/package.json
```

## Upstream's own provenance

`linminer/ARTEX070` documents that it forked `BaaRai/ARTEX` at upstream v0.7.0 and that its divergence
point from `BaaRai/ARTEX` is `6581f8045ab010af8acbf04a80db86e78befba0b` (`v0.7.1-778-g6581f804`,
2026-12-11), adding no third-party dependencies of its own. Its backdoor / exfiltration /
application-security review of its tree is kept, unchanged, in
[security-audit-backdoor-exfil-2026-12-16.md](security-audit-backdoor-exfil-2026-12-16.md). Treat both
as upstream's claims to check, not guarantees; this edition's own outbound review is in the README
([Outbound network connections](../README.md#outbound-network-connections)).

## Verifying an image you pulled

ARTEX is Docker only. Releases are built only by
[`.github/workflows/release.yml`](../.github/workflows/release.yml) from a pushed tag, and publish to
the GitHub Container Registry namespace of the repository that runs the workflow
(`ghcr.io/<owner>/artex-{panel,runner,worker,egress-proxy}`). Each image is built with buildx
`provenance: true` and `sbom: true`, so it carries a Sigstore-signed SLSA build-provenance attestation
and a CycloneDX SBOM. In the commands below, `<owner>/<repo>` is the repository whose release you run.

**1. Build provenance (who built it, from which commit).** Verify the attestation binds the image to
that repository's release workflow (needs the GitHub CLI):

```bash
gh attestation verify oci://ghcr.io/<owner>/artex-runner:<tag> --repo <owner>/<repo>
```

A pass proves the image was produced by that repository's release workflow from a specific commit;
a locally built or tampered image will not verify. Repeat for each image you run.

**2. SBOM (what's inside).**

```bash
docker buildx imagetools inspect ghcr.io/<owner>/artex-runner:<tag> --format '{{ json .SBOM }}'
```

**3. Provenance detail** (builder, source commit, materials):

```bash
docker buildx imagetools inspect ghcr.io/<owner>/artex-runner:<tag> --format '{{ json .Provenance }}'
```

## Building from source

The most direct way to trust an image is to build it yourself from a tag: the build stamps its
version from `git describe`, so a clean tagged checkout reproduces the release version string. See
[`INSTALL.md`](../INSTALL.md) and [`RELEASING.md`](RELEASING.md).

---

*Reporting a security issue? See [`SECURITY.md`](../SECURITY.md): reports go to this repository's
private advisory form, not to any upstream project.*
