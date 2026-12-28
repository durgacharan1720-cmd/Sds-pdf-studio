/* === SDS PDF Studio v9.0-r1 — core/export-pipe.js ===
 * Unified Safe Export Pipeline with >=45s iPadOS Safari Blob URL retention & File Picker fallback.
 */
(function () {
  'use strict';
  if (window.SDSExport) return;

  const IPAD_REVOKE_DELAY_MS = 45000;

  function sanitizeFilename(name, fallback) {
    const clean = String(name || fallback || 'document.pdf')
      .replace(/[\\/:*?"<>|\x00-\x1f]/g, '_')
      .trim();
    return clean || (fallback || 'document.pdf');
  }

  function toBlob(data, mime) {
    if (data instanceof Blob) return data;
    if (data instanceof Uint8Array || data instanceof ArrayBuffer) {
      return new Blob([data], { type: mime || 'application/octet-stream' });
    }
    return new Blob([String(data ?? '')], { type: mime || 'text/plain;charset=utf-8' });
  }

  const SDSExport = {
    REVOKE_DELAY_MS: IPAD_REVOKE_DELAY_MS,
    sanitizeFilename,
    download(data, filename, mime) {
      const blob = toBlob(data, mime);
      if (!blob || blob.size === 0) {
        console.warn('[SDSExport] Blocked empty export:', filename);
        return false;
      }
      const safeName = sanitizeFilename(filename, 'export.bin');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = safeName;
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try { a.remove(); } catch (_) {}
      }, 1500);
      setTimeout(() => {
        try { URL.revokeObjectURL(url); } catch (_) {}
      }, IPAD_REVOKE_DELAY_MS);
      if (window.SDSBus) window.SDSBus.emit('export:done', { filename: safeName, size: blob.size, mime: blob.type });
      return true;
    },
    async saveWithPicker(data, filename, mime) {
      const blob = toBlob(data, mime);
      const safeName = sanitizeFilename(filename, 'export.bin');
      if (typeof window.showSaveFilePicker === 'function') {
        try {
          const handle = await window.showSaveFilePicker({ suggestedName: safeName });
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          if (window.SDSBus) window.SDSBus.emit('export:done', { filename: safeName, size: blob.size, picker: true });
          return true;
        } catch (err) {
          if (err && err.name === 'AbortError') return false;
        }
      }
      return this.download(blob, safeName, mime);
    }
  };

  window.SDSExport = SDSExport;
  // Upgrade legacy __sdsSafeDownload to use the 45s retention pipeline
  window.__sdsSafeDownload = function (blob, filename, mime) {
    return SDSExport.download(blob, filename, mime);
  };
})();
