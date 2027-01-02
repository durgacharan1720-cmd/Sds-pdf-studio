(function(root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    var api = factory();
    root.SDSDocScanner = api;
    root.SDS_DOC_SCANNER = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this, function() {
  "use strict";

  var MODULE_ID = "sds-doc-scanner";
  var VERSION = "v9.83";
  var MAX_WARP_DIM = 2200;

  // --- 1. Geometry & 8-DOF Projective Homography ---
  function orderCorners(pts) {
    if (!Array.isArray(pts) || pts.length !== 4) return pts;
    var arr = pts.map(function(p) { return { x: Number(p.x) || 0, y: Number(p.y) || 0 }; });
    var bySum = arr.slice().sort(function(a, b) { return (a.x + a.y) - (b.x + b.y); });
    var tl = bySum[0], br = bySum[3];
    var rest = [bySum[1], bySum[2]];
    var tr = (rest[0].x - rest[0].y) >= (rest[1].x - rest[1].y) ? rest[0] : rest[1];
    var bl = tr === rest[0] ? rest[1] : rest[0];
    return [tl, tr, br, bl];
  }

  function isValidConvexQuad(pts) {
    if (!Array.isArray(pts) || pts.length !== 4) return false;
    var sign = 0;
    for (var i = 0; i < 4; i++) {
      var a = pts[i], b = pts[(i + 1) % 4], c = pts[(i + 2) % 4];
      var cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      if (Math.abs(cross) < 1e-3) return false;
      var s = cross > 0 ? 1 : -1;
      if (sign === 0) sign = s;
      else if (sign !== s) return false;
    }
    return true;
  }

  function solveLinear8(A, b) {
    var n = 8;
    var M = [];
    for (var i = 0; i < n; i++) M[i] = A[i].concat([b[i]]);
    for (var col = 0; col < n; col++) {
      var piv = col;
      var maxV = Math.abs(M[col][col]);
      for (var r = col + 1; r < n; r++) {
        var v = Math.abs(M[r][col]);
        if (v > maxV) { maxV = v; piv = r; }
      }
      if (maxV < 1e-12) return null;
      if (piv !== col) { var tmp = M[col]; M[col] = M[piv]; M[piv] = tmp; }
      var div = M[col][col];
      for (var j = col; j <= n; j++) M[col][j] /= div;
      for (var r2 = 0; r2 < n; r2++) {
        if (r2 === col) continue;
        var f = M[r2][col];
        if (f === 0) continue;
        for (var j2 = col; j2 <= n; j2++) M[r2][j2] -= f * M[col][j2];
      }
    }
    var x = new Array(n);
    for (var k = 0; k < n; k++) x[k] = M[k][n];
    return x;
  }

  // Computes H mapping srcPts[i] -> dstPts[i] (returns 9-element array [h0..h7, 1])
  function solveHomography(srcPts, dstPts) {
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var sx = srcPts[i].x, sy = srcPts[i].y;
      var dx = dstPts[i].x, dy = dstPts[i].y;
      A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
      b.push(dx);
      A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
      b.push(dy);
    }
    var h = solveLinear8(A, b);
    if (!h) return null;
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }

  function applyHomography(H, x, y) {
    var w = H[6] * x + H[7] * y + H[8];
    if (Math.abs(w) < 1e-12) return { x: 0, y: 0 };
    return {
      x: (H[0] * x + H[1] * y + H[2]) / w,
      y: (H[3] * x + H[4] * y + H[5]) / w
    };
  }

  function computeOutputSize(pts, maxDim) {
    var cap = maxDim || MAX_WARP_DIM;
    var topW = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    var botW = Math.hypot(pts[2].x - pts[3].x, pts[2].y - pts[3].y);
    var leftH = Math.hypot(pts[3].x - pts[0].x, pts[3].y - pts[0].y);
    var rightH = Math.hypot(pts[2].x - pts[1].x, pts[2].y - pts[1].y);
    var w = Math.max(16, Math.round(Math.max(topW, botW)));
    var h = Math.max(16, Math.round(Math.max(leftH, rightH)));
    var mx = Math.max(w, h);
    if (mx > cap) {
      var s = cap / mx;
      w = Math.max(16, Math.round(w * s));
      h = Math.max(16, Math.round(h * s));
    }
    return { width: w, height: h };
  }

  // Bilinear-interpolated inverse homography perspective warp
  function warpPerspective(srcImgData, srcPts, outW, outH) {
    var sw = srcImgData.width, sh = srcImgData.height, sd = srcImgData.data;
    var dstPts = [
      { x: 0, y: 0 },
      { x: outW - 1, y: 0 },
      { x: outW - 1, y: outH - 1 },
      { x: 0, y: outH - 1 }
    ];
    // Inverse homography: dst -> src
    var Hinv = solveHomography(dstPts, srcPts);
    var out = new Uint8ClampedArray(outW * outH * 4);
    if (!Hinv) return { width: outW, height: outH, data: out };
    var h0 = Hinv[0], h1 = Hinv[1], h2 = Hinv[2];
    var h3 = Hinv[3], h4 = Hinv[4], h5 = Hinv[5];
    var h6 = Hinv[6], h7 = Hinv[7], h8 = Hinv[8];
    var maxX = sw - 1, maxY = sh - 1;
    var di = 0;
    for (var y = 0; y < outH; y++) {
      var nx = h1 * y + h2;
      var ny = h4 * y + h5;
      var nw = h7 * y + h8;
      for (var x = 0; x < outW; x++) {
        var invW = 1 / nw;
        var sx = nx * invW;
        var sy = ny * invW;
        nx += h0; ny += h3; nw += h6;
        if (sx < 0) sx = 0; else if (sx > maxX) sx = maxX;
        if (sy < 0) sy = 0; else if (sy > maxY) sy = maxY;
        var x0 = sx | 0, y0 = sy | 0;
        var x1 = x0 < maxX ? x0 + 1 : maxX;
        var y1 = y0 < maxY ? y0 + 1 : maxY;
        var fx = sx - x0, fy = sy - y0;
        var w00 = (1 - fx) * (1 - fy);
        var w10 = fx * (1 - fy);
        var w01 = (1 - fx) * fy;
        var w11 = fx * fy;
        var i00 = (y0 * sw + x0) << 2;
        var i10 = (y0 * sw + x1) << 2;
        var i01 = (y1 * sw + x0) << 2;
        var i11 = (y1 * sw + x1) << 2;
        out[di]     = (sd[i00]     * w00 + sd[i10]     * w10 + sd[i01]     * w01 + sd[i11]     * w11 + 0.5) | 0;
        out[di + 1] = (sd[i00 + 1] * w00 + sd[i10 + 1] * w10 + sd[i01 + 1] * w01 + sd[i11 + 1] * w11 + 0.5) | 0;
        out[di + 2] = (sd[i00 + 2] * w00 + sd[i10 + 2] * w10 + sd[i01 + 2] * w01 + sd[i11 + 2] * w11 + 0.5) | 0;
        out[di + 3] = 255;
        di += 4;
      }
    }
    return { width: outW, height: outH, data: out };
  }

  // --- 2. Auto Document 4-Corner Detector ---
  function defaultCorners(w, h, inset) {
    var m = inset == null ? 0.06 : inset;
    var dx = Math.round(w * m), dy = Math.round(h * m);
    return [
      { x: dx, y: dy },
      { x: w - 1 - dx, y: dy },
      { x: w - 1 - dx, y: h - 1 - dy },
      { x: dx, y: h - 1 - dy }
    ];
  }

  function detectDocumentCorners(imgData) {
    var w = imgData.width, h = imgData.height, d = imgData.data;
    if (w < 16 || h < 16) return defaultCorners(w, h, 0.04);
    var lum = new Float32Array(w * h);
    for (var i = 0, p = 0; i < lum.length; i++, p += 4) {
      lum[i] = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
    }
    var mag = new Float32Array(w * h);
    var maxM = 0;
    for (var y = 1; y < h - 1; y++) {
      var row = y * w;
      for (var x = 1; x < w - 1; x++) {
        var gx = -lum[row - w + x - 1] + lum[row - w + x + 1]
               - 2 * lum[row + x - 1] + 2 * lum[row + x + 1]
               - lum[row + w + x - 1] + lum[row + w + x + 1];
        var gy = -lum[row - w + x - 1] - 2 * lum[row - w + x] - lum[row - w + x + 1]
               + lum[row + w + x - 1] + 2 * lum[row + w + x] + lum[row + w + x + 1];
        var m = Math.abs(gx) + Math.abs(gy);
        mag[row + x] = m;
        if (m > maxM) maxM = m;
      }
    }
    if (maxM < 30) return defaultCorners(w, h, 0.06);
    var thresh = Math.max(45, maxM * 0.22);
    var padX = Math.max(2, Math.floor(w * 0.02));
    var padY = Math.max(2, Math.floor(h * 0.02));
    var tl = null, tr = null, br = null, bl = null;
    var minSum = Infinity, maxSum = -Infinity, maxDiff = -Infinity, minDiff = Infinity;
    for (var y2 = padY; y2 < h - padY; y2++) {
      var r2 = y2 * w;
      for (var x2 = padX; x2 < w - padX; x2++) {
        if (mag[r2 + x2] < thresh) continue;
        var sum = x2 + y2;
        var diff = x2 - y2;
        if (sum < minSum) { minSum = sum; tl = { x: x2, y: y2 }; }
        if (sum > maxSum) { maxSum = sum; br = { x: x2, y: y2 }; }
        if (diff > maxDiff) { maxDiff = diff; tr = { x: x2, y: y2 }; }
        if (diff < minDiff) { minDiff = diff; bl = { x: x2, y: y2 }; }
      }
    }
    if (!tl || !tr || !br || !bl) return defaultCorners(w, h, 0.06);
    var cand = [tl, tr, br, bl];
    if (!isValidConvexQuad(cand)) return defaultCorners(w, h, 0.06);
    var area = 0.5 * Math.abs(
      (tl.x * tr.y - tr.x * tl.y) + (tr.x * br.y - br.x * tr.y) +
      (br.x * bl.y - bl.x * br.y) + (bl.x * tl.y - tl.x * bl.y)
    );
    var ratio = area / (w * h);
    if (ratio < 0.12 || ratio > 0.96) return defaultCorners(w, h, 0.06);
    return cand;
  }

  // --- 3. Scan Enhancement Filters (Color / Magic / Gray / B&W) ---
  function applyScanFilter(imgData, mode) {
    if (!mode || mode === "color") return imgData;
    var w = imgData.width, h = imgData.height, d = imgData.data;
    var out = new Uint8ClampedArray(d.length);
    var n = w * h;

    if (mode === "gray") {
      var hist = new Uint32Array(256);
      var gArr = new Uint8Array(n);
      for (var i = 0, p = 0; i < n; i++, p += 4) {
        var g = (0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2] + 0.5) | 0;
        gArr[i] = g; hist[g]++;
      }
      var lo = 0, hi = 255, c = 0, loT = n * 0.02, hiT = n * 0.98;
      for (var k = 0; k < 256; k++) { c += hist[k]; if (c >= loT) { lo = k; break; } }
      c = 0;
      for (var k2 = 255; k2 >= 0; k2--) { c += hist[k2]; if (c >= n - hiT) { hi = k2; break; } }
      var span = Math.max(1, hi - lo);
      for (var i2 = 0, p2 = 0; i2 < n; i2++, p2 += 4) {
        var v = ((gArr[i2] - lo) * 255 / span);
        v = v < 0 ? 0 : v > 255 ? 255 : (v + 0.5) | 0;
        out[p2] = out[p2 + 1] = out[p2 + 2] = v; out[p2 + 3] = 255;
      }
      return { width: w, height: h, data: out };
    }

    if (mode === "magic") {
      var rH = new Uint32Array(256), gH = new Uint32Array(256), bH = new Uint32Array(256);
      for (var m = 0; m < d.length; m += 4) { rH[d[m]]++; gH[d[m + 1]]++; bH[d[m + 2]]++; }
      function pct(H, frac) {
        var tgt = n * frac, acc = 0;
        for (var q = 0; q < 256; q++) { acc += H[q]; if (acc >= tgt) return q; }
        return 255;
      }
      var rLo = pct(rH, 0.02), rHi = Math.max(rLo + 1, pct(rH, 0.97));
      var gLo = pct(gH, 0.02), gHi = Math.max(gLo + 1, pct(gH, 0.97));
      var bLo = pct(bH, 0.02), bHi = Math.max(bLo + 1, pct(bH, 0.97));
      var rS = 255 / (rHi - rLo), gS = 255 / (gHi - gLo), bS = 255 / (bHi - bLo);
      for (var m2 = 0; m2 < d.length; m2 += 4) {
        var rv = (d[m2] - rLo) * rS;
        var gv = (d[m2 + 1] - gLo) * gS;
        var bv = (d[m2 + 2] - bLo) * bS;
        // Gentle gamma lift on highlights so paper turns crisp white
        out[m2]     = rv <= 0 ? 0 : rv >= 255 ? 255 : (Math.pow(rv / 255, 0.88) * 255 + 0.5) | 0;
        out[m2 + 1] = gv <= 0 ? 0 : gv >= 255 ? 255 : (Math.pow(gv / 255, 0.88) * 255 + 0.5) | 0;
        out[m2 + 2] = bv <= 0 ? 0 : bv >= 255 ? 255 : (Math.pow(bv / 255, 0.88) * 255 + 0.5) | 0;
        out[m2 + 3] = 255;
      }
      return { width: w, height: h, data: out };
    }

    if (mode === "bw") {
      // Fast O(W*H) integral-image Bradley adaptive local threshold
      var integral = new Float64Array((w + 1) * (h + 1));
      var gray = new Uint8Array(n);
      for (var y = 0; y < h; y++) {
        var rowSum = 0;
        var yOff = y * w;
        var iCur = (y + 1) * (w + 1);
        var iPrev = y * (w + 1);
        for (var x = 0; x < w; x++) {
          var idx = (yOff + x) << 2;
          var lv = (0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2] + 0.5) | 0;
          gray[yOff + x] = lv;
          rowSum += lv;
          integral[iCur + x + 1] = integral[iPrev + x + 1] + rowSum;
        }
      }
      var rad = Math.max(8, Math.min(24, Math.floor(Math.min(w, h) / 24)));
      var tFactor = 0.87;
      for (var y2 = 0; y2 < h; y2++) {
        var y1 = Math.max(0, y2 - rad), yB = Math.min(h - 1, y2 + rad);
        var rTop = y1 * (w + 1), rBot = (yB + 1) * (w + 1);
        var yOff2 = y2 * w;
        for (var x2 = 0; x2 < w; x2++) {
          var x1 = Math.max(0, x2 - rad), xR = Math.min(w - 1, x2 + rad);
          var cnt = (xR - x1 + 1) * (yB - y1 + 1);
          var sum = integral[rBot + xR + 1] - integral[rBot + x1] - integral[rTop + xR + 1] + integral[rTop + x1];
          var val = (gray[yOff2 + x2] * cnt < sum * tFactor) ? 0 : 255;
          var oIdx = (yOff2 + x2) << 2;
          out[oIdx] = out[oIdx + 1] = out[oIdx + 2] = val; out[oIdx + 3] = 255;
        }
      }
      return { width: w, height: h, data: out };
    }
    return imgData;
  }

  // --- 4. Interactive iPad-Style 4-Corner Scanner & Cropper UI ---
  var ui = {
    modal: null,
    pages: [],
    activeIdx: -1,
    previewMode: false,
    dragCorner: -1,
    dragEdge: -1,
    dragStart: null,
    dragOrigCorners: null,
    viewScale: 1,
    viewOffX: 0,
    viewOffY: 0,
    camStream: null,
    camActive: false
  };

  function toast(msg) {
    if (window.__studioBridge && typeof window.__studioBridge.showToast === "function") {
      window.__studioBridge.showToast(msg);
      return;
    }
    var el = document.getElementById("toast");
    if (el) {
      el.textContent = msg;
      el.classList.remove("hidden", "opacity-0");
      el.style.opacity = "1";
    }
  }

  function loadImageFromFile(file) {
    return new Promise(function(resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function() {
        try {
          var c = document.createElement("canvas");
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          // Cap working source at 2800px so iPad RAM stays tiny
          var cap = 2800;
          if (Math.max(w, h) > cap) {
            var sc = cap / Math.max(w, h);
            w = Math.round(w * sc); h = Math.round(h * sc);
          }
          c.width = w; c.height = h;
          var ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          // Auto-detect corners on a 320px downsample
          var ds = Math.min(1, 320 / Math.max(w, h));
          var dc = document.createElement("canvas");
          dc.width = Math.max(16, Math.round(w * ds));
          dc.height = Math.max(16, Math.round(h * ds));
          var dctx = dc.getContext("2d");
          dctx.drawImage(c, 0, 0, dc.width, dc.height);
          var det = detectDocumentCorners(dctx.getImageData(0, 0, dc.width, dc.height));
          var inv = 1 / ds;
          var corners = det.map(function(pt) {
            return {
              x: Math.max(0, Math.min(w - 1, Math.round(pt.x * inv))),
              y: Math.max(0, Math.min(h - 1, Math.round(pt.y * inv)))
            };
          });
          resolve({
            name: file.name || "scan_" + (ui.pages.length + 1) + ".jpg",
            file: file,
            canvas: c,
            width: w,
            height: h,
            corners: corners,
            filter: "magic",
            previewCanvas: null
          });
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = function() {
        URL.revokeObjectURL(url);
        reject(new Error("Could not decode image: " + (file.name || "file")));
      };
      img.src = url;
    });
  }

  function rotatePage90(page) {
    var nw = page.height, nh = page.width;
    var nc = document.createElement("canvas");
    nc.width = nw; nc.height = nh;
    var ctx = nc.getContext("2d");
    ctx.translate(nw, 0);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(page.canvas, 0, 0);
    // Rotate corners clockwise: (x, y) -> (h - 1 - y, x)
    var oldH = page.height;
    page.corners = orderCorners(page.corners.map(function(pt) {
      return { x: oldH - 1 - pt.y, y: pt.x };
    }));
    page.canvas = nc;
    page.width = nw;
    page.height = nh;
    page.previewCanvas = null;
  }

  function renderDewarpedCanvas(page) {
    var ctx = page.canvas.getContext("2d");
    var srcData = ctx.getImageData(0, 0, page.width, page.height);
    var ord = orderCorners(page.corners);
    var sz = computeOutputSize(ord, MAX_WARP_DIM);
    var warped = warpPerspective(srcData, ord, sz.width, sz.height);
    var filtered = applyScanFilter(warped, page.filter);
    var outC = document.createElement("canvas");
    outC.width = filtered.width;
    outC.height = filtered.height;
    var oCtx = outC.getContext("2d");
    var id = oCtx.createImageData(filtered.width, filtered.height);
    id.data.set(filtered.data);
    oCtx.putImageData(id, 0, 0);
    return outC;
  }

  function stopCamera() {
    if (ui.camStream) {
      try { ui.camStream.getTracks().forEach(function(t) { t.stop(); }); } catch (_) {}
      ui.camStream = null;
    }
    ui.camActive = false;
    var camWrap = document.getElementById("sdsScanCamWrap");
    if (camWrap) camWrap.classList.add("hidden");
  }

  function drawEditorCanvas() {
    var cv = document.getElementById("sdsScanCanvas");
    var wrap = document.getElementById("sdsScanStage");
    if (!cv || !wrap) return;
    var emptyEl = document.getElementById("sdsScanEmpty");
    var page = ui.pages[ui.activeIdx];
    if (!page) {
      cv.classList.add("hidden");
      if (emptyEl) emptyEl.classList.remove("hidden");
      return;
    }
    cv.classList.remove("hidden");
    if (emptyEl) emptyEl.classList.add("hidden");

    var rect = wrap.getBoundingClientRect();
    var cssW = Math.max(260, Math.floor(rect.width - 16));
    var cssH = Math.max(240, Math.floor(rect.height - 16));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(cssW * dpr) || cv.height !== Math.round(cssH * dpr)) {
      cv.width = Math.round(cssW * dpr);
      cv.height = Math.round(cssH * dpr);
      cv.style.width = cssW + "px";
      cv.style.height = cssH + "px";
    }
    var ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    if (ui.previewMode) {
      if (!page.previewCanvas) page.previewCanvas = renderDewarpedCanvas(page);
      var pc = page.previewCanvas;
      var scP = Math.min((cssW - 24) / pc.width, (cssH - 24) / pc.height);
      var dwP = pc.width * scP, dhP = pc.height * scP;
      var oxP = (cssW - dwP) / 2, oyP = (cssH - dhP) / 2;
      ctx.drawImage(pc, oxP, oyP, dwP, dhP);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(oxP, oyP, dwP, dhP);
      return;
    }

    var pad = 26;
    var sc = Math.min((cssW - pad * 2) / page.width, (cssH - pad * 2) / page.height);
    var dw = page.width * sc, dh = page.height * sc;
    var ox = (cssW - dw) / 2, oy = (cssH - dh) / 2;
    ui.viewScale = sc; ui.viewOffX = ox; ui.viewOffY = oy;

    ctx.drawImage(page.canvas, ox, oy, dw, dh);

    var pts = page.corners.map(function(pt) {
      return { x: ox + pt.x * sc, y: oy + pt.y * sc };
    });

    // Shaded outside mask using even-odd fill rule
    ctx.save();
    ctx.fillStyle = "rgba(2, 6, 23, 0.58)";
    ctx.beginPath();
    ctx.rect(ox, oy, dw, dh);
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.closePath();
    ctx.fill("evenodd");
    ctx.restore();

    // Perspective 3x3 grid inside quad
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.38)";
    ctx.lineWidth = 1;
    for (var g = 1; g <= 2; g++) {
      var t = g / 3;
      var topX = pts[0].x + (pts[1].x - pts[0].x) * t;
      var topY = pts[0].y + (pts[1].y - pts[0].y) * t;
      var botX = pts[3].x + (pts[2].x - pts[3].x) * t;
      var botY = pts[3].y + (pts[2].y - pts[3].y) * t;
      ctx.beginPath(); ctx.moveTo(topX, topY); ctx.lineTo(botX, botY); ctx.stroke();

      var lX = pts[0].x + (pts[3].x - pts[0].x) * t;
      var lY = pts[0].y + (pts[3].y - pts[0].y) * t;
      var rX = pts[1].x + (pts[2].x - pts[1].x) * t;
      var rY = pts[1].y + (pts[2].y - pts[1].y) * t;
      ctx.beginPath(); ctx.moveTo(lX, lY); ctx.lineTo(rX, rY); ctx.stroke();
    }
    ctx.restore();

    // Outer quad border
    ctx.save();
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Edge midpoint pills
    for (var e = 0; e < 4; e++) {
      var ea = pts[e], eb = pts[(e + 1) % 4];
      var mx = (ea.x + eb.x) / 2, my = (ea.y + eb.y) / 2;
      ctx.save();
      ctx.fillStyle = ui.dragEdge === e ? "#38bdf8" : "rgba(15, 23, 42, 0.85)";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 6, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 4 Corner handles (large iPad-style circles)
    var labels = ["TL", "TR", "BR", "BL"];
    for (var i = 0; i < 4; i++) {
      var p = pts[i];
      var active = ui.dragCorner === i;
      ctx.save();
      ctx.fillStyle = active ? "#38bdf8" : "rgba(15, 23, 42, 0.78)";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = active ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, active ? 15 : 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Center crosshair dot
      ctx.fillStyle = active ? "#0f172a" : "#38bdf8";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
      // Tiny corner tag
      ctx.font = "bold 9px system-ui, sans-serif";
      ctx.fillStyle = "#e2e8f0";
      ctx.textAlign = "center";
      ctx.fillText(labels[i], p.x, p.y - 16);
      ctx.restore();
    }

    // iPad-style 2.5x Magnifying Loupe while dragging a corner
    if (ui.dragCorner >= 0 && ui.dragCorner < 4) {
      var cp = page.corners[ui.dragCorner];
      var lr = 56;
      var screenX = pts[ui.dragCorner].x;
      var lx = screenX < cssW / 2 ? cssW - lr - 14 : lr + 14;
      var ly = lr + 14;
      var zoom = 2.5;
      var srcSpan = (lr * 2) / (sc * zoom);
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = "#020617";
      ctx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
      ctx.drawImage(
        page.canvas,
        cp.x - srcSpan / 2, cp.y - srcSpan / 2, srcSpan, srcSpan,
        lx - lr, ly - lr, lr * 2, lr * 2
      );
      // Crosshair inside loupe
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx - 14, ly); ctx.lineTo(lx + 14, ly);
      ctx.moveTo(lx, ly - 14); ctx.lineTo(lx, ly + 14);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function renderFilmstrip() {
    var strip = document.getElementById("sdsScanFilmstrip");
    var countEl = document.getElementById("sdsScanCount");
    var filterBar = document.getElementById("sdsScanFilterBar");
    var prevBtn = document.getElementById("sdsScanPreviewBtn");
    if (countEl) countEl.textContent = ui.pages.length + (ui.pages.length === 1 ? " page" : " pages");
    if (prevBtn) {
      prevBtn.textContent = ui.previewMode ? "Edit Corners" : "Preview Dewarped";
      prevBtn.className = ui.previewMode
        ? "px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-500 text-slate-950"
        : "px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700";
    }
    var cur = ui.pages[ui.activeIdx];
    if (filterBar && cur) {
      filterBar.querySelectorAll("[data-scan-filter]").forEach(function(b) {
        var on = b.getAttribute("data-scan-filter") === cur.filter;
        b.className = on
          ? "px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-500 text-white"
          : "px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300";
      });
    }
    if (!strip) return;
    strip.textContent = "";
    ui.pages.forEach(function(pg, idx) {
      var item = document.createElement("button");
      item.type = "button";
      item.className = "relative shrink-0 rounded-lg overflow-hidden border-2 p-0.5 bg-slate-900 " +
        (idx === ui.activeIdx ? "border-sky-400" : "border-slate-700 opacity-75 hover:opacity-100");
      var tc = document.createElement("canvas");
      tc.width = 44; tc.height = 56;
      tc.className = "block w-11 h-14 object-cover rounded";
      tc.getContext("2d").drawImage(pg.canvas, 0, 0, 44, 56);
      item.appendChild(tc);
      var badge = document.createElement("span");
      badge.className = "absolute bottom-1 right-1 px-1 rounded bg-slate-950/85 text-[10px] font-bold text-white";
      badge.textContent = String(idx + 1);
      item.appendChild(badge);
      item.addEventListener("click", function() {
        ui.activeIdx = idx;
        ui.previewMode = false;
        renderFilmstrip();
        drawEditorCanvas();
      });
      strip.appendChild(item);
    });
  }

  function ensureModal() {
    if (ui.modal && document.body.contains(ui.modal)) return ui.modal;
    var m = document.createElement("div");
    m.id = "sdsDocScannerModal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-label", "Document Scanner and 4-Corner Perspective Crop");
    m.className = "fixed inset-0 z-[100500] hidden bg-slate-950/95 text-slate-100 flex flex-col";

    // Build DOM cleanly without innerHTML with untrusted data
    var header = document.createElement("div");
    header.className = "flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 bg-slate-900 border-b border-slate-800 shrink-0";
    header.innerHTML =
      '<div class="flex items-center gap-2 min-w-0">' +
        '<span class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-sky-500/20 text-sky-300 font-bold text-sm">⬚</span>' +
        '<div class="min-w-0"><div class="text-sm font-bold text-white truncate">4-Corner Scan &amp; Perspective Crop</div>' +
        '<div class="text-[11px] text-slate-400 truncate">Drag each corner separately to straighten angled pages</div></div>' +
      '</div>' +
      '<div class="flex items-center gap-1.5">' +
        '<span id="sdsScanCount" class="text-xs font-semibold text-slate-300 px-2">0 pages</span>' +
        '<button id="sdsScanCamBtn" type="button" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700">Camera</button>' +
        '<button id="sdsScanAddBtn" type="button" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700">+ Image</button>' +
        '<button id="sdsScanCloseBtn" type="button" aria-label="Close Scanner" class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-rose-600 text-white">✕</button>' +
      '</div>';

    var toolbar = document.createElement("div");
    toolbar.className = "flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-900/70 border-b border-slate-800 shrink-0";
    toolbar.innerHTML =
      '<div class="flex flex-wrap items-center gap-1.5">' +
        '<button id="sdsScanAutoBtn" type="button" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700">Auto Corners</button>' +
        '<button id="sdsScanFullBtn" type="button" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700">Full Image</button>' +
        '<button id="sdsScanRotBtn" type="button" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700">Rotate 90°</button>' +
        '<button id="sdsScanDelBtn" type="button" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-rose-700 text-rose-300 border border-slate-700">Delete</button>' +
        '<button id="sdsScanPreviewBtn" type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700">Preview Dewarped</button>' +
      '</div>' +
      '<div id="sdsScanFilterBar" class="flex items-center gap-1">' +
        '<button type="button" data-scan-filter="color" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300">Color</button>' +
        '<button type="button" data-scan-filter="magic" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-500 text-white">Magic Scan</button>' +
        '<button type="button" data-scan-filter="gray" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300">Gray</button>' +
        '<button type="button" data-scan-filter="bw" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300">B&amp;W</button>' +
      '</div>';

    var stage = document.createElement("div");
    stage.id = "sdsScanStage";
    stage.className = "relative flex-1 min-h-0 flex items-center justify-center overflow-hidden bg-slate-950 p-2 select-none";
    stage.innerHTML =
      '<div id="sdsScanEmpty" class="text-center max-w-sm p-6 rounded-2xl bg-slate-900 border border-slate-800">' +
        '<div class="text-base font-bold text-white mb-1">Scan or Upload Document Photo</div>' +
        '<p class="text-xs text-slate-400 mb-4">Take a photo with your camera or pick angled images, then drag each of the 4 corners independently to flatten them into a clean PDF.</p>' +
        '<div class="flex items-center justify-center gap-2">' +
          '<button id="sdsScanEmptyCamBtn" type="button" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950">Use Camera</button>' +
          '<button id="sdsScanEmptyPickBtn" type="button" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white">Upload Image(s)</button>' +
        '</div>' +
      '</div>' +
      '<canvas id="sdsScanCanvas" class="hidden rounded-lg shadow-2xl" style="touch-action:none;cursor:crosshair;"></canvas>' +
      '<div id="sdsScanCamWrap" class="hidden absolute inset-0 bg-slate-950 flex flex-col items-center justify-center gap-3 p-3 z-10">' +
        '<video id="sdsScanVideo" autoplay playsinline muted class="max-h-[72vh] max-w-full rounded-xl border border-slate-700 bg-black"></video>' +
        '<div class="flex items-center gap-3">' +
          '<button id="sdsScanSnapBtn" type="button" class="px-5 py-2.5 rounded-full text-sm font-bold bg-sky-400 hover:bg-sky-300 text-slate-950 shadow-lg">Capture Page</button>' +
          '<button id="sdsScanCamCancelBtn" type="button" class="px-4 py-2.5 rounded-full text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200">Cancel</button>' +
        '</div>' +
      '</div>';

    var footer = document.createElement("div");
    footer.className = "flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 bg-slate-900 border-t border-slate-800 shrink-0";
    footer.innerHTML =
      '<div id="sdsScanFilmstrip" class="flex items-center gap-2 overflow-x-auto max-w-full py-0.5"></div>' +
      '<div class="flex flex-wrap items-center gap-1.5 ml-auto">' +
        '<button id="sdsScanSkipBtn" type="button" class="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700">Skip Crop (Raw)</button>' +
        '<button id="sdsScanDlImgBtn" type="button" class="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700">Save PNG</button>' +
        '<button id="sdsScanSavePdfBtn" type="button" class="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow">Save as PDF &amp; Open</button>' +
      '</div>';

    var fileInp = document.createElement("input");
    fileInp.type = "file";
    fileInp.id = "sdsScanFileInput";
    fileInp.accept = "image/*";
    fileInp.multiple = true;
    fileInp.className = "hidden";

    var camInp = document.createElement("input");
    camInp.type = "file";
    camInp.id = "sdsScanCamInput";
    camInp.accept = "image/*";
    camInp.setAttribute("capture", "environment");
    camInp.className = "hidden";

    m.appendChild(header);
    m.appendChild(toolbar);
    m.appendChild(stage);
    m.appendChild(footer);
    m.appendChild(fileInp);
    m.appendChild(camInp);
    document.body.appendChild(m);
    ui.modal = m;

    // Wire inputs
    function handleAddedFiles(fileList) {
      var arr = Array.from(fileList || []).filter(function(f) { return f && (f.type.indexOf("image/") === 0 || /\.(jpe?g|png|webp|bmp|gif|avif)$/i.test(f.name || "")); });
      if (!arr.length) return;
      Promise.all(arr.map(loadImageFromFile)).then(function(loaded) {
        loaded.forEach(function(pg) { ui.pages.push(pg); });
        if (ui.activeIdx < 0) ui.activeIdx = 0;
        else ui.activeIdx = ui.pages.length - 1;
        ui.previewMode = false;
        renderFilmstrip();
        drawEditorCanvas();
      }).catch(function(err) { toast("Image load failed: " + (err && err.message || err)); });
    }
    fileInp.addEventListener("change", function() { handleAddedFiles(fileInp.files); fileInp.value = ""; });
    camInp.addEventListener("change", function() { handleAddedFiles(camInp.files); camInp.value = ""; });

    function openCamera() {
      if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function") {
        navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
          .then(function(stream) {
            ui.camStream = stream;
            ui.camActive = true;
            var vid = document.getElementById("sdsScanVideo");
            var wrap = document.getElementById("sdsScanCamWrap");
            if (vid) vid.srcObject = stream;
            if (wrap) wrap.classList.remove("hidden");
          })
          .catch(function() { camInp.click(); });
      } else {
        camInp.click();
      }
    }

    m.querySelector("#sdsScanCloseBtn").addEventListener("click", closeModal);
    m.querySelector("#sdsScanAddBtn").addEventListener("click", function() { fileInp.click(); });
    m.querySelector("#sdsScanEmptyPickBtn").addEventListener("click", function() { fileInp.click(); });
    m.querySelector("#sdsScanCamBtn").addEventListener("click", openCamera);
    m.querySelector("#sdsScanEmptyCamBtn").addEventListener("click", openCamera);
    m.querySelector("#sdsScanCamCancelBtn").addEventListener("click", stopCamera);

    m.querySelector("#sdsScanSnapBtn").addEventListener("click", function() {
      var vid = document.getElementById("sdsScanVideo");
      if (!vid || !vid.videoWidth) return;
      var c = document.createElement("canvas");
      c.width = vid.videoWidth; c.height = vid.videoHeight;
      c.getContext("2d").drawImage(vid, 0, 0);
      c.toBlob(function(blob) {
        stopCamera();
        if (!blob) return;
        var f = new File([blob], "scan_" + (ui.pages.length + 1) + ".jpg", { type: "image/jpeg" });
        handleAddedFiles([f]);
      }, "image/jpeg", 0.92);
    });

    m.querySelector("#sdsScanAutoBtn").addEventListener("click", function() {
      var pg = ui.pages[ui.activeIdx];
      if (!pg) return;
      var ds = Math.min(1, 320 / Math.max(pg.width, pg.height));
      var dc = document.createElement("canvas");
      dc.width = Math.max(16, Math.round(pg.width * ds));
      dc.height = Math.max(16, Math.round(pg.height * ds));
      dc.getContext("2d").drawImage(pg.canvas, 0, 0, dc.width, dc.height);
      var det = detectDocumentCorners(dc.getContext("2d").getImageData(0, 0, dc.width, dc.height));
      var inv = 1 / ds;
      pg.corners = det.map(function(pt) {
        return { x: Math.max(0, Math.min(pg.width - 1, Math.round(pt.x * inv))), y: Math.max(0, Math.min(pg.height - 1, Math.round(pt.y * inv))) };
      });
      pg.previewCanvas = null;
      ui.previewMode = false;
      renderFilmstrip(); drawEditorCanvas();
    });

    m.querySelector("#sdsScanFullBtn").addEventListener("click", function() {
      var pg = ui.pages[ui.activeIdx];
      if (!pg) return;
      pg.corners = defaultCorners(pg.width, pg.height, 0);
      pg.previewCanvas = null;
      ui.previewMode = false;
      renderFilmstrip(); drawEditorCanvas();
    });

    m.querySelector("#sdsScanRotBtn").addEventListener("click", function() {
      var pg = ui.pages[ui.activeIdx];
      if (!pg) return;
      rotatePage90(pg);
      renderFilmstrip(); drawEditorCanvas();
    });

    m.querySelector("#sdsScanDelBtn").addEventListener("click", function() {
      if (ui.activeIdx < 0 || !ui.pages.length) return;
      ui.pages.splice(ui.activeIdx, 1);
      ui.activeIdx = ui.pages.length ? Math.min(ui.activeIdx, ui.pages.length - 1) : -1;
      ui.previewMode = false;
      renderFilmstrip(); drawEditorCanvas();
    });

    m.querySelector("#sdsScanPreviewBtn").addEventListener("click", function() {
      var pg = ui.pages[ui.activeIdx];
      if (!pg) return;
      ui.previewMode = !ui.previewMode;
      if (ui.previewMode) pg.previewCanvas = renderDewarpedCanvas(pg);
      renderFilmstrip(); drawEditorCanvas();
    });

    m.querySelector("#sdsScanFilterBar").addEventListener("click", function(ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-scan-filter]") : null;
      var pg = ui.pages[ui.activeIdx];
      if (!b || !pg) return;
      pg.filter = b.getAttribute("data-scan-filter") || "color";
      pg.previewCanvas = null;
      if (ui.previewMode) pg.previewCanvas = renderDewarpedCanvas(pg);
      renderFilmstrip(); drawEditorCanvas();
    });

    // Pointer Events for independent 4-corner & edge dragging (iPad Touch + Apple Pencil + Mouse)
    var cv = m.querySelector("#sdsScanCanvas");
    function getCanvasPos(ev) {
      var r = cv.getBoundingClientRect();
      return { x: ev.clientX - r.left, y: ev.clientY - r.top };
    }
    cv.addEventListener("pointerdown", function(ev) {
      var pg = ui.pages[ui.activeIdx];
      if (!pg || ui.previewMode) return;
      var pos = getCanvasPos(ev);
      var hitR = ev.pointerType === "touch" ? 44 : 26;
      var bestIdx = -1, bestD = hitR;
      for (var i = 0; i < 4; i++) {
        var sx = ui.viewOffX + pg.corners[i].x * ui.viewScale;
        var sy = ui.viewOffY + pg.corners[i].y * ui.viewScale;
        var d = Math.hypot(pos.x - sx, pos.y - sy);
        if (d < bestD) { bestD = d; bestIdx = i; }
      }
      if (bestIdx >= 0) {
        ui.dragCorner = bestIdx;
        ui.dragEdge = -1;
        cv.setPointerCapture && cv.setPointerCapture(ev.pointerId);
        drawEditorCanvas();
        return;
      }
      // Check edge midpoints
      var bestE = -1, bestED = 24;
      for (var e = 0; e < 4; e++) {
        var a = pg.corners[e], b = pg.corners[(e + 1) % 4];
        var mx = ui.viewOffX + ((a.x + b.x) / 2) * ui.viewScale;
        var my = ui.viewOffY + ((a.y + b.y) / 2) * ui.viewScale;
        var ed = Math.hypot(pos.x - mx, pos.y - my);
        if (ed < bestED) { bestED = ed; bestE = e; }
      }
      if (bestE >= 0) {
        ui.dragEdge = bestE;
        ui.dragCorner = -1;
        ui.dragStart = pos;
        ui.dragOrigCorners = pg.corners.map(function(p) { return { x: p.x, y: p.y }; });
        cv.setPointerCapture && cv.setPointerCapture(ev.pointerId);
        drawEditorCanvas();
      }
    });

    cv.addEventListener("pointermove", function(ev) {
      var pg = ui.pages[ui.activeIdx];
      if (!pg || (ui.dragCorner < 0 && ui.dragEdge < 0)) return;
      var pos = getCanvasPos(ev);
      if (ui.dragCorner >= 0) {
        var ix = Math.max(0, Math.min(pg.width - 1, Math.round((pos.x - ui.viewOffX) / ui.viewScale)));
        var iy = Math.max(0, Math.min(pg.height - 1, Math.round((pos.y - ui.viewOffY) / ui.viewScale)));
        var cand = pg.corners.map(function(p, idx) { return idx === ui.dragCorner ? { x: ix, y: iy } : p; });
        if (isValidConvexQuad(cand)) {
          pg.corners[ui.dragCorner] = { x: ix, y: iy };
          pg.previewCanvas = null;
          drawEditorCanvas();
        }
      } else if (ui.dragEdge >= 0 && ui.dragStart && ui.dragOrigCorners) {
        var dx = Math.round((pos.x - ui.dragStart.x) / ui.viewScale);
        var dy = Math.round((pos.y - ui.dragStart.y) / ui.viewScale);
        var i1 = ui.dragEdge, i2 = (ui.dragEdge + 1) % 4;
        var cand2 = ui.dragOrigCorners.map(function(p, idx) {
          if (idx === i1 || idx === i2) {
            return {
              x: Math.max(0, Math.min(pg.width - 1, p.x + dx)),
              y: Math.max(0, Math.min(pg.height - 1, p.y + dy))
            };
          }
          return { x: p.x, y: p.y };
        });
        if (isValidConvexQuad(cand2)) {
          pg.corners = cand2;
          pg.previewCanvas = null;
          drawEditorCanvas();
        }
      }
    });

    function endDrag(ev) {
      if (ui.dragCorner >= 0 || ui.dragEdge >= 0) {
        ui.dragCorner = -1;
        ui.dragEdge = -1;
        ui.dragStart = null;
        ui.dragOrigCorners = null;
        try { cv.releasePointerCapture && cv.releasePointerCapture(ev.pointerId); } catch (_) {}
        drawEditorCanvas();
      }
    }
    cv.addEventListener("pointerup", endDrag);
    cv.addEventListener("pointercancel", endDrag);

    // Download cropped PNG
    m.querySelector("#sdsScanDlImgBtn").addEventListener("click", function() {
      var pg = ui.pages[ui.activeIdx];
      if (!pg) return;
      var outC = renderDewarpedCanvas(pg);
      outC.toBlob(function(blob) {
        if (!blob) return;
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = (pg.name || "scan").replace(/\.[^.]+$/, "") + "_cropped.png";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function() { URL.revokeObjectURL(url); }, 10000);
        toast("Saved cropped PNG");
      }, "image/png");
    });

    // Skip Crop -> pass raw images straight to Studio
    m.querySelector("#sdsScanSkipBtn").addEventListener("click", function() {
      var rawFiles = ui.pages.map(function(p) { return p.file; }).filter(Boolean);
      closeModal();
      if (rawFiles.length && window.__studioBridge && typeof window.__studioBridge.addUploadedPdfFiles === "function") {
        window.__sdsBypassScanIntercept = true;
        Promise.resolve(window.__studioBridge.addUploadedPdfFiles(rawFiles, true)).finally(function() {
          window.__sdsBypassScanIntercept = false;
        });
      }
    });

    // Save as PDF & Open in SDS PDF Studio
    m.querySelector("#sdsScanSavePdfBtn").addEventListener("click", function() {
      if (!ui.pages.length) { toast("Add or capture at least one image first."); return; }
      var btn = m.querySelector("#sdsScanSavePdfBtn");
      btn.disabled = true;
      btn.textContent = "Building PDF...";
      buildPdfFromPages(ui.pages).then(function(res) {
        var pdfFile = new File([res.bytes], res.fileName, { type: "application/pdf" });
        closeModal();
        if (window.__studioBridge && typeof window.__studioBridge.addUploadedPdfFiles === "function") {
          window.__studioBridge.addUploadedPdfFiles([pdfFile], true);
          toast("Opened scanned PDF (" + ui.pages.length + " page" + (ui.pages.length === 1 ? "" : "s") + ")");
        } else {
          var u = URL.createObjectURL(pdfFile);
          var a = document.createElement("a"); a.href = u; a.download = res.fileName;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function() { URL.revokeObjectURL(u); }, 10000);
        }
      }).catch(function(err) {
        toast("PDF scan export failed: " + (err && err.message || err));
      }).finally(function() {
        btn.disabled = false;
        btn.textContent = "Save as PDF & Open";
      });
    });

    window.addEventListener("resize", function() {
      if (ui.modal && !ui.modal.classList.contains("hidden")) drawEditorCanvas();
    });

    return m;
  }

  // Pure-JS offline JPEG-to-PDF writer fallback (works even if PDFLib CDN is offline)
  function buildRawJpegPdf(imgObjs) {
    var chunks = [], offsets = [0], pos = 0;
    function pushStr(str) {
      var b = new Uint8Array(str.length);
      for (var i = 0; i < str.length; i++) b[i] = str.charCodeAt(i) & 255;
      chunks.push(b); pos += b.length;
    }
    function pushBytes(u8) { chunks.push(u8); pos += u8.byteLength; }
    pushStr("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    var n = imgObjs.length;
    var kids = [];
    for (var k = 0; k < n; k++) kids.push((3 + k * 3) + " 0 R");
    offsets.push(pos); pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    offsets.push(pos); pushStr("2 0 obj\n<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + n + " >>\nendobj\n");
    for (var i = 0; i < n; i++) {
      var im = imgObjs[i];
      var ptW = 595.28;
      var ptH = Math.max(120, Math.min(1684, +(ptW * (im.h / Math.max(1, im.w))).toFixed(2)));
      var pId = 3 + i * 3, cId = pId + 1, xId = pId + 2;
      offsets.push(pos);
      pushStr(pId + " 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + ptW + " " + ptH + "] /Resources << /XObject << /Im0 " + xId + " 0 R >> >> /Contents " + cId + " 0 R >>\nendobj\n");
      var cs = "q " + ptW + " 0 0 " + ptH + " 0 0 cm /Im0 Do Q\n";
      offsets.push(pos);
      pushStr(cId + " 0 obj\n<< /Length " + cs.length + " >>\nstream\n" + cs + "endstream\nendobj\n");
      offsets.push(pos);
      pushStr(xId + " 0 obj\n<< /Type /XObject /Subtype /Image /Width " + im.w + " /Height " + im.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + im.bytes.byteLength + " >>\nstream\n");
      pushBytes(im.bytes);
      pushStr("\nendstream\nendobj\n");
    }
    var xrefPos = pos;
    pushStr("xref\n0 " + offsets.length + "\n0000000000 65535 f \n");
    for (var j = 1; j < offsets.length; j++) {
      pushStr(String(offsets[j]).padStart(10, "0") + " 00000 n \n");
    }
    pushStr("trailer\n<< /Size " + offsets.length + " /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n");
    var out = new Uint8Array(pos), off = 0;
    for (var c = 0; c < chunks.length; c++) { out.set(chunks[c], off); off += chunks[c].byteLength; }
    return out;
  }

  function buildPdfFromPages(pages) {
    var imgPromises = pages.map(function(pg) {
      var outC = renderDewarpedCanvas(pg);
      return new Promise(function(resolve, reject) {
        outC.toBlob(function(blob) {
          if (!blob) return reject(new Error("Canvas JPEG encoding failed"));
          blob.arrayBuffer().then(function(ab) {
            resolve({ bytes: new Uint8Array(ab), w: outC.width, h: outC.height });
          }, reject);
        }, "image/jpeg", 0.90);
      });
    });
    return Promise.all(imgPromises).then(function(imgObjs) {
      var base = (pages[0] && pages[0].name ? pages[0].name.replace(/\.[^.]+$/, "") : "Scanned_Document");
      var fileName = base + "_scanned.pdf";
      var loadPl = Promise.resolve();
      if (!window.PDFLib && window.SDSCdn && typeof window.SDSCdn.load === "function") {
        loadPl = window.SDSCdn.load("cantooPdfLib").catch(function() { return null; });
      }
      return loadPl.then(function() {
        var PL = window.PDFLib;
        if (!PL || !PL.PDFDocument) {
          return { bytes: buildRawJpegPdf(imgObjs), fileName: fileName };
        }
        return PL.PDFDocument.create().then(function(doc) {
          var chain = Promise.resolve();
          imgObjs.forEach(function(imgObj) {
            chain = chain.then(function() {
              return doc.embedJpg(imgObj.bytes).then(function(embedded) {
                var ptW = 595.28;
                var ptH = Math.max(120, Math.min(1684, ptW * (imgObj.h / Math.max(1, imgObj.w))));
                var p = doc.addPage([ptW, ptH]);
                p.drawImage(embedded, { x: 0, y: 0, width: ptW, height: ptH });
              });
            });
          });
          return chain.then(function() {
            return doc.save().then(function(bytes) {
              return { bytes: bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), fileName: fileName };
            });
          });
        });
      });
    });
  }

  function openModal(files) {
    var m = ensureModal();
    m.classList.remove("hidden");
    if (files && files.length) {
      ui.pages = [];
      ui.activeIdx = -1;
      ui.previewMode = false;
      var arr = Array.from(files).filter(function(f) { return f && (f.type.indexOf("image/") === 0 || /\.(jpe?g|png|webp|bmp|gif|avif)$/i.test(f.name || "")); });
      Promise.all(arr.map(loadImageFromFile)).then(function(loaded) {
        ui.pages = loaded;
        ui.activeIdx = loaded.length ? 0 : -1;
        renderFilmstrip();
        drawEditorCanvas();
      }).catch(function(err) {
        toast("Could not load image: " + (err && err.message || err));
        renderFilmstrip(); drawEditorCanvas();
      });
    } else {
      renderFilmstrip();
      drawEditorCanvas();
    }
  }

  function closeModal() {
    stopCamera();
    if (ui.modal) ui.modal.classList.add("hidden");
    ui.dragCorner = -1;
    ui.dragEdge = -1;
  }

  // --- 5. Self-Test Suite ---
  function runSelfTest() {
    var passed = 0, failed = [];
    function chk(name, ok) { if (ok) passed++; else failed.push(name); }

    // 1. Homography exact corner mapping on tilted trapezoid
    var src = [{ x: 30, y: 20 }, { x: 170, y: 40 }, { x: 190, y: 180 }, { x: 10, y: 165 }];
    var dst = [{ x: 0, y: 0 }, { x: 199, y: 0 }, { x: 199, y: 199 }, { x: 0, y: 199 }];
    var H = solveHomography(src, dst);
    var maxErr = 0;
    for (var i = 0; i < 4; i++) {
      var p = applyHomography(H, src[i].x, src[i].y);
      maxErr = Math.max(maxErr, Math.hypot(p.x - dst[i].x, p.y - dst[i].y));
    }
    chk("homography-exact-corners", !!H && maxErr < 1e-6);

    // 2. Convex quad validator rejects bow-tie
    chk("convex-quad-valid", isValidConvexQuad(src) === true);
    chk("convex-quad-rejects-bowtie", isValidConvexQuad([src[0], src[2], src[1], src[3]]) === false);

    // 3. Perspective warp straightens a skewed white card on black background
    var sw = 64, sh = 64, sd = new Uint8ClampedArray(sw * sh * 4);
    for (var y = 0; y < sh; y++) {
      for (var x = 0; x < sw; x++) {
        var idx = (y * sw + x) * 4;
        var inside = x >= 12 && x <= 52 && y >= 10 && y <= 54;
        sd[idx] = sd[idx + 1] = sd[idx + 2] = inside ? 245 : 15;
        sd[idx + 3] = 255;
      }
    }
    var cardData = { width: sw, height: sh, data: sd };
    var warped = warpPerspective(cardData, [{ x: 14, y: 12 }, { x: 50, y: 12 }, { x: 50, y: 52 }, { x: 14, y: 52 }], 32, 32);
    var midIdx = (16 * 32 + 16) * 4;
    chk("warp-perspective-output", warped.width === 32 && warped.height === 32 && warped.data[midIdx] > 230);

    // 4. Auto-detect corners finds synthetic white document card
    var det = detectDocumentCorners(cardData);
    chk("auto-detect-corners", det.length === 4 && Math.abs(det[0].x - 12) <= 3 && Math.abs(det[2].x - 52) <= 3);

    // 5. Scan filters produce valid RGBA buffers
    var fMagic = applyScanFilter(warped, "magic");
    var fGray = applyScanFilter(warped, "gray");
    var fBw = applyScanFilter(warped, "bw");
    chk("scan-filters-valid", fMagic.data.length === warped.data.length && fGray.data.length === warped.data.length && fBw.data.length === warped.data.length);

    return { ok: failed.length === 0, moduleId: MODULE_ID, version: VERSION, passed: passed, total: passed + failed.length, failed: failed };
  }

  return Object.freeze({
    moduleId: MODULE_ID,
    version: VERSION,
    open: function() { openModal(null); },
    openWithFiles: function(files) { openModal(files); },
    close: closeModal,
    orderCorners: orderCorners,
    isValidConvexQuad: isValidConvexQuad,
    solveHomography: solveHomography,
    applyHomography: applyHomography,
    computeOutputSize: computeOutputSize,
    warpPerspective: warpPerspective,
    detectDocumentCorners: detectDocumentCorners,
    applyScanFilter: applyScanFilter,
    buildPdfFromPages: buildPdfFromPages,
    runSelfTest: runSelfTest
  });
});
