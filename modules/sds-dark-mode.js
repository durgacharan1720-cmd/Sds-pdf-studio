(function(){
  "use strict";
  if(window.__sdsDarkModeLoaded)return;
  window.__sdsDarkModeLoaded=true;
  var THEME_KEY="sds_theme_mode";
  var INVERT_KEY="sds_dark_pdf_invert";
  var styleId="sdsDarkModeStyles";
  var css=[
    "html.sds-dark-mode,html.sds-dark-mode body{background:#0f172a!important;color:#e2e8f0!important;}",
    "html.sds-dark-mode header,html.sds-dark-mode nav,html.sds-dark-mode aside,html.sds-dark-mode .bg-white,html.sds-dark-mode .bg-slate-50,html.sds-dark-mode .bg-slate-100{background:#1e293b!important;color:#e2e8f0!important;border-color:#334155!important;}",
    "html.sds-dark-mode input,html.sds-dark-mode select,html.sds-dark-mode textarea{background:#0f172a!important;color:#f1f5f9!important;border-color:#475569!important;}",
    "html.sds-dark-mode button{border-color:#334155;}",
    "html.sds-dark-mode.sds-dark-pdf-invert #pdfCanvas,html.sds-dark-mode.sds-dark-pdf-invert .pdf-page-wrap canvas,html.sds-dark-mode.sds-dark-pdf-invert #pdfViewerContainer canvas{filter:invert(0.92) hue-rotate(180deg);}",
    "#sdsDarkModeToggleBtn{height:28px;padding:0 10px;border-radius:9999px;font-size:12px;font-weight:600;display:inline-flex;align-items:center;gap:4px;cursor:pointer;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;}",
    "html.sds-dark-mode #sdsDarkModeToggleBtn{background:#334155;color:#f8fafc;border-color:#475569;}",
    "#sdsDarkModeMenu{position:fixed;z-index:100050;min-width:190px;background:#ffffff;color:#0f172a;border:1px solid #cbd5e1;border-radius:10px;box-shadow:0 12px 30px rgba(0,0,0,.25);padding:6px;display:none;font-size:12px;}",
    "html.sds-dark-mode #sdsDarkModeMenu{background:#1e293b;color:#f1f5f9;border-color:#475569;}",
    "#sdsDarkModeMenu button{width:100%;text-align:left;padding:7px 10px;border:0;background:transparent;color:inherit;border-radius:6px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;}",
    "#sdsDarkModeMenu button:hover{background:rgba(59,130,246,.15);}",
    "@media print{html.sds-dark-mode,html.sds-dark-mode body,html.sds-dark-mode body.bg-slate-50,html.sds-dark-mode body.bg-slate-100,html.sds-dark-mode body.bg-white{background:#ffffff!important;color:#000000!important;}html.sds-dark-mode.sds-dark-pdf-invert #pdfCanvas,html.sds-dark-mode.sds-dark-pdf-invert .pdf-page-wrap canvas,html.sds-dark-mode.sds-dark-pdf-invert #pdfViewerContainer canvas{filter:none!important;}#sdsDarkModeToggleBtn,#sdsDarkModeMenu{display:none!important;}}"
  ].join("");
  if(!document.getElementById(styleId)){
    var st=document.createElement("style");st.id=styleId;st.textContent=css;
    (document.head||document.documentElement).appendChild(st);
  }
  var mq=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null;
  function getMode(){try{return localStorage.getItem(THEME_KEY)||"light";}catch(_e){return "light";}}
  function getInvert(){try{return localStorage.getItem(INVERT_KEY)==="1";}catch(_e){return false;}}
  function applyTheme(mode,inv){
    var m=mode||getMode();
    var isDark=(m==="dark")||(m==="system"&&mq&&mq.matches);
    document.documentElement.classList.toggle("sds-dark-mode",!!isDark);
    var useInv=(typeof inv==="boolean")?inv:getInvert();
    document.documentElement.classList.toggle("sds-dark-pdf-invert",!!(isDark&&useInv));
    var btn=document.getElementById("sdsDarkModeToggleBtn");
    if(btn)btn.textContent=isDark?"Dark":"Light";
  }
  function setMode(m){try{localStorage.setItem(THEME_KEY,m);}catch(_e){}applyTheme(m);}
  function setInvert(b){try{localStorage.setItem(INVERT_KEY,b?"1":"0");}catch(_e){}applyTheme(null,!!b);}
  if(mq&&mq.addEventListener)mq.addEventListener("change",function(){if(getMode()==="system")applyTheme("system");});

  function mountControls(){
    if(document.getElementById("sdsDarkModeToggleBtn"))return;
    var host=document.getElementById("sdsMainHeaderControls")||document.querySelector("header");
    if(!host)return;
    var btn=document.createElement("button");
    btn.id="sdsDarkModeToggleBtn";btn.type="button";btn.title="Toggle Dark Mode (Ctrl+Shift+D) | Right-click for menu";
    var menu=document.createElement("div");menu.id="sdsDarkModeMenu";
    function renderMenu(){
      menu.textContent="";
      var m=getMode(),inv=getInvert();
      [["Light Mode","light"],["Dark Mode","dark"],["Match System","system"]].forEach(function(it){
        var b=document.createElement("button");b.type="button";
        b.textContent=it[0]+(m===it[1]?" ✓":"");
        b.onclick=function(){setMode(it[1]);menu.style.display="none";};
        menu.appendChild(b);
      });
      var ib=document.createElement("button");ib.type="button";
      ib.textContent="Dark PDF Pages"+(inv?" ✓":"");
      ib.onclick=function(){setInvert(!getInvert());menu.style.display="none";};
      menu.appendChild(ib);
    }
    btn.onclick=function(ev){
      if(ev.shiftKey){renderMenu();var r=btn.getBoundingClientRect();menu.style.top=(r.bottom+4)+"px";menu.style.left=Math.max(8,r.right-190)+"px";menu.style.display="block";return;}
      setMode(document.documentElement.classList.contains("sds-dark-mode")?"light":"dark");
    };
    btn.oncontextmenu=function(ev){
      ev.preventDefault();renderMenu();var r=btn.getBoundingClientRect();menu.style.top=(r.bottom+4)+"px";menu.style.left=Math.max(8,r.right-190)+"px";menu.style.display="block";
    };
    document.addEventListener("click",function(ev){if(menu.style.display==="block"&&!menu.contains(ev.target)&&ev.target!==btn)menu.style.display="none";});
    host.appendChild(btn);document.body.appendChild(menu);
    applyTheme();
  }
  document.addEventListener("keydown",function(ev){
    if(ev.isComposing||ev.keyCode===229)return;
    var tag=(ev.target&&ev.target.tagName||"").toLowerCase();
    if(tag==="input"||tag==="textarea"||tag==="select"||(ev.target&&ev.target.isContentEditable))return;
    if((ev.ctrlKey||ev.metaKey)&&ev.shiftKey&&(ev.key==="D"||ev.key==="d")){
      ev.preventDefault();
      setMode(document.documentElement.classList.contains("sds-dark-mode")?"light":"dark");
    }
  });
  window.__sdsDarkMode={setMode:setMode,getMode:getMode,setInvert:setInvert,getInvert:getInvert,apply:applyTheme};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mountControls,{once:true});
  else mountControls();
})();
