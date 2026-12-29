# SDS PDF Studio (v9.65)

**Live App:** https://durgacharan1720-cmd.github.io/Sds-pdf-studio/

SDS PDF Studio is a 100% client-side, offline-capable Progressive Web App (PWA) for PDF editing, Word/Sheet/Slide creation, document forensics, preflight/accessibility auditing, and multi-discipline engineering, business, and project workflows—with **zero server uploads**.

## Highlights (v9.65)
- **706 Pro Tools across 4 Modes:** Standard, Engineer, Business, and Project workspaces.
- **4 Lazy Command Shards:** Tier-1 cold-boot `commands.json` (430 core + Standard commands) plus on-demand `commands-eng.json`, `commands-biz.json`, and `commands-proj.json` (`~280.4 KB` total cold-boot gzip).
- **Compact Bundled Architecture:** 148 lazy modules packaged into 24 fast on-demand bundles inside `modules/` so the entire repository uploads cleanly in a single GitHub batch.
- **Offline-First PWA (`sw.js v9.65`):** Tier-1 shell cache + Tier-2 stale-while-revalidate module and command-shard caching.
- **Universal Multi-Script IME:** Offline phonetic & Anu/keymap transliteration across 12 scripts (including Telugu, Devanagari, Tamil, Urdu/Arabic RTL).
- **Hardened Core PDF Forensics & Preflight:** ReDoS-hardened redaction leak verifier, `/ByteRange` digital signature inspector, invoice reconciler, batch revision diff, `/Info` + XMP metadata privacy scrubber, `/Linearized` & `startxref` auditor, AcroForm `/TU` accessibility & OWASP-safe CSV schema exporter, and booklet imposition planner.
- **Automated Static Gate:** Run `node scripts/preflight-audit.js` to verify 4-shard command deduplication, forbidden runtime patterns, programmatic module exports, `node --check`, HTML/SEO integrity, and cold-boot gzip budgets.

## Repository Structure
- `index.html`, `sw.js`, `manifest.json`, `commands*.json` — PWA entry shell, service worker, and 4 lazy command shards
- `core/` — Core runtime, command bus, state store, export pipeline, and lazy module loader
- `modules/` — 24 lazy-loaded studio & domain bundles
- `scripts/` — Pre-flight static audit gate and benchmark tools
- `tests/`, `docs/`, `.github/` — Playwright cross-browser CI workflow and runbook
