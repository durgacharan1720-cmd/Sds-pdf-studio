# SDS PDF Studio

**Live App:** [Launch SDS PDF Studio](https://durgacharan1720-cmd.github.io/Sds-pdf-studio/)

A fast, private, offline-capable **PDF Editor & Full Office Suite (Word, Sheets, Slides)** that runs 100% in your browser with zero server file uploads.

## Key Features
- **Direct Click-to-Edit PDF Text**: Edit text directly in place with sub-pixel baseline alignment, magnetic snap guides, arrow-key nudging, and Unicode/Indic font fallback.
- **Direct PDF Tools**: Merge, split/extract (with human page ranges like `1-3, 5, 8-end, odd, even`), Max-Compression Studio with **Target Size (MB) Auto-Tune**, convert Images ↔ PDF, watermark, crop, flatten, and privacy-scrub metadata.
- **Pro Studio**: AcroForm filling, OCR with confidence hints, and **True Redaction** with 1-click **Auto-Scan PII** (Email, Phone, PAN, Aadhaar, SSN, Credit Cards).
- **Human-First Office Suite**:
  - **Word Studio**: Clean writing, tables, DOCX import/export, and 1-click selection **Tighten Text**.
  - **Sheet Studio**: Plain-English formula error helper, 1-click `IFERROR` wrap, floating-point display cleaner, charts, and CSV/XLSX import/export.
  - **Slide Studio**: Precision stage, slash builders, Present Mode, and 1-click **Auto-Fix Deck Contrast**.
- **AI Command Router & Offline Mode**: Works offline via deterministic local PDF commands + PWA Service Worker (`sw.js`), with optional Gemini API integration (bring your own key) and Google Drive sync.

## Privacy
All PDF, Word, Sheet, and Slide processing happens locally in your browser. Files are never uploaded to any third-party server unless you explicitly save to your own Google Drive or send a prompt to your own Gemini API key.
