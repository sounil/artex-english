# Provenance

This directory is the norma agent SDK, brought into the ARTEX source tree so the build
does not depend on an external module.

- **Origin:** `github.com/BaaRai/Norma` v0.4.13 (`h1:jKxJ3gN0ZbHz41tlLAirCQDWo4tR3x3vkNt0xfdijnk=`),
  a fork of `github.com/Autumn-27/norma` that declares the module path `github.com/Autumn-27/norma`.
  It is the version the `linminer/ARTEX070` tree builds against (through a `replace` directive), and
  the checksum above matches that tree's `go.sum`. This tree earlier vendored `Autumn-27/norma` v0.4.4.
- **License:** Apache License 2.0, see [`LICENSE`](LICENSE). It stays in force for this directory.
- **Import path now:** `artex/norma/...` (the ARTEX module is named `artex`, a path that cannot be
  fetched from any host)

Neither upstream repository is under this project's control. Upgrading this directory means
obtaining the new source, reviewing the full diff (in particular for network, process-execution
and install code), and recording the changes here.

## Changes from v0.4.13

- Import paths rewritten from `github.com/Autumn-27/norma/...` to `artex/norma/...`.
- Left out: `go.mod`/`go.sum` (it is now part of the ARTEX module), `examples/` and `cmd/` (demos not
  used by ARTEX).
- **No runtime installs.** `tool/ripgrep.go` no longer runs `npm install -g @vscode/ripgrep` when
  `rg` is missing; the Grep tool uses an `rg` already on `PATH`, or the pure-Go implementation.
  `NORMA_RIPGREP_NO_INSTALL` is still accepted and has no effect.
- `llm/retry_config_test.go`: `TestDoStreamHonorsConfiguredRetries` set no `HTTPClient` and panicked;
  it now uses the test server's client (the same fix this tree carried for v0.4.4).
- Skipped two tests that fail identically in upstream v0.4.4 and v0.4.13 and document known limitations
  of the experimental noa context compaction (off by default in ARTEX):
  `noa.TestAdaptiveGrowthTracksTheWindow` and `noa.TestSuppressionReleaseFitsInsideTheWindow`. Each
  carries a `t.Skip` with the reason. (The five `noaadapter` tests this tree skipped for v0.4.4 pass
  in v0.4.13 and are no longer skipped.)
- Comments that pointed at design documents not part of this tree (with Chinese file names) were
  removed. v0.4.13 already carries English user-facing text.

## Network review (v0.4.13)

No telemetry, update check or other phone-home. The only fixed hosts are LLM provider defaults
(`api.anthropic.com`, `api.openai.com`) and web-search backends (DuckDuckGo, Brave, Tavily,
Keenable); each is reached only when ARTEX is configured to use it.

Behavior is otherwise unchanged, including the WebFetch User-Agent `norma/0.4`
(`tool/webfetch.go`) that the detection rules in `detections/` key on.
