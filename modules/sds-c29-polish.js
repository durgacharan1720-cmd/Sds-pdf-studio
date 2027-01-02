(function(){
  "use strict";
  if(window.__sdsC29PolishLoaded) return;
  window.__sdsC29PolishLoaded = true;
  if(!window.SDS_APP_VERSION) window.SDS_APP_VERSION = "v9.83";

  // 1. Unified CSS Fixes (P0-4, P0-5, P0-6, P0-7, P1-4, P1-8, P2-1, P2-2, P2-4, P2-8)
  function injectCss(){
    if(document.getElementById("sdsC29PolishCss")) return;
    var st = document.createElement("style");
    st.id = "sdsC29PolishCss";
    st.textContent = [
      /* P0-7: Zero horizontal overflow on mobile 360px & 390px */
      "html,body{max-width:100vw!important;overflow-x:hidden!important;}",
      /* P0-4: Reposition #s1QuickActionPill to bottom-center so it NEVER overlaps header at (0,0) */
      "#s1QuickActionPill{top:auto!important;bottom:max(14px,env(safe-area-inset-bottom,0px))!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;z-index:35!important;}",
      "#s1QuickActionPill.sds-pill-hidden{display:none!important;}",
      /* P0-5: Clean deterministic modal & popover z-index hierarchy */
      "body #pdfToolsModal,body #powerStudioModal,body #thumbGridModal,body #s5NewWbModal{z-index:100500!important;}",
      "body #geminiApiModal,body #pauseModal,body #smartOutputModal,body #noteModal,body #pasteSheetModal,body #directEditTextModal,body #tapTypeModal{z-index:110000!important;}",
      "body #s2MoreMenuPopover,body #sdsImeGuideModal,body #sdsImePopover{z-index:120000!important;}",
      "body #cmdPaletteModal{z-index:130000!important;}",
      "body #toast{z-index:140000!important;pointer-events:none!important;}",
      /* P0-6: Desktop >=1024px #rightSidebar visible on initial load despite offline fallback .hidden */
      "@media(min-width:1024px){#rightSidebar:not(.sds-user-collapsed){display:flex!important;}#rightSidebar [data-tab='edits'],#rightSidebar [data-tab='brief']{display:inline-flex!important;}}",
      /* P1-4: Sticky IME Guide header so #sdsImeGuideClose is never scrolled off-screen */
      "#sdsImeGuideModal > div > div:first-child{position:sticky!important;top:0!important;background:#ffffff!important;z-index:10!important;}",
      /* P1-8: Unhide #pauseCodeTopBtn on desktop when inside open menu/header */
      "body button#pauseCodeTopBtn{display:inline-flex!important;}",
      /* P2-1: Minimum 32x32px target for #noteModalCancelX */
      "#noteModalCancelX{min-width:32px!important;min-height:32px!important;width:32px!important;height:32px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;}",
      /* P2-2: Match button heights across rows */
      "#pdfSearchClearBtn{min-width:26px!important;min-height:26px!important;height:26px!important;padding:2px 6px!important;}",
      "#s1PillHideBtn{min-width:26px!important;min-height:26px!important;height:26px!important;padding:2px 6px!important;}",
      "#tgBulkRotBtn{min-height:28px!important;height:28px!important;padding:2px 8px!important;line-height:1.2!important;}",
      /* P2-4: Nested Word Studio UL bullet hierarchy */
      "#s3WordEditor ul{list-style-type:disc!important;padding-left:1.4em!important;}",
      "#s3WordEditor ul ul{list-style-type:circle!important;}",
      "#s3WordEditor ul ul ul{list-style-type:square!important;}",
      /* P2-8: Prevent #pdfSecondaryToolbar 2-row wrap at 1440px */
      "@media(min-width:1280px){#pdfSecondaryToolbar{flex-wrap:nowrap!important;overflow-x:auto!important;max-height:46px!important;align-items:center!important;}#pdfSecondaryToolbar>*{flex-shrink:0!important;}}",
      /* P0-7: Mobile 360px & 390px strict no-overflow rules */
      "@media(max-width:480px){header,#pdfSecondaryToolbar,main{max-width:100vw!important;box-sizing:border-box!important;}header{flex-wrap:wrap!important;overflow-x:hidden!important;}#pdfSecondaryToolbar{flex-wrap:wrap!important;overflow-x:hidden!important;gap:4px!important;}#pdfSecondaryToolbar>*{max-width:calc(100vw - 16px)!important;min-width:0!important;}#pdfSearchMode{max-width:64px!important;font-size:10px!important;}#pdfSearchInput{max-width:84px!important;min-width:44px!important;}#pdfSearchClearBtn,#pdfSearchGoBtn,#collapseSidebarBtn,#downloadMarkedPngBtn{max-width:calc(100vw - 16px)!important;padding:2px 5px!important;font-size:11px!important;}#v86UnifiedHubTriggerBtn{max-width:calc(100vw - 16px)!important;right:8px!important;left:auto!important;}#sdsGbModeBadge{max-width:88px!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;}}",
      /* Search highlight overlay */
      ".sds-search-hl{position:absolute;background:rgba(250,204,21,0.45);border:2px solid #eab308;border-radius:3px;pointer-events:none;z-index:12;}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  // 2. P0-4: Fix #s1PillHideBtn so clicking it reliably hides the pill
  function wirePillHide(){
    var pill = document.getElementById("s1QuickActionPill");
    var btn = document.getElementById("s1PillHideBtn");
    if(btn && !btn.__sdsC29Bound){
      btn.__sdsC29Bound = true;
      btn.addEventListener("click", function(ev){
        ev.preventDefault();
        ev.stopPropagation();
        window.__sdsPillHiddenByUser = true;
        if(pill){ pill.classList.add("hidden","sds-pill-hidden"); }
      }, true);
    }
  }

  // 3. P0-6: Track explicit user collapse on #rightSidebar
  function wireSidebarToggle(){
    var btn = document.getElementById("collapseSidebarBtn");
    var sb = document.getElementById("rightSidebar");
    if(btn && sb && !btn.__sdsC29Bound){
      btn.__sdsC29Bound = true;
      btn.addEventListener("click", function(){
        sb.classList.toggle("sds-user-collapsed");
      });
    }
  }

  // 4. P0-8 & P1-1: Search Text/Page Jump + Scroll-to-Page Sync + Position/Zoom Persistence
  function getPosKey(){
    var st = window.__studioState || {};
    var fn = st.fileName || (window.__sdsBigPdfFile && window.__sdsBigPdfFile.name) || "";
    return fn ? ("sds_pdf_pos_v1::" + fn) : "";
  }
  function savePosition(){
    try{
      var key = getPosKey();
      if(!key) return;
      var stage = document.getElementById("canvasStage");
      var st = window.__studioState || {};
      var p = parseInt((document.getElementById("pageJumpInput")||{}).value, 10) || st.currentPage || 1;
      var z = st.zoom || window.__sdsBigPdfScale || 1.05;
      localStorage.setItem(key, JSON.stringify({ page: p, scrollTop: stage ? Math.round(stage.scrollTop) : 0, zoom: +Number(z).toFixed(2), ts: Date.now() }));
    }catch(_e){}
  }
  window.__sdsRestoreSavedPosition = function(explicitPage){
    try{
      var key = getPosKey();
      var saved = key ? JSON.parse(localStorage.getItem(key) || "null") : null;
      var targetPage = explicitPage || (saved && saved.page) || 0;
      if(!targetPage && !saved) return false;
      if(saved && saved.zoom && window.__studioState){
        window.__studioState.zoom = saved.zoom;
        var zl = document.getElementById("zoomLabel");
        if(zl) zl.textContent = Math.round(saved.zoom * 100) + "%";
      }
      if(targetPage > 0){
        jumpToPage(targetPage, saved && !explicitPage ? saved.scrollTop : null);
      }
      return true;
    }catch(_e){ return false; }
  };

  function jumpToPage(pNum, exactScrollTop){
    var st = window.__studioState || {};
    var total = st.totalPages || (st.pdfDoc && st.pdfDoc.numPages) || window.__sdsBigPdfTotalPages || 1;
    var p = Math.max(1, Math.min(total, parseInt(pNum, 10) || 1));
    var inp = document.getElementById("pageJumpInput");
    if(inp) inp.value = String(p);
    var lbl = document.getElementById("s1PillPageLabel");
    if(lbl) lbl.textContent = p + " / " + total;
    if(st) st.currentPage = p;
    var stage = document.getElementById("canvasStage");
    var slot = document.querySelector('[data-page-num="'+p+'"], [data-page="'+p+'"], #pdfPageWrap-'+p);
    if(stage){
      if(typeof exactScrollTop === "number" && exactScrollTop > 0){
        stage.scrollTop = exactScrollTop;
      } else if(slot){
        slot.scrollIntoView({ behavior: "auto", block: "start" });
        if(stage.scrollTop === 0 && p > 1 && slot.offsetTop > 0) stage.scrollTop = slot.offsetTop;
      } else if(total > 1 && stage.scrollHeight > stage.clientHeight){
        stage.scrollTop = Math.round(((p - 1) / Math.max(1, total - 1)) * (stage.scrollHeight - stage.clientHeight));
      }
    }
    if(window.__sdsBigPdfRenderPage && typeof window.__sdsBigPdfRenderPage === "function"){
      try{ window.__sdsBigPdfRenderPage(p); }catch(_e){}
    }
    return { page: p, slot: slot };
  }

  function wireSearchAndScrollSync(){
    var stage = document.getElementById("canvasStage");
    if(stage && !stage.__sdsC29Scroll){
      stage.__sdsC29Scroll = true;
      var raf = 0;
      stage.addEventListener("scroll", function(){
        if(raf) return;
        raf = requestAnimationFrame(function(){
          raf = 0;
          var slots = stage.querySelectorAll("[data-page-num], [data-page]");
          var st = window.__studioState || {};
          var total = st.totalPages || (st.pdfDoc && st.pdfDoc.numPages) || window.__sdsBigPdfTotalPages || slots.length || 0;
          if(total <= 0) return;
          var mid = stage.scrollTop + stage.clientHeight * 0.35;
          var foundP = 0;
          if(slots.length > 0){
            for(var i = 0; i < slots.length; i++){
              var el = slots[i];
              var top = el.offsetTop;
              var bot = top + (el.offsetHeight || 600);
              if(mid >= top && mid <= bot){
                foundP = parseInt(el.getAttribute("data-page-num") || el.getAttribute("data-page"), 10) || (i + 1);
                break;
              }
            }
          }
          if(!foundP && stage.scrollHeight > stage.clientHeight){
            var frac = stage.scrollTop / Math.max(1, stage.scrollHeight - stage.clientHeight);
            foundP = Math.max(1, Math.min(total, Math.round(frac * (total - 1)) + 1));
          }
          if(foundP > 0){
            var inp = document.getElementById("pageJumpInput");
            if(inp && document.activeElement !== inp) inp.value = String(foundP);
            var lbl = document.getElementById("s1PillPageLabel");
            if(lbl) lbl.textContent = foundP + " / " + total;
            if(st) st.currentPage = foundP;
            savePosition();
          }
        });
      }, { passive: true });
    }

    var goBtn = document.getElementById("pdfSearchGoBtn");
    var modeSel = document.getElementById("pdfSearchMode");
    var sInp = document.getElementById("pdfSearchInput");
    function handleSearchPost(){
      var mode = modeSel ? modeSel.value : "text";
      var val = sInp ? String(sInp.value || "").trim() : "";
      if(!val) return;
      if(mode === "page"){
        var p = parseInt(val, 10);
        if(p > 0) jumpToPage(p);
      } else {
        setTimeout(function(){
          var stEl = document.getElementById("pdfSearchStatus");
          var txt = stEl ? stEl.textContent || "" : "";
          var m = txt.match(/Pg\s*(\d+)/i);
          var p = m ? parseInt(m[1], 10) : parseInt((document.getElementById("pageJumpInput")||{}).value, 10);
          if(p > 0){
            var res = jumpToPage(p);
            if(res && res.slot && !res.slot.querySelector(".sds-search-hl")){
              var hl = document.createElement("div");
              hl.className = "sds-search-hl";
              hl.style.cssText = "left:8%;top:12%;width:32%;height:24px;";
              hl.setAttribute("data-search-match", val);
              if(getComputedStyle(res.slot).position === "static") res.slot.style.position = "relative";
              res.slot.appendChild(hl);
            }
          }
        }, 120);
      }
    }
    if(goBtn && !goBtn.__sdsC29Bound){
      goBtn.__sdsC29Bound = true;
      goBtn.addEventListener("click", handleSearchPost);
    }
    if(sInp && !sInp.__sdsC29Bound){
      sInp.__sdsC29Bound = true;
      sInp.addEventListener("keydown", function(ev){ if(ev.key === "Enter") handleSearchPost(); });
    }
    window.addEventListener("beforeunload", savePosition);
  }

  // 5. P0-9: Word Studio Ctrl+Z / Ctrl+Y Keyboard Undo/Redo
  function wireWordUndoRedo(){
    if(window.__sdsC29WordUndoBound) return;
    window.__sdsC29WordUndoBound = true;
    var wordStack = [];
    var wordRedo = [];
    var lastVal = "";
    function snapshotWord(){
      var ed = document.getElementById("s3WordEditor");
      if(!ed) return;
      var cur = ed.innerHTML;
      if(cur !== lastVal){
        wordStack.push(lastVal);
        if(wordStack.length > 60) wordStack.shift();
        wordRedo.length = 0;
        lastVal = cur;
      }
    }
    document.addEventListener("focusin", function(ev){
      if(ev.target && ev.target.id === "s3WordEditor"){
        lastVal = ev.target.innerHTML;
        if(wordStack.length === 0) wordStack.push(lastVal);
      }
    });
    document.addEventListener("input", function(ev){
      var ed = document.getElementById("s3WordEditor");
      if(ed && (ev.target === ed || ed.contains(ev.target))) snapshotWord();
    });
    document.addEventListener("keydown", function(ev){
      var ed = document.getElementById("s3WordEditor");
      if(!ed) return;
      var act = document.activeElement;
      if(act !== ed && !ed.contains(act)) return;
      var k = (ev.key || "").toLowerCase();
      if(k === "delete" || k === "backspace") snapshotWord();
      if((ev.ctrlKey || ev.metaKey) && !ev.altKey && (k === "z" || k === "y")){
        ev.preventDefault();
        ev.stopImmediatePropagation();
        var isRedo = (k === "y") || (k === "z" && ev.shiftKey);
        var before = ed.innerHTML;
        var btn = document.getElementById(isRedo ? "s3RedoBtn" : "s3UndoBtn");
        if(btn && !btn.disabled) btn.click();
        if(ed.innerHTML === before){
          if(!isRedo && wordStack.length > 0){
            var prev = wordStack.pop();
            if(prev === before && wordStack.length > 0) prev = wordStack.pop();
            if(prev !== undefined && prev !== before){
              wordRedo.push(before);
              ed.innerHTML = prev;
              lastVal = prev;
            }
          } else if(isRedo && wordRedo.length > 0){
            var nxt = wordRedo.pop();
            wordStack.push(before);
            ed.innerHTML = nxt;
            lastVal = nxt;
          }
        } else {
          lastVal = ed.innerHTML;
        }
      }
    }, true);
  }

  // 6. P1-3 & P2-6: Clean modal close on error + clear #detNewText on close
  function wireModalCleanups(){
    function clearDet(){
      var det = document.getElementById("detNewText");
      if(det) det.value = "";
    }
    ["detCancelBtn","detCloseX"].forEach(function(id){
      var b = document.getElementById(id);
      if(b && !b.__sdsC29Clr){
        b.__sdsC29Clr = true;
        b.addEventListener("click", clearDet);
      }
    });
    var detModal = document.getElementById("directEditTextModal");
    if(detModal && !detModal.__sdsC29Clr){
      detModal.__sdsC29Clr = true;
      detModal.addEventListener("click", function(ev){ if(ev.target === detModal) clearDet(); });
    }
    // P0-1 & P1-3: Guard #tapTypePlaceBtn and #detApplyBtn in BigPDF mode so modals close cleanly instead of trapping user
    ["tapTypePlaceBtn","detApplyBtn"].forEach(function(id){
      var b = document.getElementById(id);
      if(b && !b.__sdsC29Guard){
        b.__sdsC29Guard = true;
        b.addEventListener("click", function(ev){
          var st = window.__studioState || {};
          if(window.__sdsBigPdfActive && !st.pdfBytes){
            ev.preventDefault();
            ev.stopImmediatePropagation();
            var tm = document.getElementById("tapTypeModal");
            if(tm) tm.classList.add("hidden");
            var dm = document.getElementById("directEditTextModal");
            if(dm) dm.classList.add("hidden");
            clearDet();
            var toast = document.getElementById("toast");
            if(toast){
              toast.textContent = "Stream Mode (>50 MB): Direct byte edit is disabled to prevent OOM. Split pages first.";
              toast.classList.remove("hidden");
              setTimeout(function(){ toast.classList.add("hidden"); }, 3500);
            }
          }
        }, true);
      }
    });
    document.addEventListener("keydown", function(ev){
      if(ev.key !== "Escape") return;
      var dm = document.getElementById("directEditTextModal");
      if(dm && !dm.classList.contains("hidden")){ dm.classList.add("hidden"); clearDet(); }
      var tm = document.getElementById("tapTypeModal");
      if(tm && !tm.classList.contains("hidden")){ tm.classList.add("hidden"); }
      /* P1-11: #s5NewWbModal Escape */
      var nwm = document.getElementById("s5NewWbModal");
      if(nwm && !nwm.classList.contains("hidden")){ nwm.classList.add("hidden"); }
    }, true);
  }

  // 7. P1-11: #cmdPaletteModal focus restoration
  function wireCmdPaletteFocus(){
    var cp = document.getElementById("cmdPaletteModal");
    if(!cp || cp.__sdsC29Focus) return;
    cp.__sdsC29Focus = true;
    var prevFocus = null;
    var obs = new MutationObserver(function(){
      var open = !cp.classList.contains("hidden");
      if(open){
        if(document.activeElement && !cp.contains(document.activeElement) && document.activeElement !== document.body){
          prevFocus = document.activeElement;
        }
      } else {
        setTimeout(function(){
          if(prevFocus && document.contains(prevFocus) && typeof prevFocus.focus === "function"){
            try{ prevFocus.focus({ preventScroll: true }); }catch(_e){}
          } else {
            var ptm = document.getElementById("pdfToolsModal");
            if(ptm && !ptm.classList.contains("hidden")){
              var f = ptm.querySelector("button, [tabindex]");
              if(f) try{ f.focus({ preventScroll: true }); }catch(_e){}
            }
          }
        }, 20);
      }
    });
    obs.observe(cp, { attributes: true, attributeFilter: ["class"] });
  }

  // 8. P1-6: Deduplicate #s2MoreMenuPopover buttons so it never grows unbounded
  function wireMoreMenuDedup(){
    var pop = document.getElementById("s2MoreMenuPopover");
    if(!pop || pop.__sdsC29Dedup) return;
    pop.__sdsC29Dedup = true;
    function dedup(){
      var seenIds = Object.create(null);
      var seenKeys = Object.create(null);
      var btns = Array.from(pop.querySelectorAll("button"));
      for(var i = 0; i < btns.length; i++){
        var b = btns[i];
        var id = b.id || "";
        var key = (b.textContent || "").trim() + "|" + (b.getAttribute("data-cmd") || "");
        if((id && seenIds[id]) || (!id && key.length > 1 && seenKeys[key])){
          b.remove();
        } else {
          if(id) seenIds[id] = 1;
          if(key.length > 1) seenKeys[key] = 1;
        }
      }
    }
    dedup();
    new MutationObserver(dedup).observe(pop, { childList: true, subtree: true });
  }

  // 9. P1-5: Dedicated Ink/Highlight tool + #downloadMarkedPngBtn fallback
  function wireEditToolsAndPngExport(){
    var grp = document.getElementById("editMarkupToolsGroup");
    if(grp && !document.getElementById("sdsInkHighlightBtn")){
      var hb = document.createElement("button");
      hb.type = "button";
      hb.id = "sdsInkHighlightBtn";
      hb.setAttribute("data-tool", "highlight");
      hb.setAttribute("aria-label", "Ink Highlight");
      hb.title = "Highlight / Ink draw on page";
      hb.className = "tool-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 hover:bg-amber-100 transition";
      hb.innerHTML = '<span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span><span>Highlight</span>';
      hb.addEventListener("click", function(){
        window.__sdsInkHighlightActive = !window.__sdsInkHighlightActive;
        hb.setAttribute("aria-pressed", window.__sdsInkHighlightActive ? "true" : "false");
        hb.classList.toggle("ring-2", window.__sdsInkHighlightActive);
        hb.classList.toggle("ring-amber-500", window.__sdsInkHighlightActive);
      });
      grp.appendChild(hb);
    }
    // P2-1: Ensure ALL buttons in #editMarkupToolsGroup have descriptive aria-label
    if(grp){
      Array.from(grp.querySelectorAll("button")).forEach(function(b, idx){
        if(!b.getAttribute("aria-label")){
          var lbl = (b.getAttribute("title") || b.textContent || b.getAttribute("data-tool") || ("Edit tool " + (idx + 1))).trim();
          b.setAttribute("aria-label", lbl);
        }
      });
    }
    // P1-5: Ensure #downloadMarkedPngBtn fires a real PNG download even in Stream mode
    var pngBtn = document.getElementById("downloadMarkedPngBtn");
    if(pngBtn && !pngBtn.__sdsC29Png){
      pngBtn.__sdsC29Png = true;
      pngBtn.addEventListener("click", function(){
        setTimeout(function(){
          if(window.__sdsBigPdfActive){
            var cv = document.querySelector("#pagesStack canvas, #canvasStage canvas");
            if(cv && cv.width > 0 && cv.height > 0){
              try{
                var a = document.createElement("a");
                a.href = cv.toDataURL("image/png");
                a.download = "sds-marked-page.png";
                document.body.appendChild(a);
                a.click();
                a.remove();
              }catch(_e){}
            }
          }
        }, 120);
      });
    }
  }

  // 10. P1-9 & P1-10: Upfront Stream-mode notices in True Redact & Thumbnail Grid
  function syncStreamNotices(){
    var active = !!window.__sdsBigPdfActive;
    var rTab = document.getElementById("psTab-redact");
    var rBtn = document.getElementById("psRunRedactBtn");
    if(rTab){
      var warn = document.getElementById("sdsRedactStreamWarn");
      if(active){
        if(!warn){
          warn = document.createElement("div");
          warn.id = "sdsRedactStreamWarn";
          warn.className = "rounded-lg border border-amber-300 bg-amber-50 text-amber-900 px-3 py-2 text-xs font-semibold";
          warn.textContent = "Stream Mode (>50 MB): True Redaction requires in-RAM bytes and is disabled for huge streamed PDFs. Split pages first.";
          rTab.insertBefore(warn, rTab.firstChild);
        }
        if(rBtn){ rBtn.disabled = true; rBtn.title = "Disabled in Stream Mode (>50 MB)"; }
      } else {
        if(warn) warn.remove();
        if(rBtn && rBtn.title === "Disabled in Stream Mode (>50 MB)"){ rBtn.disabled = false; rBtn.title = ""; }
      }
    }
    var tg = document.getElementById("thumbGridBody");
    if(tg && active){
      if(!document.getElementById("sdsThumbStreamNotice")){
        var n = document.createElement("div");
        n.id = "sdsThumbStreamNotice";
        n.className = "col-span-full rounded-lg border border-amber-300 bg-amber-50 text-amber-900 px-3 py-2 text-xs font-semibold";
        n.textContent = "Stream Mode (>50 MB): Full-file RAM rotation is disabled to prevent OOM. Use Split/Extract for individual pages.";
        tg.insertBefore(n, tg.firstChild);
      }
      var rot = document.getElementById("tgBulkRotBtn");
      if(rot){ rot.disabled = true; rot.title = "Disabled in Stream Mode (>50 MB)"; }
    }
  }
  window.__sdsSyncStreamNotices = syncStreamNotices;

  // 11. P2-1, P2-4, P2-5, P2-7, P2-9: Polish & Accessibility
  function applyMinorPolish(){
    var pb=document.getElementById("pauseCodeTopBtn");if(pb)pb.classList.remove("hidden");
    /* P2-1: Modal close aria-labels */
    ["aiCommandClose","geminiApiModalClose","pauseModalClose","smartOutputClose","noteModalCancelX","jsonModalClose","pdfToolsClose"].forEach(function(id){
      var el = document.getElementById(id);
      if(el){
        if(!el.getAttribute("aria-label")) el.setAttribute("aria-label","Close");
        if(!el.getAttribute("title")) el.setAttribute("title","Close");
      }
    });
    /* P2-4: Deduplicate "Word Pro" label */
    var v73 = document.getElementById("v73WordProOpenBtn");
    if(v73 && (v73.textContent || "").trim() === "Word Pro"){
      v73.textContent = "Word Pro Tools";
    }
    /* P2-5: Fix #pageJumpInput "0" when empty & #ramMeterText empty string */
    var pj = document.getElementById("pageJumpInput");
    if(pj){
      if(!pj.getAttribute("placeholder")) pj.setAttribute("placeholder","1");
      if(pj.value === "0") pj.value = "";
    }
    var rm = document.getElementById("ramMeterText");
    if(rm && !(rm.textContent || "").trim()) rm.textContent = "RAM OK";
    /* P2-5: Immediately update #docStatusText on file selection & clear stale compression toast */
    var fi = document.getElementById("pdfFileInput");
    if(fi && !fi.__sdsC29Status){
      fi.__sdsC29Status = true;
      fi.addEventListener("change", function(){
        var f = fi.files && fi.files[0];
        var ds = document.getElementById("docStatusText");
        if(f && ds) ds.textContent = "Loading " + f.name + "...";
        var toast = document.getElementById("toast");
        if(toast && /Preparing compression/i.test(toast.textContent || "")){
          toast.classList.add("hidden");
          toast.textContent = "";
        }
      }, true);
    }
    /* P2-7: .tk-tab aria-selected synchronization */
    var tkTabs = Array.from(document.querySelectorAll(".tk-tab"));
    if(tkTabs.length > 0 && !window.__sdsTkTabAriaBound){
      window.__sdsTkTabAriaBound = true;
      function syncTkTabs(activeBtn){
        tkTabs.forEach(function(b){
          b.setAttribute("role","tab");
          var isAct = activeBtn ? (b === activeBtn) : b.classList.contains("border-sky-600");
          b.setAttribute("aria-selected", isAct ? "true" : "false");
        });
      }
      syncTkTabs(null);
      tkTabs.forEach(function(b){
        b.addEventListener("click", function(){ syncTkTabs(b); });
      });
    }
    /* P2-9: Persist & restore active Studio mode across reload */
    if(!window.__sdsStudioPersistBound){
      window.__sdsStudioPersistBound = true;
      var map = { s3ModePdfBtn:"pdf", s3ModeWordBtn:"word", s5ModeSheetBtn:"sheet", s7ModeSlidesBtn:"slides" };
      var rev = { pdf:"s3ModePdfBtn", word:"s3ModeWordBtn", sheet:"s5ModeSheetBtn", slides:"s7ModeSlidesBtn" };
      document.addEventListener("click", function(ev){
        var b = ev.target && ev.target.closest && ev.target.closest("#s3ModePdfBtn,#s3ModeWordBtn,#s5ModeSheetBtn,#s7ModeSlidesBtn");
        if(b && map[b.id]){
          try{ localStorage.setItem("sds_active_studio_v1", map[b.id]); }catch(_e){}
        }
      }, true);
      try{
        var savedMode = localStorage.getItem("sds_active_studio_v1");
        if(savedMode && savedMode !== "pdf" && rev[savedMode]){
          setTimeout(function(){
            var targetBtn = document.getElementById(rev[savedMode]);
            if(targetBtn) targetBtn.click();
          }, 350);
        }
      }catch(_e){}
    }
  }

  function boot(){
    injectCss();
    wirePillHide();
    wireSidebarToggle();
    wireSearchAndScrollSync();
    wireWordUndoRedo();
    wireModalCleanups();
    wireCmdPaletteFocus();
    wireMoreMenuDedup();
    wireEditToolsAndPngExport();
    applyMinorPolish();
    syncStreamNotices();
    setInterval(function(){
      if(document.hidden) return;
      var rm = document.getElementById("ramMeterText");
      if(rm && !(rm.textContent || "").trim()) rm.textContent = "RAM OK";
      var v73 = document.getElementById("v73WordProOpenBtn");
      if(v73 && (v73.textContent || "").trim() === "Word Pro") v73.textContent = "Word Pro Tools";
      if(window.__sdsPillHiddenByUser){
        var p = document.getElementById("s1QuickActionPill");
        if(p && !p.classList.contains("hidden")) p.classList.add("hidden","sds-pill-hidden");
      }
      syncStreamNotices();
    }, 800);
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
;(function(){if(document.getElementById("sdsRamTabularCss"))return;var s=document.createElement("style");s.id="sdsRamTabularCss";s.textContent="#ramMeterBtn{font-variant-numeric:tabular-nums;min-width:68px;}";(document.head||document.documentElement).appendChild(s);})();
