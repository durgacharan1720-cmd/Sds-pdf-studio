!function(){"use strict";const n="v9.0-r2",e="r1Pwa_itpBannerDismissed",t="r1Pwa_styles",a="r1Pwa_itpBanner",r="r1Pwa_diagOverlay",i="r1Pwa_diagModal",s=120;if(window.__sdsR1IpadPwaFull)return;const o={lastPersistence:null,bannerDismissed:!1,modalOpen:!1,confirmingClear:!1,warming:!1,clearing:!1,moduleFilter:"all",lastEstimate:null,lastCaches:[],lastSwInfo:null,lastUpdated:null,statusMessage:"",statusKind:"info",unsubs:[]};try{o.bannerDismissed="1"===window.sessionStorage.getItem(e)}catch(n){o.bannerDismissed=!1}function d(n){"loading"===document.readyState?document.addEventListener("DOMContentLoaded",n,{once:!0}):n()}function l(n){const e=Number(n);if(!Number.isFinite(e)||e<0)return"N/A";if(0===e)return"0 B";const t=["B","KB","MB","GB","TB"],a=Math.min(t.length-1,Math.floor(Math.log(e)/Math.log(1024))),r=e/Math.pow(1024,a);return(0===a?Math.round(r):r.toFixed(r>=100?0:r>=10?1:2))+" "+t[a]}function c(n){return String(null==n?"":n).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function p(n){const e=String(n||"").toLowerCase();return e.includes("doc")||e.includes("user-file")||e.includes("opfs")||e.includes("indexeddb")||e.includes("sds-vault")||e.includes("sds_pdf_studio_v9")}function u(n){return String(null==n?"":n).replace(/[<>]/g,"").replace(/\s+/g," ").trim()}function w(n,e){const t=e&&"object"==typeof e?e:{},a=u(n);if(!a)return!1;if(void 0===window.speechSynthesis||void 0===window.SpeechSynthesisUtterance)return!1;try{const n=window.speechSynthesis;!1!==t.cancel&&(n.speaking||n.pending)&&n.cancel(),n.paused&&"function"==typeof n.resume&&n.resume();const e=new window.SpeechSynthesisUtterance(a);return t.lang&&(e.lang=String(t.lang)),"number"==typeof t.rate&&Number.isFinite(t.rate)&&(e.rate=Math.min(4,Math.max(.1,t.rate))),"number"==typeof t.pitch&&Number.isFinite(t.pitch)&&(e.pitch=Math.min(2,Math.max(0,t.pitch))),"number"==typeof t.volume&&Number.isFinite(t.volume)&&(e.volume=Math.min(1,Math.max(0,t.volume))),t.voice&&(e.voice=t.voice),"function"==typeof t.onStart&&(e.onstart=t.onStart),"function"==typeof t.onEnd&&(e.onend=t.onEnd),"function"==typeof t.onError&&(e.onerror=t.onError),n.speak(e),!0}catch(n){return"undefined"!=typeof console&&console.warn&&console.warn("[r1Pwa] safeSpeak error:",n),!1}}window.__sdsSafeSpeak=w;let g=0;function m(){g=0;const n=document.documentElement;if(!n||!n.style)return;const e=window.visualViewport,t=e&&Number.isFinite(e.height)&&e.height>0?Math.round(e.height):window.innerHeight;Number.isFinite(t)&&t>0&&n.style.setProperty("--sds-vvh",t+"px"),e&&Math.max(0,window.innerHeight-e.height)>s?n.setAttribute("data-sds-kb-open","1"):n.removeAttribute("data-sds-kb-open")}function f(){g||("function"==typeof window.requestAnimationFrame?g=window.requestAnimationFrame(m):m())}function b(){if(document.getElementById(t))return;const n=document.createElement("style");n.id=t,n.textContent=`\n      :root { --sds-vvh: 100dvh; }\n\n      #${a} {\n        position: fixed;\n        left: 12px;\n        right: 12px;\n        bottom: max(12px, env(safe-area-inset-bottom, 0px));\n        z-index: 9400;\n        max-width: 720px;\n        margin: 0 auto;\n        background: #1e2430;\n        color: #f3f6fb;\n        border: 1px solid #3a465c;\n        border-radius: 12px;\n        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);\n        padding: 12px 14px;\n        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;\n        font-size: 13px;\n        line-height: 1.4;\n      }\n      #${a} .r1Pwa_bannerRow {\n        display: flex;\n        align-items: flex-start;\n        justify-content: space-between;\n        gap: 10px;\n        flex-wrap: wrap;\n      }\n      #${a} .r1Pwa_bannerBody {\n        flex: 1 1 280px;\n        min-width: 0;\n      }\n      #${a} .r1Pwa_bannerTitle {\n        font-weight: 600;\n        font-size: 13.5px;\n        color: #ffd580;\n        margin: 0 0 4px 0;\n      }\n      #${a} .r1Pwa_bannerSteps {\n        margin: 6px 0 0 0;\n        padding-left: 18px;\n        color: #d6deeb;\n        font-size: 12.5px;\n      }\n      #${a} .r1Pwa_bannerSteps li {\n        margin: 2px 0;\n      }\n      #${a} .r1Pwa_bannerActions {\n        display: flex;\n        align-items: center;\n        gap: 8px;\n        flex-shrink: 0;\n      }\n\n      #${r} {\n        position: fixed;\n        inset: 0;\n        height: var(--sds-vvh, 100dvh);\n        z-index: 100050;\n        background: rgba(12, 16, 24, 0.72);\n        display: flex;\n        align-items: center;\n        justify-content: center;\n        padding: max(12px, env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px));\n        box-sizing: border-box;\n      }\n      #${i} {\n        width: 100%;\n        max-width: 680px;\n        max-height: calc(var(--sds-vvh, 100dvh) - 24px);\n        display: flex;\n        flex-direction: column;\n        background: #141923;\n        color: #eef2f8;\n        border: 1px solid #2e384b;\n        border-radius: 14px;\n        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.48);\n        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;\n        font-size: 13px;\n        line-height: 1.45;\n        overflow: hidden;\n      }\n      #${i} .r1Pwa_header {\n        display: flex;\n        align-items: center;\n        justify-content: space-between;\n        gap: 10px;\n        padding: 12px 16px;\n        border-bottom: 1px solid #283142;\n        background: #19202d;\n        flex-shrink: 0;\n      }\n      #${i} .r1Pwa_title {\n        margin: 0;\n        font-size: 15px;\n        font-weight: 600;\n        color: #ffffff;\n      }\n      #${i} .r1Pwa_subtitle {\n        font-size: 11.5px;\n        color: #9aa7bd;\n        margin-top: 2px;\n      }\n      #${i} .r1Pwa_scroll {\n        padding: 14px 16px;\n        overflow-y: auto;\n        -webkit-overflow-scrolling: touch;\n        display: flex;\n        flex-direction: column;\n        gap: 14px;\n      }\n      #${i} .r1Pwa_card {\n        background: #1b2230;\n        border: 1px solid #2c3648;\n        border-radius: 10px;\n        padding: 12px;\n      }\n      #${i} .r1Pwa_cardHead {\n        display: flex;\n        align-items: center;\n        justify-content: space-between;\n        gap: 8px;\n        margin-bottom: 8px;\n        flex-wrap: wrap;\n      }\n      #${i} .r1Pwa_cardTitle {\n        margin: 0;\n        font-size: 13px;\n        font-weight: 600;\n        color: #e2e8f5;\n      }\n      #${i} .r1Pwa_kvGrid {\n        display: grid;\n        grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));\n        gap: 8px;\n      }\n      #${i} .r1Pwa_kv {\n        background: #131822;\n        border: 1px solid #252e3f;\n        border-radius: 8px;\n        padding: 8px 10px;\n      }\n      #${i} .r1Pwa_kvLabel {\n        font-size: 11px;\n        color: #8f9db5;\n      }\n      #${i} .r1Pwa_kvVal {\n        font-size: 13.5px;\n        font-weight: 600;\n        color: #f3f6fb;\n        margin-top: 2px;\n        word-break: break-word;\n      }\n      #${i} .r1Pwa_barTrack {\n        height: 8px;\n        border-radius: 999px;\n        background: #0f131b;\n        border: 1px solid #263042;\n        overflow: hidden;\n        margin-top: 10px;\n      }\n      #${i} .r1Pwa_barFill {\n        height: 100%;\n        background: #4f8cff;\n        width: 0%;\n        transition: width 160ms ease;\n      }\n      #${i} .r1Pwa_modList {\n        display: flex;\n        flex-direction: column;\n        gap: 6px;\n        margin: 0;\n        padding: 0;\n        list-style: none;\n      }\n      #${i} .r1Pwa_modItem {\n        display: flex;\n        align-items: center;\n        justify-content: space-between;\n        gap: 8px;\n        padding: 7px 10px;\n        border-radius: 8px;\n        background: #131822;\n        border: 1px solid #252e3f;\n      }\n      #${i} .r1Pwa_badge {\n        display: inline-flex;\n        align-items: center;\n        padding: 2px 8px;\n        border-radius: 999px;\n        font-size: 11px;\n        font-weight: 600;\n        letter-spacing: 0.02em;\n      }\n      #${i} .r1Pwa_badgeOk {\n        background: #143627;\n        color: #7ee2b8;\n        border: 1px solid #225c42;\n      }\n      #${i} .r1Pwa_badgeWarn {\n        background: #3d2c14;\n        color: #ffd580;\n        border: 1px solid #6b4c1f;\n      }\n      #${i} .r1Pwa_badgeMuted {\n        background: #232a38;\n        color: #a7b4c9;\n        border: 1px solid #353f52;\n      }\n      #${i} .r1Pwa_select {\n        font-size: 12.5px;\n        line-height: 1.2;\n        background: #121721;\n        color: #e6ecf5;\n        border: 1px solid #334057;\n        border-radius: 8px;\n        padding: 0 10px;\n        min-height: 40px;\n        max-height: 40px;\n      }\n      #${i} .r1Pwa_actions,\n      #${i} .r1Pwa_footer {\n        display: flex;\n        align-items: center;\n        gap: 8px;\n        flex-wrap: wrap;\n      }\n      #${i} .r1Pwa_footer {\n        justify-content: space-between;\n        padding: 12px 16px;\n        border-top: 1px solid #283142;\n        background: #19202d;\n        flex-shrink: 0;\n      }\n      #${i} .r1Pwa_status {\n        font-size: 12px;\n        padding: 8px 10px;\n        border-radius: 8px;\n        border: 1px solid #2d384c;\n        background: #131822;\n        color: #d6deeb;\n      }\n      #${i} .r1Pwa_statusOk {\n        border-color: #225c42;\n        background: #102a1f;\n        color: #9bf0cb;\n      }\n      #${i} .r1Pwa_statusWarn {\n        border-color: #6b4c1f;\n        background: #2e210e;\n        color: #ffe09e;\n      }\n      #${i} .r1Pwa_statusErr {\n        border-color: #702d34;\n        background: #2e1518;\n        color: #ffb3ba;\n      }\n      #${i} .r1Pwa_confirmBar {\n        display: flex;\n        align-items: center;\n        justify-content: space-between;\n        gap: 8px;\n        flex-wrap: wrap;\n        margin-top: 8px;\n        padding: 8px 10px;\n        border-radius: 8px;\n        background: #2e1c14;\n        border: 1px solid #754229;\n        color: #ffd7ba;\n        font-size: 12px;\n      }\n      #${i} .r1Pwa_cacheList {\n        margin: 8px 0 0 0;\n        padding: 0;\n        list-style: none;\n        display: flex;\n        flex-direction: column;\n        gap: 5px;\n      }\n      #${i} .r1Pwa_cacheItem {\n        display: flex;\n        align-items: center;\n        justify-content: space-between;\n        gap: 8px;\n        padding: 6px 9px;\n        background: #131822;\n        border: 1px solid #252e3f;\n        border-radius: 7px;\n        font-size: 12px;\n      }\n      .r1Pwa_btn {\n        min-height: 44px;\n        min-width: 44px;\n        padding: 0 13px;\n        border-radius: 8px;\n        border: 1px solid #39465e;\n        background: #232c3d;\n        color: #f3f6fb;\n        font-size: 13px;\n        font-weight: 500;\n        cursor: pointer;\n        display: inline-flex;\n        align-items: center;\n        justify-content: center;\n        gap: 6px;\n        box-sizing: border-box;\n        touch-action: manipulation;\n      }\n      .r1Pwa_btn:hover:not(:disabled) {\n        background: #2d384d;\n      }\n      .r1Pwa_btn:disabled {\n        opacity: 0.55;\n        cursor: default;\n      }\n      .r1Pwa_btnPrimary {\n        background: #2c62d6;\n        border-color: #4678e8;\n        color: #ffffff;\n      }\n      .r1Pwa_btnPrimary:hover:not(:disabled) {\n        background: #366ee6;\n      }\n      .r1Pwa_btnDanger {\n        background: #6b252c;\n        border-color: #8f343d;\n        color: #ffecef;\n      }\n      .r1Pwa_btnDanger:hover:not(:disabled) {\n        background: #802d36;\n      }\n      .r1Pwa_btnGhost {\n        background: transparent;\n        border-color: #39465e;\n        color: #d6deeb;\n      }\n      #r1Pwa_closeBtn{width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;flex-shrink:0!important;box-sizing:border-box!important;}\n      .r1Pwa_btnClose {\n        padding: 0;\n        min-width: 44px !important;\n        min-height: 44px !important;\n        max-width: none !important;\n        max-height: none !important;\n        width: 44px !important;\n        height: 44px !important;\n        font-size: 18px;\n        line-height: 1;\n      }\n    `,(document.head||document.documentElement).appendChild(n)}function v(){o.bannerDismissed=!0;try{window.sessionStorage.setItem(e,"1")}catch(n){}const n=document.getElementById(a);n&&n.remove()}function h(n){return!(!n&&o.bannerDismissed||(d((()=>{if(b(),document.getElementById(a))return;const n=document.createElement("aside");n.id=a,n.setAttribute("role","status"),n.setAttribute("aria-live","polite"),n.innerHTML='\n        <div class="r1Pwa_bannerRow">\n          <div class="r1Pwa_bannerBody">\n            <p class="r1Pwa_bannerTitle">Safari Storage Notice (7-Day Eviction Risk)</p>\n            <div>Your browser may clear local app data after 7 days of inactivity unless installed to your Home Screen.</div>\n            <ol class="r1Pwa_bannerSteps">\n              <li>Tap the <strong>Share</strong> icon in Safari\'s toolbar.</li>\n              <li>Scroll and select <strong>Add to Home Screen</strong>.</li>\n              <li>Reopen SDS PDF Studio from your Home Screen icon for persistent offline storage.</li>\n            </ol>\n          </div>\n          <div class="r1Pwa_bannerActions">\n            <button type="button" id="r1Pwa_bannerDiagBtn" class="r1Pwa_btn r1Pwa_btnPrimary">Diagnostics</button>\n            <button type="button" id="r1Pwa_bannerDismissBtn" class="r1Pwa_btn r1Pwa_btnGhost r1Pwa_btnClose" aria-label="Dismiss storage notice">&times;</button>\n          </div>\n        </div>\n      ';const e=n.querySelector("#r1Pwa_bannerDiagBtn"),t=n.querySelector("#r1Pwa_bannerDismissBtn");e&&e.addEventListener("click",(()=>B())),t&&t.addEventListener("click",(()=>v())),document.body.appendChild(n)})),0))}function P(n){if(o.lastPersistence=n||null,n&&!0===n.riskSevenDayEviction&&!o.bannerDismissed)h(!1);else if(n&&!1===n.riskSevenDayEviction){const n=document.getElementById(a);n&&n.remove()}o.modalOpen&&M()}async function x(){if(window.SDSStore&&"function"==typeof window.SDSStore.checkPersistence){const n=await window.SDSStore.checkPersistence();return P(n),n}const n=window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches||!0===window.navigator.standalone,e=navigator.userAgent||"",t=/Safari/i.test(e)&&!/Chrome|CriOS|FxiOS|Edg/i.test(e);let a=!1;try{navigator.storage&&"function"==typeof navigator.storage.persisted&&(a=await navigator.storage.persisted())}catch(n){}const r={isStandalone:n,isWebKitSafari:t,persisted:a,riskSevenDayEviction:t&&!n&&!a};return P(r),r}async function y(){let n=null,e=null,t=o.lastPersistence?!!o.lastPersistence.persisted:null;try{if(navigator.storage&&"function"==typeof navigator.storage.estimate){const t=await navigator.storage.estimate();t&&"number"==typeof t.usage&&(n=t.usage),t&&"number"==typeof t.quota&&(e=t.quota)}navigator.storage&&"function"==typeof navigator.storage.persisted&&(t=await navigator.storage.persisted())}catch(n){}const a=null!=n&&null!=e&&e>0?Math.min(100,Math.max(0,n/e*100)):null;return o.lastEstimate={usage:n,quota:e,pct:a,persisted:t},o.lastEstimate}async function _(){const n=[];if(void 0!==window.caches&&"function"==typeof window.caches.keys)try{const e=await window.caches.keys();for(const t of e){let e=null;try{const n=await window.caches.open(t);e=(await n.keys()).length}catch(n){}n.push({name:t,count:e,protectedDoc:p(t)})}}catch(n){}return o.lastCaches=n,n}async function S(){const e={supported:!(!navigator.serviceWorker||"function"!=typeof navigator.serviceWorker.getRegistrations),controlled:!(!navigator.serviceWorker||!navigator.serviceWorker.controller),registrations:0,activeState:"none",waiting:!1,scriptURL:"",moduleVersion:window.SDSModules&&window.SDSModules.version||n};if(e.supported)try{const n=await navigator.serviceWorker.getRegistrations();if(e.registrations=n.length,n.length>0){const t=n[0];t.active?(e.activeState=t.active.state||"active",e.scriptURL=t.active.scriptURL||""):t.installing&&(e.activeState=t.installing.state||"installing",e.scriptURL=t.installing.scriptURL||""),e.waiting=!!t.waiting}}catch(n){}return o.lastSwInfo=e,e}function k(){const n=window.SDSModules;return n&&n.manifest?Object.keys(n.manifest).map((e=>{const t=n.manifest[e]||{},a="function"==typeof n.isLoaded&&!!n.isLoaded(e);return{key:e,label:t.label||e,src:t.src||"",loaded:a}})):[]}async function $(){return await Promise.all([y(),_(),S()]),o.lastUpdated=(new Date).toISOString(),o.modalOpen&&M(),{estimate:o.lastEstimate,caches:o.lastCaches,sw:o.lastSwInfo,modules:k(),persistence:o.lastPersistence,vvh:document.documentElement.style.getPropertyValue("--sds-vvh")||"100dvh"}}async function D(){if(o.warming)return!1;const n=window.SDSModules;if(!n||"function"!=typeof n.ensureAll)return o.statusKind="warn",o.statusMessage="Module loader (SDSModules) is not available.",o.modalOpen&&M(),!1;o.warming=!0,o.statusKind="info",o.statusMessage="Warming all modules for offline use...",o.modalOpen&&M();try{await n.ensureAll({silent:!1}),await $();const e=k(),t=e.filter((n=>n.loaded)).length;return o.statusKind=t===e.length?"ok":"warn",o.statusMessage=t===e.length?"All "+t+" modules loaded and ready for offline use.":t+" of "+e.length+" modules loaded. Some modules may be unavailable offline.",t===e.length}catch(n){return o.statusKind="err",o.statusMessage="Warm failed: "+(n&&n.message?n.message:"unknown error"),!1}finally{o.warming=!1,o.modalOpen&&M()}}async function E(){if(o.clearing)return{deleted:[],kept:[]};if(void 0===window.caches||"function"!=typeof window.caches.keys)return o.statusKind="warn",o.statusMessage="Cache Storage API is not supported in this browser.",o.modalOpen&&M(),{deleted:[],kept:[]};o.clearing=!0,o.confirmingClear=!1;const n=[],e=[];try{const t=await window.caches.keys();for(const a of t)p(a)?e.push(a):await window.caches.delete(a)&&n.push(a);return await $(),o.statusKind="ok",o.statusMessage=n.length>0?"Cleared "+n.length+" non-document cache(s). Document storage was untouched.":"No non-document caches found to clear.",{deleted:n,kept:e}}catch(t){return o.statusKind="err",o.statusMessage="Failed to clear caches: "+(t&&t.message?t.message:"unknown error"),{deleted:n,kept:e}}finally{o.clearing=!1,o.modalOpen&&M()}}function M(){const e=document.getElementById(r),t=document.getElementById(i);if(!e||!t)return;const a=o.lastEstimate||{usage:null,quota:null,pct:null,persisted:null},s=o.lastSwInfo||{supported:!1,controlled:!1,registrations:0,activeState:"unknown",waiting:!1,scriptURL:"",moduleVersion:n},d=k(),p=d.filter((n=>"loaded"===o.moduleFilter?n.loaded:"unloaded"!==o.moduleFilter||!n.loaded)),u=d.filter((n=>n.loaded)).length,w=document.documentElement.style.getPropertyValue("--sds-vvh")||"100dvh",g=null!=a.pct?a.pct.toFixed(a.pct<1?2:1)+"%":"N/A",m=null!=a.pct?Math.min(100,Math.max(0,a.pct)).toFixed(1)+"%":"0%",f=o.lastPersistence&&!0===o.lastPersistence.riskSevenDayEviction,b=0===p.length?'<li class="r1Pwa_modItem"><span>No modules match this filter.</span></li>':p.map((n=>`\n          <li class="r1Pwa_modItem" data-r1pwa-mod="${c(n.key)}">\n            <div>\n              <strong>${c(n.label)}</strong>\n              <div style="font-size:11px;color:#8f9db5;">${c(n.key)}</div>\n            </div>\n            <span class="r1Pwa_badge ${n.loaded?"r1Pwa_badgeOk":"r1Pwa_badgeMuted"}">${n.loaded?"Loaded":"Unloaded"}</span>\n          </li>`)).join(""),v=0===o.lastCaches.length?'<div style="font-size:12px;color:#9aa7bd;margin-top:8px;">No Cache Storage entries detected.</div>':'<ul class="r1Pwa_cacheList">'+o.lastCaches.map((n=>`\n            <li class="r1Pwa_cacheItem">\n              <span style="word-break:break-all;">${c(n.name)}</span>\n              <span class="r1Pwa_badge ${n.protectedDoc?"r1Pwa_badgeOk":"r1Pwa_badgeMuted"}">\n                ${n.protectedDoc?"Doc Protected":"App Cache"}${null!=n.count?" &middot; "+n.count:""}\n              </span>\n            </li>`)).join("")+"</ul>",h=o.confirmingClear?'\n      <div id="r1Pwa_clearConfirm" class="r1Pwa_confirmBar">\n        <span>Clear all non-document Cache Storage entries? IndexedDB &amp; OPFS documents stay intact.</span>\n        <div class="r1Pwa_actions">\n          <button type="button" id="r1Pwa_clearYesBtn" class="r1Pwa_btn r1Pwa_btnDanger">Confirm Clear</button>\n          <button type="button" id="r1Pwa_clearNoBtn" class="r1Pwa_btn r1Pwa_btnGhost">Cancel</button>\n        </div>\n      </div>':"";t.innerHTML=`\n      <div class="r1Pwa_header">\n        <div>\n          <h2 id="r1Pwa_diagTitle" class="r1Pwa_title">iPadOS PWA Diagnostics</h2>\n          <div class="r1Pwa_subtitle">Version ${c(n)} &middot; Viewport ${c(w)}</div>\n        </div>\n        <button type="button" id="r1Pwa_closeBtn" class="r1Pwa_btn r1Pwa_btnGhost r1Pwa_btnClose" style="min-width:44px;min-height:44px;max-width:none;max-height:none;width:44px;height:44px;" aria-label="Close diagnostics">&times;</button>\n      </div>\n      <div class="r1Pwa_scroll">\n        ${function(){if(!o.statusMessage)return"";let n="r1Pwa_status";return"ok"===o.statusKind?n+=" r1Pwa_statusOk":"warn"===o.statusKind?n+=" r1Pwa_statusWarn":"err"===o.statusKind&&(n+=" r1Pwa_statusErr"),'<div id="r1Pwa_statusBox" class="'+n+'">'+c(o.statusMessage)+"</div>"}()}\n\n        <section class="r1Pwa_card" aria-label="Storage estimate">\n          <div class="r1Pwa_cardHead">\n            <h3 class="r1Pwa_cardTitle">Storage Quota &amp; Persistence</h3>\n            <span class="r1Pwa_badge ${f?"r1Pwa_badgeWarn":"r1Pwa_badgeOk"}">\n              ${f?"7-Day ITP Risk":a.persisted?"Persistent":"Standard"}\n            </span>\n          </div>\n          <div class="r1Pwa_kvGrid">\n            <div class="r1Pwa_kv">\n              <div class="r1Pwa_kvLabel">Usage</div>\n              <div id="r1Pwa_storageUsage" class="r1Pwa_kvVal">${c(l(a.usage))}</div>\n            </div>\n            <div class="r1Pwa_kv">\n              <div class="r1Pwa_kvLabel">Quota</div>\n              <div id="r1Pwa_storageQuota" class="r1Pwa_kvVal">${c(l(a.quota))}</div>\n            </div>\n            <div class="r1Pwa_kv">\n              <div class="r1Pwa_kvLabel">Used %</div>\n              <div id="r1Pwa_storagePct" class="r1Pwa_kvVal">${c(g)}</div>\n            </div>\n            <div class="r1Pwa_kv">\n              <div class="r1Pwa_kvLabel">Persisted</div>\n              <div id="r1Pwa_storagePersisted" class="r1Pwa_kvVal">${!0===a.persisted?"Yes":!1===a.persisted?"No":"Unknown"}</div>\n            </div>\n          </div>\n          <div class="r1Pwa_barTrack" aria-hidden="true">\n            <div class="r1Pwa_barFill" style="width:${c(m)};"></div>\n          </div>\n        </section>\n\n        <section class="r1Pwa_card" aria-label="Modules status">\n          <div class="r1Pwa_cardHead">\n            <h3 class="r1Pwa_cardTitle">SDSModules (${u}/${d.length} Loaded)</h3>\n            <select id="r1Pwa_modFilter" class="r1Pwa_select" aria-label="Filter modules">\n              <option value="all"${"all"===o.moduleFilter?" selected":""}>All (${d.length})</option>\n              <option value="loaded"${"loaded"===o.moduleFilter?" selected":""}>Loaded (${u})</option>\n              <option value="unloaded"${"unloaded"===o.moduleFilter?" selected":""}>Unloaded (${d.length-u})</option>\n            </select>\n          </div>\n          <ul id="r1Pwa_modList" class="r1Pwa_modList">${b}</ul>\n          <div class="r1Pwa_actions" style="margin-top:10px;">\n            <button type="button" id="r1Pwa_warmBtn" class="r1Pwa_btn r1Pwa_btnPrimary"${o.warming?" disabled":""}>\n              ${o.warming?"Warming Modules...":"Warm All Modules for Offline"}\n            </button>\n          </div>\n        </section>\n\n        <section class="r1Pwa_card" aria-label="Service Worker and caches">\n          <div class="r1Pwa_cardHead">\n            <h3 class="r1Pwa_cardTitle">Service Worker &amp; Caches</h3>\n            <span class="r1Pwa_badge ${s.controlled?"r1Pwa_badgeOk":"r1Pwa_badgeMuted"}">\n              ${s.controlled?"Controlled":"Not Controlled"}\n            </span>\n          </div>\n          <div class="r1Pwa_kvGrid">\n            <div class="r1Pwa_kv">\n              <div class="r1Pwa_kvLabel">SW State</div>\n              <div id="r1Pwa_swState" class="r1Pwa_kvVal">${c(s.supported?s.activeState:"Unsupported")}</div>\n            </div>\n            <div class="r1Pwa_kv">\n              <div class="r1Pwa_kvLabel">Registrations</div>\n              <div id="r1Pwa_swRegs" class="r1Pwa_kvVal">${s.registrations}</div>\n            </div>\n            <div class="r1Pwa_kv">\n              <div class="r1Pwa_kvLabel">Waiting Update</div>\n              <div id="r1Pwa_swWaiting" class="r1Pwa_kvVal">${s.waiting?"Yes":"No"}</div>\n            </div>\n            <div class="r1Pwa_kv">\n              <div class="r1Pwa_kvLabel">Module Manifest Ver</div>\n              <div id="r1Pwa_swVersion" class="r1Pwa_kvVal">${c(s.moduleVersion)}</div>\n            </div>\n          </div>\n          ${v}\n          <div class="r1Pwa_actions" style="margin-top:10px;">\n            <button type="button" id="r1Pwa_clearCachesBtn" class="r1Pwa_btn r1Pwa_btnDanger"${o.clearing?" disabled":""}>\n              ${o.clearing?"Clearing...":"Clear Non-Document Caches"}\n            </button>\n          </div>\n          ${h}\n        </section>\n      </div>\n      <div class="r1Pwa_footer">\n        <div class="r1Pwa_actions">\n          <button type="button" id="r1Pwa_refreshBtn" class="r1Pwa_btn">Refresh</button>\n          <button type="button" id="r1Pwa_exportBtn" class="r1Pwa_btn r1Pwa_btnGhost">Export JSON</button>\n        </div>\n        <button type="button" id="r1Pwa_doneBtn" class="r1Pwa_btn r1Pwa_btnPrimary">Done</button>\n      </div>\n    `;const P=t.querySelector("#r1Pwa_closeBtn"),x=t.querySelector("#r1Pwa_doneBtn"),y=t.querySelector("#r1Pwa_refreshBtn"),_=t.querySelector("#r1Pwa_exportBtn"),S=t.querySelector("#r1Pwa_warmBtn"),C=t.querySelector("#r1Pwa_modFilter"),B=t.querySelector("#r1Pwa_clearCachesBtn"),O=t.querySelector("#r1Pwa_clearYesBtn"),I=t.querySelector("#r1Pwa_clearNoBtn");P&&P.addEventListener("click",(()=>L())),x&&x.addEventListener("click",(()=>L())),y&&y.addEventListener("click",(()=>$())),_&&_.addEventListener("click",(()=>function(){const e={generatedAt:(new Date).toISOString(),moduleVersion:n,userAgent:navigator.userAgent||"",viewportVar:document.documentElement.style.getPropertyValue("--sds-vvh")||"",persistence:o.lastPersistence,storage:o.lastEstimate,serviceWorker:o.lastSwInfo,caches:o.lastCaches,modules:k()},t=JSON.stringify(e,null,2);return!(!window.SDSExport||"function"!=typeof window.SDSExport.download)&&window.SDSExport.download(t,"sds-pwa-diagnostics.json","application/json")}())),S&&S.addEventListener("click",(()=>D())),C&&C.addEventListener("change",(n=>{o.moduleFilter=n.target.value||"all",M()})),B&&B.addEventListener("click",(()=>{o.confirmingClear=!0,M()})),O&&O.addEventListener("click",(()=>E())),I&&I.addEventListener("click",(()=>{o.confirmingClear=!1,M()}))}function C(n){"Escape"===n.key&&o.modalOpen&&L()}function B(){return d((()=>{b(),m();let n=document.getElementById(r);if(!n){n=document.createElement("div"),n.id=r,n.setAttribute("role","dialog"),n.setAttribute("aria-modal","true"),n.setAttribute("aria-labelledby","r1Pwa_diagTitle");const e=document.createElement("div");e.id=i,n.appendChild(e),n.addEventListener("click",(e=>{e.target===n&&L()})),document.body.appendChild(n)}o.modalOpen=!0,o.confirmingClear=!1,M(),document.addEventListener("keydown",C),$().catch((()=>{}))})),!0}function L(){o.modalOpen=!1,o.confirmingClear=!1,document.removeEventListener("keydown",C);const n=document.getElementById(r);n&&n.remove()}window.__sdsR1IpadPwaFull=window.__sdsR1IpadPwa={version:n,openDiagnostics:B,closeDiagnostics:L,refreshDiagnostics:$,warmAllModules:D,clearNonDocumentCaches:E,checkPersistence:x,showItpBanner:h,dismissItpBanner:v,updateViewportVar:m,safeSpeak:w,sanitizeSpeakText:u,getState:()=>({modalOpen:o.modalOpen,bannerDismissed:o.bannerDismissed,warming:o.warming,clearing:o.clearing,lastPersistence:o.lastPersistence,lastEstimate:o.lastEstimate,lastSwInfo:o.lastSwInfo,cacheCount:o.lastCaches.length,lastUpdated:o.lastUpdated})},window.SDSBus&&"function"==typeof window.SDSBus.on&&(o.unsubs.push(window.SDSBus.on("store:persistence",P)),o.unsubs.push(window.SDSBus.on("module:loading",(()=>{o.modalOpen&&M()}))),o.unsubs.push(window.SDSBus.on("module:ready",(()=>{o.modalOpen&&M()}))),o.unsubs.push(window.SDSBus.on("module:error",(()=>{o.modalOpen&&M()})))),window.SDSCmd&&"function"==typeof window.SDSCmd.registerMany&&window.SDSCmd.registerMany([{id:"r1.pwa.diagnostics",label:"iPadOS PWA Diagnostics (Storage, Cache & Modules)",category:"PWA & System",keywords:"ipad pwa storage quota cache modules service worker diagnostics offline itp",run:()=>B()},{id:"r1.pwa.warmOffline",label:"Warm All Modules for Offline",category:"PWA & System",keywords:"offline preload warm modules cache pwa",run:()=>D()},{id:"r1.pwa.clearNonDocCaches",label:"Clear Non-Document Caches",category:"PWA & System",keywords:"clear cache storage cleanup app cache pwa",run:()=>E()},{id:"r1.pwa.checkPersistence",label:"Check Safari Storage Persistence (ITP Risk)",category:"PWA & System",keywords:"safari itp 7-day eviction persistence storage check",run:()=>x()},{id:"r1.pwa.showItpBanner",label:"Show Safari Add to Home Screen Tip",category:"PWA & System",keywords:"safari home screen tip itp banner install pwa",run:()=>{o.bannerDismissed=!1;try{window.sessionStorage.removeItem(e)}catch(n){}return h(!0)}},{id:"r1.pwa.testSafeSpeak",label:"Test Safe Speech Synthesis (iOS TTS Guard)",category:"PWA & System",keywords:"tts speech synthesis speak ios 26 webkit safe",run:()=>w("SDS PDF Studio speech check complete.",{cancel:!0})}]),d((()=>{b(),m(),window.visualViewport&&"function"==typeof window.visualViewport.addEventListener&&(window.visualViewport.addEventListener("resize",f,{passive:!0}),window.visualViewport.addEventListener("scroll",f,{passive:!0})),window.addEventListener("resize",f,{passive:!0}),window.addEventListener("orientationchange",f,{passive:!0})}))}();

window.__sdsOpenIpadShareModalFull=function(){var m=document.getElementById("sdsIpadShareModal");if(!m){m=document.createElement("div");m.id="sdsIpadShareModal";if(!window.__sdsIpadShareEsc){window.__sdsIpadShareEsc=!0;document.addEventListener("keydown",function(ev){if(ev.key==="Escape"){var el=document.getElementById("sdsIpadShareModal");if(el&&!el.classList.contains("hidden")){el.classList.add("hidden");el.remove&&el.remove();}}});}m.className="fixed inset-0 bg-slate-900/55 z-[100500] flex items-center justify-center p-4";m.innerHTML='<div role="dialog" aria-modal="true" class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden"><div class="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50"><h3 class="text-sm font-bold text-slate-900">iPadOS Share Sheet Shortcut Setup</h3><button type="button" id="sdsIpadShareClose" class="px-2 py-0.5 rounded hover:bg-slate-200 text-slate-600 font-bold text-base">&times;</button></div><div class="p-4 space-y-2.5 text-xs text-slate-700"><p class="bg-teal-50 border border-teal-200 text-teal-900 rounded-lg p-2 font-semibold">Open any PDF, DOCX, XLSX, PPTX, Image, or ZIP straight from the iPadOS Share Sheet:</p><ol class="list-decimal pl-4 space-y-1"><li>Open Apple <b>Shortcuts</b> &rarr; tap <b>+</b> &rarr; enable <b>Show in Share Sheet</b> (Files, PDFs, Images).</li><li>Add <b>Copy to Clipboard</b> (Shortcut Input) + <b>Open URLs</b> &rarr; <code class="bg-slate-100 px-1 rounded">'+location.origin+location.pathname+'?share-paste=1</code>.</li><li>In Files/Mail tap Share &rarr; <b>Open in SDS Studio</b>, then tap Paste.</li></ol><div class="flex gap-2 pt-1"><a href="shortcuts://create-shortcut" class="flex-1 text-center px-3 py-2 rounded-lg bg-indigo-600 text-white font-bold">Open Apple Shortcuts</a><button type="button" id="sdsCopyBridgeBtn" class="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold">Copy URL</button></div></div></div>';document.body.appendChild(m);m.querySelector("#sdsIpadShareClose").onclick=function(){m.classList.add("hidden")};m.onclick=function(e){if(e.target===m)m.classList.add("hidden")};m.querySelector("#sdsCopyBridgeBtn").onclick=function(){navigator.clipboard&&navigator.clipboard.writeText(location.origin+location.pathname+"?share-paste=1")};}m.classList.remove("hidden");};
;(function(){
  if(window.__sdsHideBarsInit)return;
  window.__sdsHideBarsInit=1;
  var css=
    "body.sds-bars-hidden>header,"+
    "body.sds-bars-hidden #pdfSecondaryToolbar,"+
    "body.sds-bars-hidden #s3WordDocBar,"+
    "body.sds-bars-hidden #s3WordRibbon,"+
    "body.sds-bars-hidden #s3WordFindBar,"+
    "body.sds-bars-hidden #s3WordImgToolbar,"+
    "body.sds-bars-hidden #s4TableToolbar,"+
    "body.sds-bars-hidden #s3WordStatusBar,"+
    "body.sds-bars-hidden .s5-ribbon,"+
    "body.sds-bars-hidden .s6-ribbon2,"+
    "body.sds-bars-hidden .s5-formulabar,"+
    "body.sds-bars-hidden .s7-ribbon,"+
    "body.sds-bars-hidden #s7SlidesWorkspace .s7-ribbon,"+
    "body.sds-bars-hidden #s7NotesDrawer,"+
    "body.sds-bars-hidden footer{display:none!important;}"+
    "body.sds-bars-hidden #canvasStage,"+
    "body.sds-bars-hidden #s3WordStage,"+
    "body.sds-bars-hidden #s7StageWrap{flex:1 1 auto!important;min-height:85vh!important;}"+
    "body.sds-bars-hidden #s5SheetWorkspace{top:0!important;height:100dvh!important;}"+
    "body.sds-bars-hidden #s5GridScroll{flex:1 1 auto!important;min-height:0!important;}"+
    "#sdsHideBarsBtn{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:9999;padding:4px 10px;border-radius:999px;"+
    "background:rgba(15,23,42,.9);color:#fff;font:600 11px/1 system-ui,-apple-system,sans-serif;"+
    "border:1px solid rgba(255,255,255,.22);box-shadow:0 4px 12px rgba(0,0,0,.22);cursor:pointer;}"+
    "@media(max-width:480px){#pdfSecondaryToolbar{max-height:112px;overflow-y:auto;overflow-x:auto;-webkit-overflow-scrolling:touch;}#v86UnifiedHubTriggerBtn{max-width:calc(100vw - 16px)!important;right:8px!important;left:auto!important}#pdfSecondaryToolbar{flex-wrap:wrap!important;max-width:100vw!important;overflow-x:hidden!important}#pdfSecondaryToolbar input{max-width:100px!important;min-width:50px!important}#pdfSearchClearBtn,#pdfSearchGoBtn,#collapseSidebarBtn{min-width:26px!important;padding:2px 5px!important;flex-shrink:1!important}#sdsGbModeBadge{max-width:92px!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;font-size:10px!important;padding:2px 6px!important;}header{max-width:100vw!important;overflow-x:hidden!important;}}@media(max-width:768px){#s7SlidesWorkspace .s7-ribbon{flex-wrap:nowrap!important;overflow-x:auto!important;-webkit-overflow-scrolling:touch!important;}#s5StatusAgg{display:none!important;}.s6-ribbon2{flex-wrap:nowrap!important;overflow-x:auto!important;max-height:42px!important;}#s3WordDocBar>div{flex-wrap:nowrap!important;flex-shrink:0!important;}}#s3WordStage{width:100%!important;box-sizing:border-box!important;}#s3WordPaper{margin:0 auto!important;max-width:100%!important;box-sizing:border-box!important;}#s7NotesInput{box-sizing:border-box!important;max-width:100%!important;}@media print{#r1Word_openBtn,#sdsBloatBanner,#sdsHideBarsBtn,.s5-ribbon,.s6-ribbon2,.s5-formulabar,.s5-footer,#s5SheetTabs,body.s7-slides-mode #s7SlidesWorkspace .s7-ribbon,body.s7-slides-mode .s7-ribbon,#s7SlidesWorkspace .s7-ribbon,.s7-ribbon,body.s7-slides-mode #s7SlidesWorkspace .s7-rail,.s7-rail,#s7RailList,#s7NotesDrawer{display:none!important;}#s3WordEditor,#s3WordPaper{max-width:100%!important;width:auto!important;padding:0!important;margin:0!important;box-shadow:none!important;}body.s5-sheet-mode #s5SheetWorkspace,body.s7-slides-mode #s7SlidesWorkspace{display:block!important;position:static!important;overflow:visible!important;height:auto!important;}}";
  function mount(){
    if(document.getElementById("sdsHideBarsBtn"))return;
    var st=document.createElement("style");st.id="sdsHideBarsCss";st.textContent=css;
    document.head.appendChild(st);
    var btn=document.createElement("button");
    btn.id="sdsHideBarsBtn";btn.type="button";btn.textContent="Hide Bars";
    btn.setAttribute("aria-pressed","false");
    btn.setAttribute("aria-label","Toggle toolbars for Split View reading space");
    function toggle(force){
      var hidden=(typeof force==="boolean")?force:!document.body.classList.contains("sds-bars-hidden");
      document.body.classList.toggle("sds-bars-hidden",hidden);
      btn.textContent=hidden?"Show Bars":"Hide Bars";
      btn.setAttribute("aria-pressed",String(hidden));
      return hidden;
    }
    btn.addEventListener("click",function(){toggle();});
    window.__sdsToggleHideBars=toggle;
    document.addEventListener("keydown",function(e){
      if(e.altKey&&String(e.key||"").toLowerCase()==="h"){e.preventDefault();toggle();}
    });
    document.body.appendChild(btn);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);
  else mount();
})();

;(function(){if(window.__sdsSwBannerInit)return;window.__sdsSwBannerInit=1;if(navigator.serviceWorker&&"function"==typeof navigator.serviceWorker.addEventListener){var i=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener("controllerchange",(function(){if(i){if(!document.getElementById("sdsSwUpdateBanner")){var e=document.createElement("div");e.id="sdsSwUpdateBanner",e.setAttribute("role","status"),e.style.cssText="position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:99995;background:#0f172a;color:#f8fafc;padding:8px 14px;border-radius:12px;display:flex;align-items:center;gap:12px;font-size:13px;box-shadow:0 12px 28px rgba(15,23,42,0.4);",e.innerHTML='<span>New update ready</span><button type="button" id="sdsSwReloadBtn" style="min-height:44px;min-width:44px;padding:0 14px;border-radius:8px;border:none;background:#10b981;color:#fff;font-weight:700;cursor:pointer;touch-action:manipulation;">Reload</button><button type="button" id="sdsSwDismissBtn" aria-label="Dismiss update" style="min-height:44px;min-width:44px;border-radius:8px;border:1px solid #475569;background:transparent;color:#cbd5e1;font-size:18px;cursor:pointer;touch-action:manipulation;">&times;</button>',document.body.appendChild(e),e.querySelector("#sdsSwReloadBtn").onclick=function(){window.location.reload()},e.querySelector("#sdsSwDismissBtn").onclick=function(t){t.preventDefault(),t.stopPropagation(),e.remove()}}}else i=!0}))}if("caches"in window){var o=function(){if(!1!==navigator.onLine){var e=["./modules/sds-native-editor.js","./modules/ipad-pwa-diag.js","./modules/sds-bigpdf-engine.js","./modules/word-studio.js","./modules/sheet-studio.js","./modules/slide-studio.js","./modules/sds-ime-transliterate.js","./modules/opt-v964-pdf-form-redact-pause-hardening.js"];caches.open("sds-pdf-studio-modules-v9.83").then((function(t){e.forEach((function(e){t.match(e).then((function(n){n||fetch(e).then((function(n){n&&n.ok&&t.put(e,n)})).catch((function(){}))})).catch((function(){}))}))})).catch((function(){}))}},a=function(){setTimeout((function(){"function"==typeof requestIdleCallback?requestIdleCallback(o,{timeout:4e3}):o()}),3e3)};"complete"===document.readyState?a():window.addEventListener("load",a,{once:!0})}})();

;(function(){
  if(window.__sdsDomShieldActive)return;
  window.__sdsDomShieldActive=true;
  var DP_URL="https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.2.4/purify.min.js";
  var DP_SRI="sha384-eEu5CTj3qGvu9PdJuS+YlkNi7d2XxQROAFYOr59zgObtlcux1ae1Il3u7jvdCSWu";
  function kickDp(){
    if(window.__sdsDpKick||typeof document==="undefined"||!navigator.onLine)return;
    window.__sdsDpKick=1;
    try{var s=document.createElement("script");s.src=DP_URL;s.integrity=DP_SRI;s.crossOrigin="anonymous";s.async=!0;document.head.appendChild(s)}catch(_){}
  }
  var BAD_SCHEME=/^(?:javascript:|vbscript:|data:text\/html|data:text\/javascript|data:text\/xml|data:image\/svg|data:application\/)/i;function normCss(x){return String(x||"").replace(/\/\*[\s\S]*?\*\//g,"").replace(/\\([0-9a-f]{1,6})\s?/gi,function(_,h){try{return String.fromCodePoint(parseInt(h,16))}catch(_){return""}}).replace(/[\x00-\x20\ufffd]+/g,"").toLowerCase();}var BAD_CSS=/(?:javascript:|vbscript:|expression\s*\(|@import|behavior\s*:|-moz-binding|data:(?:text\/html|text\/javascript|text\/xml|image\/svg|application\/))/i;
  var DANGEROUS_HINT=/<\s*(?:script|iframe|object|embed|base|foreignobject|math|annotation-xml|mglyph|malignmark|meta|link|template|animate|set|animatetransform|animatemotion)\b|\b(?:srcdoc|formaction|xlink:href|[a-z]+:href|style|ping|on[a-z]+)\s*=|(?:javascript|vbscript)\s*:|expression\s*\(|\/\*|@import|behavior\s*:|-moz-binding|\\[0-9a-f]|data\s*:\s*(?:text\/html|text\/javascript|text\/xml|image\/svg|application\/)|\b(?:name|id)\s*=|&#[\da-fx]+;|&[a-z]+;/i;
  var BAD_ATTRS={"formaction":1,"srcdoc":1,"xlink:href":1,"ping":1};
  var BAD_ONCLICK=/\b(?:alert|confirm|prompt|eval|Function|fetch|XMLHttpRequest|sendBeacon|import|atob|fromCharCode|constructor|__proto__|prototype|cookie|localStorage|sessionStorage|location|open)\b|javascript:/i;
  var CLOBBER_NAMES={"cookie":1,"domain":1,"location":1,"document":1,"window":1,"body":1,"head":1,"forms":1,"createelement":1,"getelementbyid":1,"documentelement":1,"implementation":1,"defaultview":1,"queryselector":1,"write":1,"writeln":1};
  function scrubNodeTree(root){
    root.querySelectorAll("script,object,embed,base,foreignobject,annotation-xml,mglyph,malignmark").forEach(function(n){n.remove()});root.querySelectorAll("math style,math script,math iframe,math svg").forEach(function(n){n.remove()});root.querySelectorAll("animate,set,animatetransform,animatemotion").forEach(function(n){var an=String(n.getAttribute("attributeName")||"").replace(/[\x00-\x20\ufffd]+/g,"").toLowerCase();var av=String((n.getAttribute("values")||"")+(n.getAttribute("to")||"")+(n.getAttribute("from")||"")+(n.getAttribute("by")||"")).replace(/[\x00-\x20\ufffd]+/g,"").toLowerCase();if(/^on|href|src|action|data|style|formaction|srcdoc|ping/.test(an)||/(?:javascript:|vbscript:|data:|expression\s*\(|@import)/.test(av))n.remove();});
    root.querySelectorAll("iframe").forEach(function(n){
      var sd=n.getAttribute("srcdoc"),sr=String(n.getAttribute("src")||"").replace(/[\x00-\x20\ufffd]+/g,"");
      if(sd!==null||BAD_SCHEME.test(sr))n.remove();
    });
    root.querySelectorAll("*").forEach(function(el){
      for(var i=el.attributes.length-1;i>=0;i--){
        var a=el.attributes[i],k=a.name.toLowerCase(),v=String(a.value||"").replace(/[\x00-\x20\ufffd]+/g,"").toLowerCase();
        if(BAD_ATTRS[k]||/:href$/.test(k)||(k.indexOf("on")===0&&(k!=="onclick"||BAD_ONCLICK.test(a.value)))||(k==="style"&&BAD_CSS.test(normCss(a.value)))||((k==="name"||k==="id")&&CLOBBER_NAMES[v])||((k==="href"||k==="src"||k==="action"||k==="poster"||k==="data"||k==="ping")&&BAD_SCHEME.test(v)))el.removeAttribute(a.name);
      }
    });
  }
  window.__sdsSanitizeHtml=function(h,strict){
    if(!h)return"";
    var raw=String(h);
    kickDp();
    if(strict&&window.DOMPurify&&typeof window.DOMPurify.sanitize==="function"){
      return window.DOMPurify.sanitize(raw,{FORBID_TAGS:["script","iframe","object","embed","svg","math","style","link","meta","base","form"],FORBID_ATTR:["formaction","action","srcdoc","xlink:href","ping"]});
    }
    if(!strict&&!DANGEROUS_HINT.test(raw))return raw;
    try{
      var d=(new DOMParser).parseFromString(raw,"text/html");
      if(strict){
        d.querySelectorAll("script,iframe,object,embed,svg,math,style,link,meta,base,form,template,noscript").forEach(function(n){n.remove()});
        d.querySelectorAll("*").forEach(function(el){
          for(var i=el.attributes.length-1;i>=0;i--){
            var a=el.attributes[i],k=a.name.toLowerCase(),v=String(a.value||"").replace(/[\x00-\x20\ufffd]+/g,"").toLowerCase();
            if(k.indexOf("on")===0||k==="formaction"||k==="action"||k==="srcdoc"||k==="xlink:href"||k==="ping"||/:href$/.test(k)||(k==="style"&&BAD_CSS.test(normCss(a.value)))||((k==="name"||k==="id")&&CLOBBER_NAMES[v])||((k==="href"||k==="src"||k==="poster"||k==="data")&&BAD_SCHEME.test(v)))el.removeAttribute(a.name);
          }
        });
      }else{
        scrubNodeTree(d.body);
      }
      return d.body.innerHTML;
    }catch(_){
      var t=document.createElement("div");t.textContent=raw;return t.innerHTML;
    }
  };
  var SKIP_TAGS={"STYLE":1,"SCRIPT":1,"TEXTAREA":1,"TITLE":1,"NOSCRIPT":1,"XMP":1};
  var ihDesc=Object.getOwnPropertyDescriptor(Element.prototype,"innerHTML");
  if(ihDesc&&ihDesc.set&&ihDesc.configurable){
    Object.defineProperty(Element.prototype,"innerHTML",{
      configurable:true,enumerable:ihDesc.enumerable,get:ihDesc.get,
      set:function(v){
        if(this&&SKIP_TAGS[this.tagName])return ihDesc.set.call(this,v);
        var s=v==null?"":String(v);
        return ihDesc.set.call(this,DANGEROUS_HINT.test(s)?window.__sdsSanitizeHtml(s,false):s);
      }
    });
  }
  var ohDesc=Object.getOwnPropertyDescriptor(Element.prototype,"outerHTML");
  if(ohDesc&&ohDesc.set&&ohDesc.configurable){
    Object.defineProperty(Element.prototype,"outerHTML",{
      configurable:true,enumerable:ohDesc.enumerable,get:ohDesc.get,
      set:function(v){
        if(this&&SKIP_TAGS[this.tagName])return ohDesc.set.call(this,v);
        var s=v==null?"":String(v);
        return ohDesc.set.call(this,DANGEROUS_HINT.test(s)?window.__sdsSanitizeHtml(s,false):s);
      }
    });
  }
  var origIah=Element.prototype.insertAdjacentHTML;
  if(typeof origIah==="function"){
    Element.prototype.insertAdjacentHTML=function(pos,v){
      var s=v==null?"":String(v);
      return origIah.call(this,pos,DANGEROUS_HINT.test(s)?window.__sdsSanitizeHtml(s,false):s);
    };
  }
  var origSa=Element.prototype.setAttribute;
  if(typeof origSa==="function"){
    var _origSANS=Element.prototype.setAttributeNS;if(typeof _origSANS==="function"){Element.prototype.setAttributeNS=function(ns,n,val){var k=String(n||"").toLowerCase(),v=String(val||"").replace(/[\x00-\x20\ufffd]+/g,"").toLowerCase();if(BAD_ATTRS[k]||/:href$/.test(k)||(k.indexOf("on")===0&&(k!=="onclick"||BAD_ONCLICK.test(String(val||""))))||(k==="style"&&BAD_CSS.test(normCss(val)))||((k==="name"||k==="id")&&CLOBBER_NAMES[v])||((k==="href"||k==="src"||k==="action"||k==="poster"||k==="data"||k==="ping")&&BAD_SCHEME.test(v)))return;return _origSANS.call(this,ns,n,val);};}
  Element.prototype.setAttribute=function(name,val){
      var k=String(name||"").toLowerCase(),v=String(val==null?"":val).replace(/[\x00-\x20\ufffd]+/g,"").toLowerCase();
      if(BAD_ATTRS[k]||/:href$/.test(k)||(k.indexOf("on")===0&&(k!=="onclick"||BAD_ONCLICK.test(String(val||""))))||(k==="style"&&BAD_CSS.test(normCss(val)))||((k==="name"||k==="id")&&CLOBBER_NAMES[v])||((k==="href"||k==="src"||k==="action"||k==="poster"||k==="data"||k==="ping")&&BAD_SCHEME.test(v)))return;
      return origSa.call(this,name,val);
    };
  }
  if(typeof ShadowRoot!=="undefined"){
    var srDesc=Object.getOwnPropertyDescriptor(ShadowRoot.prototype,"innerHTML");
    if(srDesc&&srDesc.set&&srDesc.configurable){
      Object.defineProperty(ShadowRoot.prototype,"innerHTML",{
        configurable:true,enumerable:srDesc.enumerable,get:srDesc.get,
        set:function(v){var s=v==null?"":String(v);return srDesc.set.call(this,DANGEROUS_HINT.test(s)?window.__sdsSanitizeHtml(s,false):s);}
      });
    }
  }
  if(typeof Range!=="undefined"&&typeof Range.prototype.createContextualFragment==="function"){
    var origCcf=Range.prototype.createContextualFragment;
    Range.prototype.createContextualFragment=function(v){
      var s=v==null?"":String(v);
      return origCcf.call(this,DANGEROUS_HINT.test(s)?window.__sdsSanitizeHtml(s,false):s);
    };
  }
})();

/* SDS Document Scanner & 4-Corner Perspective Cropper Bridge (Zero Cold-Boot Cost) */
(function(){
  if (window.__sdsDocScannerBridgeWired) return;
  window.__sdsDocScannerBridgeWired = true;
  var _loadP = null;
  function loadScanner() {
    if (window.SDSDocScanner) return Promise.resolve(window.SDSDocScanner);
    if (_loadP) return _loadP;
    _loadP = new Promise(function(resolve, reject) {
      var sc = document.createElement("script");
      sc.src = "./modules/sds-doc-scanner.js?v=v9.83";
      sc.onload = function() { resolve(window.SDSDocScanner); };
      sc.onerror = function() { _loadP = null; reject(new Error("Failed to load sds-doc-scanner.js")); };
      document.head.appendChild(sc);
    });
    return _loadP;
  }
  window.__sdsOpenDocScanner = function(files) {
    return loadScanner().then(function(api) {
      if (!api) return;
      if (files && files.length) api.openWithFiles(files);
      else api.open();
    });
  };
  function isImageFile(f) {
    if (!f) return false;
    if (f.type && f.type.indexOf("image/") === 0) return true;
    return /\.(jpe?g|png|webp|bmp|gif|avif)$/i.test(f.name || "");
  }
  function interceptFileInput(inp) {
    if (!inp || inp.__sdsScanIntercepted) return;
    inp.__sdsScanIntercepted = true;
    inp.addEventListener("change", function(ev) {
      if (window.__sdsBypassScanIntercept) return;
      var files = inp.files ? Array.from(inp.files) : [];
      if (!files.length) return;
      var imgs = files.filter(isImageFile);
      if (!imgs.length) return;
      var others = files.filter(function(f) { return !isImageFile(f); });
      ev.stopImmediatePropagation();
      ev.preventDefault();
      try { inp.value = ""; } catch (_) {}
      if (others.length && window.__studioBridge && typeof window.__studioBridge.addUploadedPdfFiles === "function") {
        window.__studioBridge.addUploadedPdfFiles(others, true);
      }
      window.__sdsOpenDocScanner(imgs);
    }, true);
  }
  function wireUi() {
    interceptFileInput(document.getElementById("pdfFileInput"));
    interceptFileInput(document.getElementById("s1PhotoPickerInput"));
    // Drag-and-drop image interception
    if (!window.__sdsDropScanIntercepted) {
      window.__sdsDropScanIntercepted = true;
      window.addEventListener("drop", function(ev) {
        if (window.__sdsBypassScanIntercept) return;
        var dt = ev.dataTransfer;
        var files = dt && dt.files ? Array.from(dt.files) : [];
        if (!files.length) return;
        var imgs = files.filter(isImageFile);
        if (!imgs.length) return;
        var others = files.filter(function(f) { return !isImageFile(f); });
        ev.stopImmediatePropagation();
        ev.preventDefault();
        if (others.length && window.__studioBridge && typeof window.__studioBridge.addUploadedPdfFiles === "function") {
          window.__studioBridge.addUploadedPdfFiles(others, true);
        }
        window.__sdsOpenDocScanner(imgs);
      }, true);
    }
    // Top header compact Scan button right after Upload Photos
    var photosBtn = document.getElementById("uploadPhotosTopBtn");
    if (photosBtn && !document.getElementById("sdsDocScannerBtn")) {
      var btn = document.createElement("button");
      btn.id = "sdsDocScannerBtn";
      btn.type = "button";
      btn.setAttribute("aria-label", "Scan & 4-Corner Crop");
      btn.title = "iPad-style Document Scanner & 4-Corner Perspective Crop";
      btn.className = "sds-hdr-pill bg-sky-600 hover:bg-sky-700 text-white";
      btn.innerHTML = '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><polygon points="7 8 17 6 18 17 6 18" opacity="0.85"/></svg><span>Scan</span>';
      btn.addEventListener("click", function() { window.__sdsOpenDocScanner(); });
      photosBtn.insertAdjacentElement("afterend", btn);
    }
    // Empty quick-strip button
    var qs = document.getElementById("s2EmptyQuickStrip");
    if (qs && !document.getElementById("s2EmptyScanBtn")) {
      var qbtn = document.createElement("button");
      qbtn.id = "s2EmptyScanBtn";
      qbtn.type = "button";
      qbtn.className = "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold shadow-sm";
      qbtn.textContent = "⬚ Scan / 4-Corner Crop";
      qbtn.addEventListener("click", function() { window.__sdsOpenDocScanner(); });
      qs.appendChild(qbtn);
    }
    // Command Palette registration
    if (window.SDSCmdBus && typeof window.SDSCmdBus.register === "function") {
      try {
        window.SDSCmdBus.register({
          id: "sds.scan.perspectiveCrop",
          label: "Scan Document / 4-Corner Perspective Crop",
          category: "Scan & Images",
          keywords: "scan camera crop corner perspective dewarp angle ipad photo image",
          run: function() { return window.__sdsOpenDocScanner(); }
        });
      } catch (_) {}
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wireUi, { once: true });
  else wireUi();
  setTimeout(wireUi, 600);
})();
;(function(){const M={s3ModePdfBtn:"pdf",s3ModeWordBtn:"word",s5ModeSheetBtn:"sheet",s7ModeSlidesBtn:"slides"},W={pdf:"pdfMainWorkspace",word:"s3WordWorkspace",sheet:"s5SheetWorkspace",slides:"s7SlidesWorkspace"},C={word:"s3-word-mode",sheet:"s5-sheet-mode",slides:"s7-slides-mode"};function a(m){Object.values(C).forEach(c=>document.body.classList.remove(c));C[m]&&document.body.classList.add(C[m]);Object.entries(W).forEach(([k,id])=>{const e=document.getElementById(id);e&&e.classList.toggle("hidden",k!==m)});Object.entries(M).forEach(([b,k])=>{const e=document.getElementById(b);e&&e.setAttribute("aria-pressed",k===m?"true":"false")})}window.__sdsApplyStudioMode=a;document.addEventListener("click",e=>{const b=e.target&&e.target.closest&&e.target.closest("#s3ModePdfBtn,#s3ModeWordBtn,#s5ModeSheetBtn,#s7ModeSlidesBtn");if(!b)return;const m=M[b.id];m&&(a(m),setTimeout(()=>a(m),120))},true)})();
;(function(){
  if(window.__sdsV983HardeningLoaded)return;
  window.__sdsV983HardeningLoaded=true;window.__sdsBool=function(v){return typeof v==="string"?(v.trim().toLowerCase()!=="false"&&v.trim()!=="0"&&v.trim()!==""):!!v;};
  // BS09: OffscreenCanvas fallback guard & COOP/COEP crossOriginIsolated check
  window.__sdsCrossOriginIsolationStatus=function(){
    var coi=!!(typeof self!=="undefined"&&self.crossOriginIsolated);
    return {crossOriginIsolated:coi,sharedArrayBuffer:typeof SharedArrayBuffer!=="undefined",offscreenCanvas:typeof OffscreenCanvas!=="undefined",oauthPopupSafe:!coi};
  };
  window.__sdsCreateWorkCanvas=function(w,h){
    var W=Math.max(1,Math.min(4096,Math.round(w||1))),H=Math.max(1,Math.min(4096,Math.round(h||1)));
    try{
      if(typeof OffscreenCanvas!=="undefined"){
        var oc=new OffscreenCanvas(W,H);
        if(oc.getContext&&oc.getContext("2d"))return oc;
      }
    }catch(_e){}
    var c=document.createElement("canvas");c.width=W;c.height=H;return c;
  };
  // R10/R24: In-app PDF Password Modal (replaces native window.prompt)
  window.__sdsAskPdfPassword=function(msg,cb){
    var id="sdsPdfPwdModal";
    var ex=document.getElementById(id);if(ex)ex.remove();
    var ov=document.createElement("div");ov.id=id;
    ov.style.cssText="position:fixed;inset:0;z-index:100020;background:rgba(15,23,42,.72);display:flex;align-items:center;justify-content:center;padding:16px;";
    var box=document.createElement("div");
    box.style.cssText="background:#fff;color:#0f172a;border-radius:12px;max-width:380px;width:100%;padding:18px;box-shadow:0 20px 45px rgba(0,0,0,.35);font-family:system-ui,sans-serif;";
    var h=document.createElement("div");h.textContent=msg||"Enter PDF Password";h.style.cssText="font-weight:700;font-size:14px;margin-bottom:10px;";
    var inp=document.createElement("input");inp.type="password";inp.placeholder="Password";inp.style.cssText="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font-size:16px;margin-bottom:12px;";
    var row=document.createElement("div");row.style.cssText="display:flex;gap:8px;justify-content:flex-end;";
    var cBtn=document.createElement("button");cBtn.type="button";cBtn.textContent="Cancel";cBtn.style.cssText="padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;cursor:pointer;";
    var okBtn=document.createElement("button");okBtn.type="button";okBtn.textContent="Unlock";okBtn.style.cssText="padding:8px 14px;border-radius:8px;border:0;background:#2563eb;color:#fff;font-weight:600;cursor:pointer;";
    cBtn.onclick=function(){ov.remove();if(cb)cb(null);};
    okBtn.onclick=function(){var v=inp.value;ov.remove();if(cb)cb(v);};
    inp.onkeydown=function(ev){if(ev.key==="Enter")okBtn.click();else if(ev.key==="Escape")cBtn.click();};
    row.appendChild(cBtn);row.appendChild(okBtn);box.appendChild(h);box.appendChild(inp);box.appendChild(row);ov.appendChild(box);document.body.appendChild(ov);
    setTimeout(function(){try{inp.focus();}catch(_e){}},20);
  };
  // R11: Lazy-load Dark Mode module (0 B cold-boot)
  function loadC29Polish(){if(window.__sdsC29PolishLoaded||document.getElementById("sdsC29PolishScript"))return;var s=document.createElement("script");s.id="sdsC29PolishScript";s.src="./modules/sds-c29-polish.js?v=v9.83";s.defer=true;(document.head||document.documentElement).appendChild(s);}
  function loadDarkMode(){
    if(window.__sdsDarkModeLoaded||document.getElementById("sdsDarkModeScript"))return;
    var s=document.createElement("script");s.id="sdsDarkModeScript";s.src="./modules/sds-dark-mode.js?v=v9.83";s.defer=true;
    (document.head||document.documentElement).appendChild(s);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){loadDarkMode();loadC29Polish();},{once:true});
  else loadDarkMode();loadC29Polish();
})();

;(function(){if(window.__sdsBackGuardActive)return;window.__sdsBackGuardActive=true;try{if(history&&typeof history.pushState==="function"){window.addEventListener("popstate",function(){var openModals=document.querySelectorAll("[role=dialog]:not(.hidden),.modal:not(.hidden)");if(openModals&&openModals.length){openModals.forEach(function(m){m.classList.add("hidden");});try{history.pushState({sdsGuard:1},"");}catch(_e){}}});}}catch(_e){}})();
