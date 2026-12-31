!function(){"use strict";if(window.SDSModeHost)return;const e="sds_studio_mode",t={Standard:[],Engineer:["Calc","Circuit","CAD","Signals","Dev","Labs"],Business:["Money","CRM","Stock","People","Tax","Board"],Project:["Hub","Script","Board","Studio","Assets","Publish"]},o={Engineer:{bg:"#eff6ff",border:"#bfdbfe",text:"#1d4ed8",badge:"#2563eb"},Business:{bg:"#ecfdf5",border:"#a7f3d0",text:"#047857",badge:"#059669"},Project:{bg:"#faf5ff",border:"#e9d5ff",text:"#7e22ce",badge:"#9333ea"},Standard:{bg:"#eef2ff",border:"#c7d2fe",text:"#4338ca",badge:"#4f46e5"}},n={"Engineer:Calc":["eng-core-ee","eng-systems","eng-frontier","auto-v944-eng-control-fea","opt-v945-v943audit-render-ux","auto-v945-eng-thermo-fluids","opt-v946-whitebox-v944-audit","auto-v948-eng-chem-stoich-kinetics","coord-v949-frontier-engines"],"Engineer:Circuit":["eng-core-ee","eng-systems","eng-specialists","eng-frontier","coord-v944-pro-engines"],"Engineer:CAD":["eng-core-ee","eng-systems","eng-specialists","eng-frontier","auto-v943-domain-engines","auto-v946-eng-geo-optics"],"Engineer:Signals":["eng-systems","eng-specialists","eng-frontier","auto-v942-power-utils","auto-v944-eng-control-fea","auto-v947-eng-dsp-rf-antenna"],"Engineer:Dev":["eng-core-ee","eng-systems","eng-specialists","eng-frontier","heavy-bigdata-sql","opt-v942-resilience-ux","opt-v944-office-mega-harden","opt-v945-a11y-mobile-workflows","opt-v946-whitebox-v944-audit","opt-v946-export-print-worker-ux","auto-v946-std-regex-regexdiff"],"Engineer:Labs":["eng-systems","eng-specialists","eng-frontier","auto-v945-eng-thermo-fluids","auto-v946-eng-geo-optics","auto-v947-eng-dsp-rf-antenna","opt-v949-whitebox-v945-audit","opt-v950-whitebox-v946-audit","auto-v948-eng-chem-stoich-kinetics","opt-v951-whitebox-v947-audit","auto-v949-eng-biz-reliability-risk","opt-v952-whitebox-v948-audit"],"Business:Money":["biz-money-ops","auto-v943-domain-engines","opt-v943-v942audit-ux","coord-v944-pro-engines","opt-v945-v943audit-render-ux","auto-v946-biz-proj-pricing","coord-v949-frontier-engines","auto-v949-eng-biz-reliability-risk"],"Business:CRM":["biz-money-ops","auto-v946-biz-proj-pricing"],"Business:Stock":["biz-money-ops","auto-v945-biz-proj-analytics","auto-v948-biz-proj-supply-gantt"],"Business:People":["biz-payroll-2026","biz-money-ops","auto-v947-biz-proj-legal-hr"],"Business:Tax":["biz-payroll-2026","biz-tax-captable","auto-v942-power-utils","auto-v945-biz-proj-analytics","auto-v947-biz-proj-legal-hr"],"Business:Board":["biz-tax-captable","biz-money-ops","heavy-bigdata-sql","heavy-creative-pack","auto-v944-biz-proj-ops","opt-v946-whitebox-v944-audit","auto-v947-biz-proj-legal-hr","opt-v949-whitebox-v945-audit","opt-v950-whitebox-v946-audit","auto-v948-biz-proj-supply-gantt","opt-v951-whitebox-v947-audit","auto-v949-eng-biz-reliability-risk","opt-v952-whitebox-v948-audit"],"Project:Hub":["proj-script-prompter","coord-v944-pro-engines","auto-v948-biz-proj-supply-gantt"],"Project:Script":["proj-script-prompter"],"Project:Board":["proj-studio-media","heavy-creative-pack","auto-v946-biz-proj-pricing","auto-v948-biz-proj-supply-gantt"],"Project:Studio":["proj-studio-media","auto-v942-power-utils","auto-v943-domain-engines","opt-v943-v942audit-ux","coord-v949-frontier-engines"],"Project:Assets":["proj-pack-rights","heavy-creative-pack","opt-v945-v943audit-render-ux","auto-v945-biz-proj-analytics"],"Project:Publish":["proj-pack-rights","proj-studio-media","auto-v944-biz-proj-ops","auto-v947-biz-proj-legal-hr"],"Standard:PDF":["heavy-creative-pack","auto-v942-power-utils","opt-v942-resilience-ux","auto-v943-domain-engines","opt-v943-v942audit-ux","coord-v944-pro-engines","opt-v944-pdf-engine-ux","opt-v944-office-mega-harden","auto-v944-std-pdf-automation","opt-v945-v943audit-render-ux","opt-v945-a11y-mobile-workflows","auto-v945-std-crypto-tables","opt-v946-whitebox-v944-audit","opt-v946-export-print-worker-ux","opt-v947-ocr-scan-pipeline-ux","opt-v947-forms-annot-sync-ux","auto-v946-std-regex-regexdiff","opt-v948-pwa-offline-sync-ux","auto-v947-std-qr-barcode-vector","opt-v949-whitebox-v945-audit","opt-v949-touch-gesture-perf-ux","opt-v950-whitebox-v946-audit","opt-v950-search-compare-ux","auto-v948-std-markdown-epub-pack","opt-v951-whitebox-v947-audit","opt-v951-batch-memory-recovery-ux","coord-v949-frontier-engines","auto-v949-std-diagnostics-pdf-audit","opt-v952-whitebox-v948-audit","opt-v952-hostile-corpus-security-audit"],"Standard:Sheets":["heavy-bigdata-sql","opt-v944-office-mega-harden","auto-v945-std-crypto-tables","opt-v948-tables-charts-export-ux"],"Standard:Slides":["heavy-creative-pack","opt-v944-office-mega-harden"]},a=new Map,s=new Map;let i="Standard",d="",r="";function c(e){const t=document.getElementById("toast");t&&(t.textContent=String(e||""),t.classList.remove("opacity-0","pointer-events-none"),clearTimeout(window.__sdsModeToastT),window.__sdsModeToastT=setTimeout((()=>t.classList.add("opacity-0","pointer-events-none")),2400))}const l={registerChunk(e,t){e&&e.id&&a.set(e.id,{meta:e,api:t})},registerModuleMeta(e){e&&e.id&&!a.has(e.id)&&a.set(e.id,{meta:e,api:null})},registerPack(e){e&&e.id&&s.set(e.id,e)},registerTool(e,t){if("string"==typeof e&&t){const o=a.get(e)||{meta:t.meta||{id:e},api:t};o.api=t,a.set(e,o)}else e&&e.id&&s.set(e.id,e)},showToast:c,toast:c,scheduleBlobRevoke:function(e,t){const o=Math.max(45e3,Number(t)||45e3);return setTimeout((()=>{try{"undefined"!=typeof URL&&URL.revokeObjectURL&&URL.revokeObjectURL(e)}catch(e){}}),o)},getState:()=>({mode:i,tab:d,packId:r}),on:(e,t)=>window.SDSBus?window.SDSBus.on(e,t):()=>{},emit(e,t){window.SDSBus&&window.SDSBus.emit(e,t)}};function p(e){const t=window.__SDS_MODE_CHUNKS&&window.__SDS_MODE_CHUNKS[e];if(!t)return null;if(a.has(e)&&a.get(e).api)return a.get(e);let o=null;"function"==typeof t.registerModule&&(o=t.registerModule(l));const n=o&&o.meta||t.meta||{id:e,packs:[]},i={meta:n,api:o||t,raw:t};return a.set(e,i),Array.isArray(n.packs)&&n.packs.forEach((n=>{if(!n||!n.id)return;const a=s.get(n.id)||{};s.set(n.id,Object.assign({},n,a,{moduleId:e,api:o||t,mount:a.mount||o&&o.mount||t.mount}))})),i}function u(){let e=document.getElementById("sdsModeWorkbenchOverlay");if(e)return e;e=document.createElement("div"),e.id="sdsModeWorkbenchOverlay",e.className="hidden fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-2 sm:p-4",e.style.cssText="height:var(--sds-vvh,100dvh);",e.setAttribute("role","dialog"),e.setAttribute("aria-modal","true"),e.setAttribute("aria-label","Studio Mode Workbench");const t=document.createElement("div");t.className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl flex flex-col overflow-hidden",t.style.cssText="max-height:calc(var(--sds-vvh,100dvh) - 24px);";const o=document.createElement("div");o.className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0 bg-slate-50";const n=document.createElement("div");n.className="flex items-center gap-2 min-w-0";const a=document.createElement("span");a.id="sdsModeWbBadge",a.className="px-2 py-0.5 rounded-full text-[11px] font-bold text-white shrink-0";const s=document.createElement("h2");s.id="sdsModeWbTitle",s.className="text-sm font-bold text-slate-900 truncate",n.appendChild(a),n.appendChild(s);const i=document.createElement("div");i.className="flex items-center gap-1.5 shrink-0";const d=document.createElement("button");d.id="sdsModeWbSelfTestBtn",d.type="button",d.className="min-h-[40px] px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer",d.textContent="Self-Test",d.addEventListener("click",m);const r=document.createElement("button");r.id="sdsModeWbCloseBtn",r.type="button",r.setAttribute("aria-label","Close Workbench"),r.className="min-w-[44px] min-h-[44px] px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 text-sm font-bold text-slate-700 cursor-pointer",r.textContent="×",r.addEventListener("click",y),i.appendChild(d),i.appendChild(r),o.appendChild(n),o.appendChild(i);const c=document.createElement("div");c.id="sdsModeWbPackBar",c.className="px-3 py-2 border-b border-slate-200 bg-white flex items-center gap-1.5 overflow-x-auto shrink-0";const l=document.createElement("div");return l.id="sdsModeWbBody",l.className="p-4 overflow-y-auto flex-1 bg-slate-50/60 text-slate-800 text-sm",t.appendChild(o),t.appendChild(c),t.appendChild(l),e.appendChild(t),e.addEventListener("click",(t=>{t.target===e&&y()})),document.body.appendChild(e),e}async function m(){const e=s.get(r),t=e?a.get(e.moduleId):null,o=t&&t.api&&t.api.runSelfTest||t&&t.raw&&t.raw.runSelfTest;if("function"==typeof o)try{const t=await o();c(`${t.module||e.moduleId}: ${t.passed}/${t.total} self-tests ${t.ok?"PASS":"FAIL"}`);const n=document.getElementById("sdsModeWbSelfTestBtn");n&&(n.textContent=t.ok?`PASS (${t.passed}/${t.total})`:"FAIL",setTimeout((()=>{n.textContent="Self-Test"}),3500))}catch(e){c("Self-test error: "+(e&&e.message?e.message:String(e)))}else c("No self-test available for this pack")}function b(e){const t=document.getElementById("sdsModeWbBody"),o=document.getElementById("sdsModeWbTitle");if(!t)return;r=e.id,o&&(o.textContent=e.title||e.label||e.id),t.textContent="";const n=document.createElement("div");n.className="sds-mode-mount-root",t.appendChild(n);let a=!1;const s=e.mount||e.api&&e.api.mount;if("function"==typeof s)try{s(n,{packId:e.id,tab:e.tab||d,mode:i,initialTab:"Tax"===d||/TDS|CONTRACTOR/i.test(e.id)?"contractor":void 0,studioAPI:l}),a=n.childNodes.length>0}catch(t){console.warn("[SDSModeHost] mount error for",e.id,t)}if(!a){const t=document.createElement("div");t.className="bg-white border border-slate-200 rounded-xl p-4 space-y-2";const o=document.createElement("div");o.className="font-bold text-slate-900",o.textContent=e.title||e.id;const a=document.createElement("div");a.className="text-xs text-slate-500",a.textContent=`Module: ${e.moduleId} • Tab: ${e.tab||d||"General"} • Offline Ready`;const s=e.api?Object.keys(e.api).filter((t=>"function"==typeof e.api[t])).slice(0,10):[],i=document.createElement("div");i.className="flex flex-wrap gap-1.5 pt-2",s.forEach((e=>{const t=document.createElement("span");t.className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-mono text-slate-700",t.textContent=e+"()",i.appendChild(t)})),t.appendChild(o),t.appendChild(a),t.appendChild(i),n.appendChild(t)}}function g(e,t){const o=document.getElementById("sdsModeWbPackBar");o&&(o.textContent="",e.forEach((n=>{const a=document.createElement("button");a.type="button";const s=n.id===t;a.className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition cursor-pointer "+(s?"bg-indigo-600 text-white border-indigo-600":"bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"),a.textContent=n.title||n.id,a.addEventListener("click",(()=>{g(e,n.id),b(n)})),o.appendChild(a)})))}function v(n){const a=t[n]?n:"Standard";i=a;try{localStorage.setItem(e,a)}catch(e){}const s=document.getElementById("sdsStudioModeSelect");return s&&s.value!==a&&(s.value=a),function(e){const n=document.getElementById("sdsModeTabBar");if(!n)return;const a=t[e]||[];if(!a.length)return n.classList.add("hidden"),void(n.textContent="");const s=o[e]||o.Standard;n.classList.remove("hidden"),n.style.backgroundColor=s.bg,n.style.borderColor=s.border,n.textContent="";const i=document.createElement("span");i.className="px-2 py-0.5 rounded-md text-[11px] font-bold text-white shrink-0",i.style.backgroundColor=s.badge,i.textContent=e+" Mode",n.appendChild(i),a.forEach((t=>{const o=document.createElement("button");o.type="button",o.dataset.sdsModeTab=t,o.className="sds-hdr-pill bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 shrink-0 cursor-pointer",o.style.cssText="height:26px;font-size:11px;font-weight:700;padding:0 10px;",o.textContent=t,o.addEventListener("click",(()=>x(e,t))),n.appendChild(o)}));const d=document.createElement("button");d.type="button",d.className="ml-auto sds-hdr-pill bg-white/80 hover:bg-white text-slate-600 border border-slate-200 shrink-0 cursor-pointer",d.style.cssText="height:26px;font-size:11px;font-weight:600;padding:0 8px;",d.textContent="Standard",d.addEventListener("click",(()=>v("Standard"))),n.appendChild(d)}(a),window.SDSBus&&window.SDSBus.emit("mode:changed",{mode:a}),a}async function f(e){const t=Array.isArray(e)?e:[e];for(const e of t)window.SDSModules&&"function"==typeof window.SDSModules.ensure&&await window.SDSModules.ensure(e),p(e)}function h(e,t){if("undefined"==typeof document)return;let o=document.getElementById("sdsLazyLoadToast");!o&&e&&(o=document.createElement("div"),o.id="sdsLazyLoadToast",o.setAttribute("role","status"),o.setAttribute("aria-live","polite"),o.style.cssText="position:fixed;bottom:16px;right:16px;z-index:70;background:#0f172a;color:#f8fafc;padding:8px 14px;border-radius:10px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:8px;box-shadow:0 8px 24px rgba(15,23,42,0.28);pointer-events:none;",document.body.appendChild(o)),o&&(e?(o.innerHTML='<span style="width:12px;height:12px;border:2px solid rgba(255,255,255,0.35);border-top-color:#38bdf8;border-radius:50%;display:inline-block;animation:spin 0.7s linear infinite;"></span><span>'+(t||"Loading tools…")+"</span>",o.style.display="flex"):o.style.display="none")}async function x(e,r){i=t[e]?e:i,d=r;const c=n[`${i}:${r}`]||[];h(!0,`Loading ${r} tools…`);try{await f(c)}finally{h(!1)}const l=[];c.forEach((e=>{const t=a.get(e);(t&&t.meta&&Array.isArray(t.meta.packs)?t.meta.packs:[]).forEach((o=>{if(o&&o.id&&(!o.tab||o.tab===r)){const n=s.get(o.id)||Object.assign({moduleId:e,api:t.api},o);l.push(n)}}))}));const p=u(),m=document.getElementById("sdsModeWbBadge"),v=o[i]||o.Standard;if(m&&(m.textContent=`${i} • ${r}`,m.style.backgroundColor=v.badge),p.classList.remove("hidden"),l.length){const e="Project"===i&&"Hub"===r&&l.find((e=>/hub|blueprint|gantt|plan/i.test((e.title||"")+" "+(e.id||""))&&!/script/i.test(e.title||"")))||l[0];g(l,e.id),b(e)}else{const e=document.getElementById("sdsModeWbBody");e&&(e.textContent=`No packs mapped to ${i} / ${r}.`)}return l.length}function y(){const e=document.getElementById("sdsModeWorkbenchOverlay");e&&e.classList.add("hidden")}document.addEventListener("keydown",(e=>{if("Escape"===e.key){const e=document.getElementById("sdsModeWorkbenchOverlay");e&&!e.classList.contains("hidden")&&y()}}));
function k(e){
  if(a.has(e)&&a.get(e).api)return a.get(e);
  const t=p(e);
  if(t&&t.api)return t;
  const o=window.__SDS_MODE_CHUNKS&&window.__SDS_MODE_CHUNKS[e]||window.SDS_MODULES&&window.SDS_MODULES[e];
  if(o)return{meta:o.meta||{id:e,packs:[]},api:o,raw:o};
  if("coord-v962-pdf-outline-bookmark-suite"===e&&window.SDSCoordV962OutlineSuite){
    const r=window.SDSCoordV962OutlineSuite;
    return{meta:{id:e,mode:"Standard",packs:[]},api:r,raw:r};
  }
  const n=e.replace(/[^a-zA-Z0-9]/g,"").toLowerCase();
  for(const k of Object.keys(window)){
    if(/^SDS/.test(k)&&window[k]&&"object"==typeof window[k]){
      const kn=k.replace(/[^a-zA-Z0-9]/g,"").toLowerCase();
      if(kn.includes(n.slice(0,14))||n.includes(kn.replace(/^sds/,""))){
        return{meta:window[k].meta||{id:e,packs:[]},api:window[k],raw:window[k]};
      }
    }
  }
  return null;
}
function C(){
  const e=document.getElementById("sdsModePackModal");
  e&&e.classList.add("hidden");
}
function M(){
  let e=document.getElementById("sdsModePackModal");
  if(e)return e;
  e=document.createElement("div");
  e.id="sdsModePackModal";
  e.className="hidden fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-2 sm:p-4";
  e.style.cssText="height:var(--sds-vvh,100dvh);";
  e.setAttribute("role","dialog");
  e.setAttribute("aria-modal","true");
  e.setAttribute("aria-label","Tool Pack Modal");
  const t=document.createElement("div");
  t.className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl flex flex-col overflow-hidden";
  t.style.cssText="max-height:calc(var(--sds-vvh,100dvh) - 24px);";
  const o=document.createElement("div");
  o.className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0 bg-slate-50";
  const n=document.createElement("div");
  n.className="flex items-center gap-2 min-w-0";
  const a=document.createElement("span");
  a.id="sdsModePackBadge";
  a.className="px-2 py-0.5 rounded-full text-[11px] font-bold text-white shrink-0 bg-indigo-600";
  const s=document.createElement("h2");
  s.id="sdsModePackTitle";
  s.className="text-sm font-bold text-slate-900 truncate";
  n.appendChild(a);
  n.appendChild(s);
  const i=document.createElement("button");
  i.id="sdsModePackCloseBtn";
  i.type="button";
  i.setAttribute("aria-label","Close Tool Pack");
  i.className="min-w-[44px] min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 text-base font-bold text-slate-700 cursor-pointer shrink-0";
  i.style.cssText="min-width:44px;min-height:44px;";
  i.textContent="×";
  i.addEventListener("click",C);
  o.appendChild(n);
  o.appendChild(i);
  const d=document.createElement("div");
  d.id="sdsModePackBody";
  d.className="p-4 overflow-y-auto flex-1 bg-slate-50/60 text-slate-800 text-sm";
  t.appendChild(o);
  t.appendChild(d);
  e.appendChild(t);
  e.addEventListener("click",(t=>{t.target===e&&C()}));
  document.body.appendChild(e);
  return e;
}
document.addEventListener("keydown",(e=>{if("Escape"===e.key){const t=document.getElementById("sdsModePackModal");t&&!t.classList.contains("hidden")&&C()}}));
async function P(e,t,n){
  h(!0,"Loading "+(n||t||e)+"…");
  try{await f([e])}finally{h(!1)}
  const a=k(e),r=a&&a.meta||{},u=a&&a.api||null,m=a&&a.raw||u;
  const g=M();
  const v=document.getElementById("sdsModePackBadge");
  const x=document.getElementById("sdsModePackTitle");
  const y=document.getElementById("sdsModePackBody");
  const w=r.mode||"Standard";
  const b=o[w]||o.Standard;
  if(v){v.textContent=w+" • "+(t||e);v.style.backgroundColor=b.badge}
  if(x){x.textContent=n||t||e}
  if(y){
    y.textContent="";
    const S=document.createElement("div");
    S.className="sds-mode-mount-root";
    y.appendChild(S);
    const T=s.get(t)||(Array.isArray(r.packs)?r.packs.find((e=>e&&(e.id===t||(e.id||"").toLowerCase()===(t||"").toLowerCase()))):null);
    let A=!1;
    const E=T&&(T.mount||u&&u.mount||m&&m.mount);
    if(T&&"function"==typeof E){
      try{
        E(S,{packId:T.id,tab:T.tab||d||"General",mode:w,studioAPI:l});
        A=S.childNodes.length>0;
      }catch(e){console.warn("[SDSModeHost] openChunkPack mount error:",t,e)}
    }
    const B=u&&"function"==typeof u.runSelfTest?u.runSelfTest:m&&"function"==typeof m.runSelfTest?m.runSelfTest:null;
    if(!A){
      const card=document.createElement("div");
      card.className="bg-white border border-slate-200 rounded-xl p-4 space-y-3";
      const hdr=document.createElement("div");
      hdr.className="flex flex-wrap items-center justify-between gap-2";
      const info=document.createElement("div");
      const h3=document.createElement("div");
      h3.className="font-bold text-slate-900 text-sm";
      h3.textContent=n||t||e;
      const sub=document.createElement("div");
      sub.className="text-xs text-slate-500 font-mono";
      sub.textContent="Chunk: "+e+(t?" • Pack: "+t:"");
      info.appendChild(h3);
      info.appendChild(sub);
      hdr.appendChild(info);
      const out=document.createElement("pre");
      out.id="sdsModePackTestOutput";
      out.className="hidden bg-slate-900 text-emerald-300 text-xs font-mono p-3 rounded-lg overflow-x-auto max-h-60 whitespace-pre-wrap";
      if(B){
        const btn=document.createElement("button");
        btn.id="sdsModePackRunSelfTestBtn";
        btn.type="button";
        btn.className="min-h-[44px] px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer";
        btn.style.cssText="min-height:44px;";
        btn.textContent="Run Live Self-Test";
        btn.addEventListener("click",(async()=>{
          btn.disabled=!0;
          btn.textContent="Running…";
          try{
            const res=await B();
            const ok=res&&("boolean"==typeof res.ok?res.ok:0===res.failed);
            const passed=res&&"number"==typeof res.passed?res.passed:"?";
            const total=res&&"number"==typeof res.total?res.total:"?";
            btn.textContent=(ok?"PASS":"FAIL")+" ("+passed+"/"+total+")";
            out.classList.remove("hidden");
            out.textContent=JSON.stringify(res,null,2);
            c(e+": "+passed+"/"+total+" "+(ok?"PASS":"FAIL"));
          }catch(err){
            btn.textContent="Self-Test Error";
            out.classList.remove("hidden");
            out.textContent=String(err&&err.message||err);
          }finally{btn.disabled=!1}
        }));
        hdr.appendChild(btn);
      }
      card.appendChild(hdr);
      const fns=u?Object.keys(u).filter((k=>"function"==typeof u[k])):m?Object.keys(m).filter((k=>"function"==typeof m[k])):[];
      const lbl=document.createElement("div");
      lbl.className="text-xs font-semibold text-slate-600";
      lbl.textContent="Exported Live API Methods ("+fns.length+")";
      card.appendChild(lbl);
      const grid=document.createElement("div");
      grid.className="flex flex-wrap gap-1.5";
      fns.forEach((fn)=>{
        const b=document.createElement("button");
        b.type="button";
        b.className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-[11px] font-mono text-slate-800 cursor-pointer";
        b.textContent=fn+"()";
        b.addEventListener("click",(()=>{
          if("runSelfTest"===fn){
            const sb=document.getElementById("sdsModePackRunSelfTestBtn");
            sb&&sb.click();
            return;
          }
          const fref=(u&&u[fn])||(m&&m[fn]);
          out.classList.remove("hidden");
          out.textContent="Method: "+e+"."+fn+"\nArity: "+(fref?fref.length:0)+" args\nReady in offline runtime.";
        }));
        grid.appendChild(b);
      });
      card.appendChild(grid);
      card.appendChild(out);
      S.appendChild(card);
    }else if(B){
      const bar=document.createElement("div");
      bar.className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between gap-2";
      const sb=document.createElement("button");
      sb.id="sdsModePackRunSelfTestBtn";
      sb.type="button";
      sb.className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer";
      sb.textContent="Run Self-Test";
      const st=document.createElement("span");
      st.id="sdsModePackTestOutput";
      st.className="text-xs font-mono text-slate-500";
      sb.addEventListener("click",(async()=>{
        try{
          const res=await B();
          const ok=res&&("boolean"==typeof res.ok?res.ok:0===res.failed);
          st.textContent=(ok?"PASS":"FAIL")+" ("+res.passed+"/"+res.total+")";
          c(e+": "+res.passed+"/"+res.total+" "+(ok?"PASS":"FAIL"));
        }catch(err){st.textContent="Error: "+(err&&err.message||err)}
      }));
      bar.appendChild(sb);
      bar.appendChild(st);
      y.appendChild(bar);
    }
  }
  g.classList.remove("hidden");
  return!0;
}

window.SDSModeHost={openChunkPack:P,closePackModal:C,MODE_TABS:t,TAB_CHUNKS:n,setMode:v,openTab:x,openPack:async function(e,t){await f([e]);const n=a.get(e),i=s.get(t)||n&&n.meta&&(n.meta.packs||[]).find((e=>e.id===t)),r=n&&n.meta&&n.meta.mode||"Standard",c=i&&i.tab||n&&n.meta&&n.meta.tabs&&n.meta.tabs[0]||"General";d=c;const l=u(),p=document.getElementById("sdsModeWbBadge"),m=o[r]||o.Standard;p&&(p.textContent=`${r} • ${c}`,p.style.backgroundColor=m.badge),l.classList.remove("hidden");const v=n&&n.meta&&Array.isArray(n.meta.packs)?n.meta.packs.map((t=>s.get(t.id)||Object.assign({moduleId:e,api:n.api},t))):i?[i]:[];if(v.length){const e=v.find((e=>e.id===t))||v[0];g(v,e.id),b(e)}return!0},close:y,onChunkLoaded:function(e){p(e)},getRegisteredChunks:()=>Array.from(a.keys()),getRegisteredPacks:()=>Array.from(s.keys())}}();