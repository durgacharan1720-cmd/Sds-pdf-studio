# SDS PDF Studio — External Battle-Testing & Public Rollout Runbook (Layers 4 & 6)

## Layer 4 — Real-Device & Hostile Network Test Matrix

| Target Device / Engine | Memory / Runtime Stress Test | Pass Criteria |
|---|---|---|
| **iPadOS / iOS Safari (WebKit)** | Open 80–150 MB scanned PDF + run ONNX OCR + Canvas zoom | Stay under **512 MB** ONNX WASM cap & **< 16.7M px** Canvas cap; 0 WebKit Jetsam tab reloads; `32px` grouped bar & `0px` horizontal overflow. |
| **4 GB RAM Android Chrome** | 100-page merge + batch watermark + blob export | 0 OOM kills; blob URLs revoked within `45s`; `>= 16px` mobile inputs (no iOS/Android auto-zoom). |
| **Windows Edge (Chromium)** | Airplane-mode SW reload + True Redaction + Word/Excel export | Offline reload succeeds; exported PDF passes `qpdf --check` & `pdftotext` zero-leak audit. |
| **Linux Firefox (Gecko)** | Full 4-mode switch + lazy-chunk load under Slow 3G / Fast 3G | 0 uncaught JS errors; graceful retry banner on simulated 503 chunk drop. |

### Hostile Network Verification Commands
- **Slow 3G**: 400 ms RTT, 500 Kbps down / 250 Kbps up — cold boot `< 25s`, lazy chunk loads show non-blocking progress without freezing UI.
- **Fast 3G**: 150 ms RTT, 1.6 Mbps down / 750 Kbps up — cold boot `< 8s`, lazy chunk loads `< 3s`.
- **Mid-load Drop**: Abort `modules/*.js` with HTTP 503 — app displays clean in-app retry toast (zero `window.alert`/`confirm`) and recovers when network returns.

## Layer 6 — Public Adversarial Human Rollout ("Try to Break It")

### Pre-Launch Gate
1. Confirm **1-click "Copy Sanitized Diagnostics"** button is live in SDS PDF Studio (copies only browser/OS, app version, active mode, tool ID, chunk name, stack trace, file size, and page count — **never** document text or filenames).
2. Confirm `.github/ISSUE_TEMPLATE/bug-report-sanitized.yml` is live on `main`.
3. Confirm `.github/workflows/battle-test-ci.yml` is green across Chromium, Firefox, WebKit, Lighthouse CI, and `qpdf`/`pdftotext` external audit.

### 3-Wave Staged Rollout
- **Wave 1 — Technical & Privacy Stress-Testers**: Show HN, `r/selfhosted`, `r/opensource`, `r/webdev` — invite adversarial PDFs, network-tab zero-upload audits, and Firefox/Safari edge-case reports.
- **Wave 2 — Indian Real-World Document Communities**: Indian CA / GST / MCA V3 practitioner groups & JEE/engineering student communities — stress-test MCA V3 pre-DSC sizing, GST e-invoices, eCourts scans, and NTA/NCERT Indic OCR.
- **Wave 3 — Broad Launch**: Product Hunt (lead with Airplane-Mode offline + `pdftotext` true-redaction verification GIF) + AlternativeTo listing.
