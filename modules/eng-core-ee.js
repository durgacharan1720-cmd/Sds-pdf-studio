!function(){"use strict";const e=Object.freeze({id:"eng-core-ee",name:"Core Engineering & EE/Mech Flagships (8 Packs)",version:"1.0.0",mode:"Engineer",tabs:["Calc","Circuit","CAD","Dev"],license:"MIT",packs:[{id:"SDSV928_ENG_MATHPAD",title:"MathPad Live — Safe Expression & Unit Sheet",tab:"Calc",tags:["mathpad","units","calc"]},{id:"SDSV928_ENG_HANDBOOK",title:"EngHandbook — Materials, ISO Bolts, AWG & E24",tab:"Calc",tags:["materials","bolts","awg","resistor"]},{id:"SDSV928_ENG_STRUCTLITE",title:"StructLite — Euler-Bernoulli Beam & Sections",tab:"CAD",tags:["beam","sfd","bmd","deflection"]},{id:"SDSV928_ENG_MECHELEM",title:"MechElem — Shaft, Spur Gear & Helical Spring",tab:"CAD",tags:["shaft","gear","spring","von-mises"]},{id:"SDSV928_ENG_SPICECORE",title:"SpiceCore — Pure-JS MNA DC/AC Circuit Solver",tab:"Circuit",tags:["spice","mna","bode","circuit"]},{id:"SDSV928_ENG_GERBERLAB",title:"GerberLab — RS-274X Parser, IPC-2221 & Microstrip",tab:"Circuit",tags:["gerber","pcb","ipc2221","impedance"]},{id:"SDSV928_ENG_REGPROTO",title:"RegProto — Bitfield Decoder, CRC-16 & UART Baud",tab:"Dev",tags:["register","bitfield","crc16","uart"]},{id:"SDSV928_ENG_POWERDERATE",title:"PowerDerate — Thermal Tj, MOSFET Loss & Buck Sizing",tab:"Circuit",tags:["thermal","heatsink","mosfet","buck"]}]}),t=e=>Math.round(1e4*(Number(e)||0))/1e4,n=e=>Math.round(100*(Number(e)||0))/100,o=Object.freeze({mm:{dim:"L",k:.001},cm:{dim:"L",k:.01},m:{dim:"L",k:1},km:{dim:"L",k:1e3},in:{dim:"L",k:.0254},ft:{dim:"L",k:.3048},N:{dim:"F",k:1},kN:{dim:"F",k:1e3},lbf:{dim:"F",k:4.4482216},Pa:{dim:"P",k:1},kPa:{dim:"P",k:1e3},MPa:{dim:"P",k:1e6},GPa:{dim:"P",k:1e9},bar:{dim:"P",k:1e5},psi:{dim:"P",k:6894.757},W:{dim:"W",k:1},kW:{dim:"W",k:1e3},hp:{dim:"W",k:745.69987},rad:{dim:"A",k:1},deg:{dim:"A",k:Math.PI/180}});function r(e,t,n){const r=o[t],i=o[n];if(!r||!i)throw new Error(`Unknown unit: ${r?n:t}`);if(r.dim!==i.dim)throw new Error(`Incompatible dimensions: ${t} (${r.dim}) -> ${n} (${i.dim})`);return Number(e)*r.k/i.k}const i={pi:Math.PI,e:Math.E,g0:9.80665,c0:299792458,kB:1380649e-29,q_e:1602176634e-28},s={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sqrt:Math.sqrt,abs:Math.abs,exp:Math.exp,ln:Math.log,log:Math.log10,pow:Math.pow,min:Math.min,max:Math.max,db20:e=>20*Math.log10(Math.abs(e)),db10:e=>10*Math.log10(Math.abs(e))};function a(e,t={}){const n=[],o=String(e||"").trim();let r=0;for(;r<o.length;)if(/\s/.test(o[r]))r++;else if(/[0-9.]/.test(o[r])){let e=o.slice(r).match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);n.push({t:"num",v:Number(e[0])}),r+=e[0].length}else if(/[A-Za-z_]/.test(o[r])){let e=o.slice(r).match(/^[A-Za-z_][A-Za-z0-9_]*/);n.push({t:"id",v:e[0]}),r+=e[0].length}else{if(!"+-*/^(),".includes(o[r]))throw new Error(`Unexpected token '${o[r]}'`);n.push({t:o[r],v:o[r]}),r++}let a=0;const m=()=>n[a],d=()=>n[a++],c=()=>{let e=_();for(;m()&&("+"===m().t||"-"===m().t);){const t=d().t,n=_();e="+"===t?e+n:e-n}return e},_=()=>{let e=u();for(;m()&&("*"===m().t||"/"===m().t);){const t=d().t,n=u();e="*"===t?e*n:e/n}return e},u=()=>{let e=l();return m()&&"^"===m().t?(d(),Math.pow(e,u())):e},l=()=>"-"===m()?.t?(d(),-l()):"+"===m()?.t?(d(),l()):S(),S=()=>{const e=d();if(!e)throw new Error("Unexpected end of expression");if("num"===e.t)return e.v;if("("===e.t){const e=c();if(")"!==d()?.t)throw new Error("Missing closing )");return e}if("id"===e.t){if("("===m()?.t){d();const t=[];if(")"!==m()?.t)for(t.push(c());","===m()?.t;)d(),t.push(c());if(")"!==d()?.t)throw new Error("Missing closing ) in function call");const n=s[e.v];if(!n)throw new Error(`Unknown function: ${e.v}`);return n(...t)}if(Object.prototype.hasOwnProperty.call(t,e.v))return Number(t[e.v]);if(Object.prototype.hasOwnProperty.call(i,e.v))return i[e.v];throw new Error(`Unknown symbol: ${e.v}`)}throw new Error(`Unexpected token: ${e.v}`)},h=c();if(a!==n.length)throw new Error("Trailing tokens in expression");return h}function m(e=[]){const t={},n=[];for(const o of e){const e=String(o||"").split("#")[0].trim();if(!e)continue;const r=e.indexOf("=");if(r>0){const o=e.slice(0,r).trim(),i=a(e.slice(r+1).trim(),t);t[o]=i,n.push({line:e,variable:o,value:i})}else{const o=a(e,t);n.push({line:e,variable:null,value:o})}}return{scope:t,results:n}}const d=Object.freeze({STEEL_1018:{name:"AISI 1018 Mild Steel",E_GPa:205,Sy_MPa:370,Su_MPa:440,rho_kgm3:7870,nu:.29,k_WmK:51.9},SS_304:{name:"Stainless Steel 304",E_GPa:193,Sy_MPa:215,Su_MPa:505,rho_kgm3:8e3,nu:.29,k_WmK:16.2},AL_6061_T6:{name:"Aluminum 6061-T6",E_GPa:68.9,Sy_MPa:276,Su_MPa:310,rho_kgm3:2700,nu:.33,k_WmK:167},TI_6AL_4V:{name:"Titanium Ti-6Al-4V",E_GPa:113.8,Sy_MPa:880,Su_MPa:950,rho_kgm3:4430,nu:.34,k_WmK:6.7},COPPER_C110:{name:"Copper C11000",E_GPa:117,Sy_MPa:69,Su_MPa:220,rho_kgm3:8940,nu:.34,k_WmK:391}}),c=Object.freeze({M4:{d_mm:4,pitch_mm:.7,tapDrill_mm:3.3,As_mm2:8.78},M5:{d_mm:5,pitch_mm:.8,tapDrill_mm:4.2,As_mm2:14.2},M6:{d_mm:6,pitch_mm:1,tapDrill_mm:5,As_mm2:20.1},M8:{d_mm:8,pitch_mm:1.25,tapDrill_mm:6.8,As_mm2:36.6},M10:{d_mm:10,pitch_mm:1.5,tapDrill_mm:8.5,As_mm2:58},M12:{d_mm:12,pitch_mm:1.75,tapDrill_mm:10.2,As_mm2:84.3},M16:{d_mm:16,pitch_mm:2,tapDrill_mm:14,As_mm2:157},M20:{d_mm:20,pitch_mm:2.5,tapDrill_mm:17.5,As_mm2:245}}),_=[1,1.1,1.2,1.3,1.5,1.6,1.8,2,2.2,2.4,2.7,3,3.3,3.6,3.9,4.3,4.7,5.1,5.6,6.2,6.8,7.5,8.2,9.1];function u(e,n,o=1e4){const r=n/e;if(!(r>0&&r<1))throw new Error("voutTarget must be strictly between 0 and vin.");let i={err:1/0};const s=[];for(const e of[o/10,o,10*o])for(const t of _)s.push(Math.round(t*e));for(const o of s)for(const r of s){const s=e*(r/(o+r)),a=Math.abs(s-n);a<i.err&&(i={r1:o,r2:r,voutActual:t(s),errorPct:t(a/n*100),err:a})}return i}function l(e="rect",t={}){if("rect"===e){const o=t.b||50,r=t.h||100,i=o*r,s=o*Math.pow(r,3)/12;return{shape:e,A_mm2:n(i),I_mm4:n(s),c_mm:r/2,S_mm3:n(s/(r/2))}}if("circle"===e){const o=t.d||50,r=Math.PI*o*o/4,i=Math.PI*Math.pow(o,4)/64;return{shape:e,A_mm2:n(r),I_mm4:n(i),c_mm:o/2,S_mm3:n(i/(o/2))}}if("ibeam"===e){const o=t.B||100,r=t.H||200,i=t.tf||10,s=t.tw||6,a=r-2*i,m=2*o*i+a*s,d=(o*Math.pow(r,3)-(o-s)*Math.pow(a,3))/12;return{shape:e,A_mm2:n(m),I_mm4:n(d),c_mm:r/2,S_mm3:n(d/(r/2))}}throw new Error(`Unsupported section shape: ${e}`)}function S({support:e="simply_supported",L_m:o=4,P_N:r=1e4,w_N_per_m:i=0,E_GPa:s=200,I_mm4:a=8333e3,c_mm:m=50}={}){const d=o,c=1e9*s*(1e-12*a);let _=0,u=0,l=0,S=0,h=0;"cantilever"===e?(_=r+i*d,u=0,l=_,S=r*d+i*d*d/2,h=r*Math.pow(d,3)/(3*c)+i*Math.pow(d,4)/(8*c)):(_=r/2+i*d/2,u=_,l=_,S=r*d/4+i*d*d/8,h=r*Math.pow(d,3)/(48*c)+5*i*Math.pow(d,4)/(384*c));const p=S*(.001*m)/(1e-12*a)/1e6;return{support:e,R1_N:n(_),R2_N:n(u),Vmax_N:n(l),Mmax_Nm:n(S),sigmaMax_MPa:n(p),deltaMax_mm:t(1e3*h)}}function h({M_Nm:e=200,T_Nm:t=150,d_mm:o=30,Sy_MPa:r=370}={}){const i=.001*o,s=32*e/(Math.PI*Math.pow(i,3))/1e6,a=16*t/(Math.PI*Math.pow(i,3))/1e6,m=Math.sqrt(s*s+3*a*a);return{bendingStress_MPa:n(s),torsionalShear_MPa:n(a),vonMises_MPa:n(m),safetyFactor:n(r/m)}}function p({wireDia_mm:e=3,meanDia_mm:o=24,activeCoils:r=8,force_N:i=150,G_GPa:s=79}={}){const a=o/e,m=(4*a-1)/(4*a-4)+.615/a,d=m*(8*i*o)/(Math.PI*Math.pow(e,3)),c=1e3*s*Math.pow(e,4)/(8*Math.pow(o,3)*r),_=i/c;return{springIndex:n(a),wahlFactor:t(m),shearStress_MPa:n(d),rate_N_per_mm:t(c),deflection_mm:n(_)}}const M=(e,t)=>[e[0]+t[0],e[1]+t[1]],f=(e,t)=>[e[0]-t[0],e[1]-t[1]],w=(e,t)=>[e[0]*t[0]-e[1]*t[1],e[0]*t[1]+e[1]*t[0]],g=(e,t)=>{const n=t[0]*t[0]+t[1]*t[1];return[(e[0]*t[0]+e[1]*t[1])/n,(e[1]*t[0]-e[0]*t[1])/n]},E=e=>Math.hypot(e[0],e[1]);function D(e=[],o=0){let r=0;const i=[];for(const t of e)r=Math.max(r,t.n1||0,t.n2||0),"V"===t.type&&i.push(t);const s=r,a=s+i.length,m=Array.from({length:a},(()=>Array.from({length:a},(()=>[0,0])))),d=Array.from({length:a},(()=>[0,0])),c=2*Math.PI*(Number(o)||0),_=(e,t,n)=>{e>0&&(m[e-1][e-1]=M(m[e-1][e-1],n)),t>0&&(m[t-1][t-1]=M(m[t-1][t-1],n)),e>0&&t>0&&(m[e-1][t-1]=f(m[e-1][t-1],n),m[t-1][e-1]=f(m[t-1][e-1],n))};let u=0;for(const t of e){const{type:e,n1:n,n2:o,value:r}=t;if("R"===e)_(n,o,[1/r,0]);else if("C"===e)_(n,o,c>0?[0,c*r]:[1e-12,0]);else if("L"===e)_(n,o,c>0?[0,-1/(c*r)]:[1e9,0]);else if("I"===e)n>0&&(d[n-1]=f(d[n-1],[r,0])),o>0&&(d[o-1]=M(d[o-1],[r,0]));else if("V"===e){const e=s+u;n>0&&(m[e][n-1]=[1,0],m[n-1][e]=[1,0]),o>0&&(m[e][o-1]=[-1,0],m[o-1][e]=[-1,0]),d[e]=[r,0],u++}}const l=function(e,t){const n=t.length,o=e.map(((e,n)=>[...e.map((e=>[...e])),[...t[n]]]));for(let e=0;e<n;e++){let t=e;for(let r=e+1;r<n;r++)E(o[r][e])>E(o[t][e])&&(t=r);if(E(o[t][e])<1e-18)throw new Error("Singular circuit matrix (check floating nodes or shorted voltage sources).");[o[e],o[t]]=[o[t],o[e]];for(let t=e+1;t<n;t++){const r=g(o[t][e],o[e][e]);for(let i=e;i<=n;i++)o[t][i]=f(o[t][i],w(r,o[e][i]))}}const r=Array.from({length:n},(()=>[0,0]));for(let e=n-1;e>=0;e--){let t=o[e][n];for(let i=e+1;i<n;i++)t=f(t,w(o[e][i],r[i]));r[e]=g(t,o[e][e])}return r}(m,d),S={};for(let e=1;e<=s;e++){const[o,r]=l[e-1],i=E([o,r]),s=180*Math.atan2(r,o)/Math.PI;S[e]={re:t(o),im:t(r),mag:t(i),db:i>0?n(20*Math.log10(i)):-1/0,phaseDeg:n(s)}}return{freqHz:o,nodes:S}}function b(e=""){const n=String(e||"").split(/\r?\n/);let o=2,r=4,i=0,s=0,a=1/0,m=-1/0,d=1/0,c=-1/0;const _=new Set;let u=0,l=0;for(const e of n){const t=e.trim(),n=t.match(/%FS[LT][AI]X(\d)(\d)Y(\d)(\d)\*%/);if(n){o=Number(n[1]),r=Number(n[2]);continue}const S=t.match(/%ADD(\d+)/);if(S){_.add("D"+S[1]);continue}const h=t.match(/^(?:X([+-]?\d+))?(?:Y([+-]?\d+))?(?:D0([123]))\*$/);if(h){const e=Math.pow(10,r);void 0!==h[1]&&(i=Number(h[1])/e),void 0!==h[2]&&(s=Number(h[2])/e),"1"===h[3]&&u++,"3"===h[3]&&l++,a=Math.min(a,i),m=Math.max(m,i),d=Math.min(d,s),c=Math.max(c,s)}}return{format:`${o}.${r}`,apertureCount:_.size,draws:u,flashes:l,bbox:Number.isFinite(a)?{minX:t(a),minY:t(d),maxX:t(m),maxY:t(c),width:t(m-a),height:t(c-d)}:null}}function P({current_A:e=2,tempRise_C:o=10,copperOz:r=1,internalLayer:i=!1}={}){const s=i?.024:.048,a=Math.pow(e/(s*Math.pow(o,.44)),1/.725),m=a/(1.378*r);return{width_mil:n(m),width_mm:t(.0254*m),area_mil2:n(a)}}function N({w_mm:e=.3,h_mm:t=.2,t_mm:o=.035,er:r=4.3}={}){const i=87/Math.sqrt(r+1.41)*Math.log(5.98*t/(.8*e+o));return{z0_ohms:n(i)}}function C(e,t=[]){const n=Number(e)>>>0,o=t.map((e=>{const t=e.msb-e.lsb+1,o=t>=32?4294967295:(1<<t)-1,r=n>>>e.lsb&o;return{name:e.name,bits:`${e.msb}:${e.lsb}`,dec:r,hex:"0x"+r.toString(16).toUpperCase(),bin:"0b"+r.toString(2).padStart(t,"0"),cMacro:`#define ${e.name.toUpperCase()}_MASK (0x${o.toString(16).toUpperCase()}U << ${e.lsb})`}}));return{rawHex:"0x"+n.toString(16).toUpperCase().padStart(8,"0"),decoded:o}}function A(e){let t=65535;for(const n of e){t^=255&n;for(let e=0;e<8;e++)t=1&t?t>>>1^40961:t>>>1}return 65535&t}function T(e=16e6,o=115200,r=16){const i=Math.max(1,Math.round(e/(r*o))),s=e/(r*i),a=(s-o)/o*100;return{divider:i,actualBaud:n(s),errorPct:t(a),within2Pct:Math.abs(a)<=2}}function k({Pd_W:e=12,Ta_C:t=45,TjMax_C:o=150,Rth_jc:r=1.5,Rth_cs:i=.5,Rth_sa:s=4}={}){const a=r+i+s,m=t+e*a,d=Math.max(0,(o-t)/a),c=e>0?(o-t)/e-r-i:1/0;return{Tj_C:n(m),margin_C:n(o-m),safe:m<=o,maxSafePd_W:n(d),maxAllowedRth_sa:Number.isFinite(c)?n(c):null}}function v({Vin:e=24,Vout:o=5,Iout:r=3,fsw_Hz:i=4e5,rippleRatio:s=.3}={}){const a=o/e,m=r*s,d=(e-o)*a/(i*m)*1e6;return{dutyCycle:t(a),deltaI_A:n(m),L_uH:n(d),peakCurrent_A:n(r+m/2)}}function R(e,opts){if(!e)return null;e.innerHTML="";
const pid=(opts&&opts.packId)||"SDSV928_ENG_SPICECORE";
const root=document.createElement("div");
root.className="sds-eng-core-ee-root";
root.style.cssText="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111827;background:#fff;padding:12px;box-sizing:border-box;max-width:100%;overflow-x:hidden;font-size:13px";
const css="display:grid;gap:8px";
const inpS="width:100%;box-sizing:border-box;padding:5px 7px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px;font-family:inherit;background:#fff;color:#0f172a";
const btnS="padding:6px 12px;border:0;border-radius:6px;background:#2563eb;color:#fff;font-size:12px;font-weight:600;cursor:pointer";
const btn2S="padding:5px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;color:#1e293b;font-size:11px;font-weight:600;cursor:pointer";
const cardS="padding:10px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc";
const resS="margin-top:8px;padding:8px;border:1px solid #bfdbfe;border-radius:6px;background:#eff6ff;font-size:12px;overflow-x:auto";
const errS="margin-top:8px;padding:8px;border:1px solid #fecaca;border-radius:6px;background:#fef2f2;color:#b91c1c;font-size:12px";
const lbl=(t,id,val,type="text")=>`<label style="display:flex;flex-direction:column;gap:2px;font-size:11px;color:#475569;font-weight:600">${t}<input id="${id}" type="${type}" value="${val}" style="${inpS}"></label>`;
const grid2="display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px";
const kv=(pairs)=>`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px">`+pairs.map(([k,v])=>`<div><span style="color:#64748b;font-size:11px">${k}</span><div style="font-weight:700;color:#0f172a">${v}</div></div>`).join("")+`</div>`;
const byId=id=>root.querySelector("#"+id);
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

if(pid==="SDSV928_ENG_SPICECORE"){
  root.innerHTML=`<div style="${cardS}">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px">
      <strong>SpiceCore — MNA DC/AC Circuit Solver</strong>
      <div style="display:flex;gap:6px">
        <button id="scPreDc" type="button" style="${btn2S}">DC Divider</button>
        <button id="scPreAc" type="button" style="${btn2S}">RC Low-Pass</button>
      </div>
    </div>
    <div style="font-size:11px;color:#64748b;margin-bottom:6px">One element per line: <code>TYPE n1 n2 value</code> (types: <code>V</code>, <code>I</code>, <code>R</code>, <code>C</code>, <code>L</code>; ground = <code>0</code>)</div>
    <textarea id="scNet" rows="5" style="${inpS};font-family:monospace">V 1 0 10
R 1 2 1000
R 2 0 1000</textarea>
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin-top:8px">
      <div style="flex:1;min-width:130px">${lbl("Frequency (Hz, 0 = DC)","scFreq","0","number")}</div>
      <button id="scRun" type="button" style="${btnS}">Solve Circuit</button>
    </div>
    <div id="scOut"></div>
  </div>`;
  const run=()=>{
    const out=byId("scOut");
    try{
      const lines=byId("scNet").value.split(/\r?\n/).map(s=>s.split("#")[0].trim()).filter(Boolean);
      const els=lines.map(ln=>{const p=ln.split(/\s+/);if(p.length<4)throw new Error("Bad line: "+ln);return{type:p[0].toUpperCase(),n1:Number(p[1]),n2:Number(p[2]),value:Number(p[3])}});
      const freq=Number(byId("scFreq").value)||0;
      const res=D(els,freq);
      const rows=Object.entries(res.nodes).map(([nd,v])=>`<tr><td style="padding:3px 6px;font-weight:700">N${nd}</td><td style="padding:3px 6px">${v.re}</td><td style="padding:3px 6px">${v.im}</td><td style="padding:3px 6px"><b>${v.mag} V</b></td><td style="padding:3px 6px">${Number.isFinite(v.db)?v.db+" dB":"-∞"}</td><td style="padding:3px 6px">${v.phaseDeg}°</td></tr>`).join("");
      out.innerHTML=`<div style="${resS}"><div style="margin-bottom:4px;font-weight:600">Solved @ ${res.freqHz} Hz</div><table style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="text-align:left;color:#475569;border-bottom:1px solid #cbd5e1"><th style="padding:3px 6px">Node</th><th style="padding:3px 6px">Re</th><th style="padding:3px 6px">Im</th><th style="padding:3px 6px">Mag</th><th style="padding:3px 6px">dB</th><th style="padding:3px 6px">Phase</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    }catch(err){out.innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
  };
  byId("scRun").onclick=run;
  byId("scPreDc").onclick=()=>{byId("scNet").value="V 1 0 10\nR 1 2 1000\nR 2 0 1000";byId("scFreq").value="0";run()};
  byId("scPreAc").onclick=()=>{byId("scNet").value="V 1 0 1\nR 1 2 1000\nC 2 0 1e-6";byId("scFreq").value="159.155";run()};
  run();
}else if(pid==="SDSV928_ENG_GERBERLAB"){
  root.innerHTML=`<div style="${css}">
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">IPC-2221 Trace Width</strong>
      <div style="${grid2}">${lbl("Current (A)","gbI","2","number")}${lbl("Temp Rise (°C)","gbDt","10","number")}${lbl("Copper (oz)","gbOz","1","number")}<label style="display:flex;align-items:center;gap:6px;font-size:12px;padding-top:16px"><input id="gbInt" type="checkbox"> Internal Layer</label></div>
      <div id="gbTrOut"></div>
    </div>
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">Microstrip Impedance (Z₀)</strong>
      <div style="${grid2}">${lbl("Width w (mm)","gbW","0.36","number")}${lbl("Height h (mm)","gbH","0.2","number")}${lbl("Thickness t (mm)","gbT","0.035","number")}${lbl("εr","gbEr","4.3","number")}</div>
      <div id="gbZOut"></div>
    </div>
    <div style="${cardS}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><strong>RS-274X Gerber Parser</strong><button id="gbParseBtn" type="button" style="${btnS}">Parse Gerber</button></div>
      <textarea id="gbTxt" rows="4" style="${inpS};font-family:monospace">%FSLAX24Y24*%
%ADD10C,0.010*%
X0Y0D02*
X10000Y20000D01*
X10000Y20000D03*</textarea>
      <div id="gbOut"></div>
    </div>
  </div>`;
  const calc=()=>{
    try{
      const r=P({current_A:Number(byId("gbI").value),tempRise_C:Number(byId("gbDt").value),copperOz:Number(byId("gbOz").value),internalLayer:byId("gbInt").checked});
      byId("gbTrOut").innerHTML=`<div style="${resS}">${kv([["Width (mm)",r.width_mm+" mm"],["Width (mil)",r.width_mil+" mil"],["Area",r.area_mil2+" mil²"]])}</div>`;
    }catch(err){byId("gbTrOut").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
    try{
      const z=N({w_mm:Number(byId("gbW").value),h_mm:Number(byId("gbH").value),t_mm:Number(byId("gbT").value),er:Number(byId("gbEr").value)});
      byId("gbZOut").innerHTML=`<div style="${resS}">${kv([["Impedance Z₀",z.z0_ohms+" Ω"]])}</div>`;
    }catch(err){byId("gbZOut").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
  };
  const parse=()=>{
    try{
      const g=b(byId("gbTxt").value);
      const bb=g.bbox?`${g.bbox.width} × ${g.bbox.height}`:"None";
      byId("gbOut").innerHTML=`<div style="${resS}">${kv([["Format",g.format],["Apertures",g.apertureCount],["Draws",g.draws],["Flashes",g.flashes],["BBox",bb]])}</div>`;
    }catch(err){byId("gbOut").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
  };
  ["gbI","gbDt","gbOz","gbInt","gbW","gbH","gbT","gbEr"].forEach(id=>byId(id).oninput=calc);
  byId("gbParseBtn").onclick=parse;
  calc();parse();
}else if(pid==="SDSV928_ENG_POWERDERATE"){
  root.innerHTML=`<div style="${css}">
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">Thermal Junction Derating (Tj)</strong>
      <div style="${grid2}">${lbl("Power Pd (W)","pdW","12","number")}${lbl("Ambient Ta (°C)","pdTa","45","number")}${lbl("Max Tj (°C)","pdTj","150","number")}${lbl("Rth j-c (°C/W)","pdJc","1.5","number")}${lbl("Rth c-s (°C/W)","pdCs","0.5","number")}${lbl("Rth s-a (°C/W)","pdSa","4","number")}</div>
      <div id="pdOut"></div>
    </div>
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">Buck Converter Inductor Sizing</strong>
      <div style="${grid2}">${lbl("Vin (V)","bkVin","24","number")}${lbl("Vout (V)","bkVout","5","number")}${lbl("Iout (A)","bkIout","3","number")}${lbl("fsw (Hz)","bkFsw","400000","number")}${lbl("Ripple Ratio","bkRip","0.3","number")}</div>
      <div id="bkOut"></div>
    </div>
  </div>`;
  const calc=()=>{
    try{
      const r=k({Pd_W:Number(byId("pdW").value),Ta_C:Number(byId("pdTa").value),TjMax_C:Number(byId("pdTj").value),Rth_jc:Number(byId("pdJc").value),Rth_cs:Number(byId("pdCs").value),Rth_sa:Number(byId("pdSa").value)});
      const col=r.safe?"#15803d":"#b91c1c";
      byId("pdOut").innerHTML=`<div style="${resS}">${kv([["Junction Tj",`<span style="color:${col}">${r.Tj_C} °C (${r.safe?"SAFE":"OVER"})</span>`],["Margin",r.margin_C+" °C"],["Max Safe Pd",r.maxSafePd_W+" W"],["Max Rth s-a",r.maxAllowedRth_sa==null?"∞":r.maxAllowedRth_sa+" °C/W"]])}</div>`;
    }catch(err){byId("pdOut").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
    try{
      const q=v({Vin:Number(byId("bkVin").value),Vout:Number(byId("bkVout").value),Iout:Number(byId("bkIout").value),fsw_Hz:Number(byId("bkFsw").value),rippleRatio:Number(byId("bkRip").value)});
      byId("bkOut").innerHTML=`<div style="${resS}">${kv([["Duty Cycle",(q.dutyCycle*100).toFixed(2)+"%"],["Ripple ΔI",q.deltaI_A+" A"],["Inductor L",q.L_uH+" µH"],["Peak I",q.peakCurrent_A+" A"]])}</div>`;
    }catch(err){byId("bkOut").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
  };
  ["pdW","pdTa","pdTj","pdJc","pdCs","pdSa","bkVin","bkVout","bkIout","bkFsw","bkRip"].forEach(id=>byId(id).oninput=calc);
  calc();
}else if(pid==="SDSV928_ENG_MATHPAD"){
  const uOpts=Object.keys(o).map(u=>`<option value="${u}">${u} (${o[u].dim})</option>`).join("");
  root.innerHTML=`<div style="${css}">
    <div style="${cardS}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><strong>MathPad Live Expression Sheet</strong><button id="mpRun" type="button" style="${btnS}">Evaluate</button></div>
      <textarea id="mpTxt" rows="4" style="${inpS};font-family:monospace">r = 10
area = pi * r^2
db20(10)</textarea>
      <div id="mpOut"></div>
    </div>
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">Unit Converter</strong>
      <div style="${grid2}">${lbl("Value","ucVal","1","number")}<label style="display:flex;flex-direction:column;gap:2px;font-size:11px;color:#475569;font-weight:600">From<select id="ucFrom" style="${inpS}">${uOpts}</select></label><label style="display:flex;flex-direction:column;gap:2px;font-size:11px;color:#475569;font-weight:600">To<select id="ucTo" style="${inpS}">${uOpts}</select></label></div>
      <div id="ucOut"></div>
    </div>
  </div>`;
  byId("ucFrom").value="in";byId("ucTo").value="mm";
  const evalMp=()=>{
    try{const res=m(byId("mpTxt").value.split(/\r?\n/));byId("mpOut").innerHTML=`<div style="${resS}">`+res.results.map(x=>`<div><code>${esc(x.line)}</code> → <b>${t(x.value)}</b></div>`).join("")+`</div>`}
    catch(err){byId("mpOut").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
  };
  const conv=()=>{
    try{const val=r(Number(byId("ucVal").value),byId("ucFrom").value,byId("ucTo").value);byId("ucOut").innerHTML=`<div style="${resS}"><b>${t(val)}</b> ${esc(byId("ucTo").value)}</div>`}
    catch(err){byId("ucOut").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
  };
  byId("mpRun").onclick=evalMp;["ucVal","ucFrom","ucTo"].forEach(id=>byId(id).oninput=conv);
  evalMp();conv();
}else if(pid==="SDSV928_ENG_HANDBOOK"){
  root.innerHTML=`<div style="${css}">
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">E24 Voltage Divider Finder</strong>
      <div style="${grid2}">${lbl("Vin (V)","ehVin","12","number")}${lbl("Target Vout (V)","ehVout","3.3","number")}${lbl("Base R (Ω)","ehBase","10000","number")}</div>
      <div id="ehOut"></div>
    </div>
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">Materials &amp; ISO Bolts Reference</strong>
      <div style="font-size:11px;overflow-x:auto"><b>Materials:</b> `+Object.values(d).map(x=>`${x.name} (Sy ${x.Sy_MPa} MPa, E ${x.E_GPa} GPa)`).join(" · ")+`<br><b>Bolts:</b> `+Object.entries(c).map(([k,x])=>`${k} tap ${x.tapDrill_mm}mm (As ${x.As_mm2}mm²)`).join(" · ")+`</div>
    </div>
  </div>`;
  const calc=()=>{
    try{const q=u(Number(byId("ehVin").value),Number(byId("ehVout").value),Number(byId("ehBase").value));byId("ehOut").innerHTML=`<div style="${resS}">${kv([["R1",q.r1+" Ω"],["R2",q.r2+" Ω"],["Actual Vout",q.voutActual+" V"],["Error",q.errorPct+"%"]])}</div>`}
    catch(err){byId("ehOut").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
  };
  ["ehVin","ehVout","ehBase"].forEach(id=>byId(id).oninput=calc);calc();
}else if(pid==="SDSV928_ENG_STRUCTLITE"){
  root.innerHTML=`<div style="${cardS}">
    <strong style="display:block;margin-bottom:6px">StructLite — Euler-Bernoulli Beam</strong>
    <div style="${grid2}"><label style="display:flex;flex-direction:column;gap:2px;font-size:11px;color:#475569;font-weight:600">Support<select id="slSup" style="${inpS}"><option value="simply_supported">Simply Supported</option><option value="cantilever">Cantilever</option></select></label>${lbl("Span L (m)","slL","4","number")}${lbl("Point P (N)","slP","10000","number")}${lbl("UDL w (N/m)","slW","0","number")}${lbl("E (GPa)","slE","200","number")}${lbl("I (mm⁴)","slI","8333000","number")}${lbl("c (mm)","slC","50","number")}</div>
    <div id="slOut"></div>
  </div>`;
  const calc=()=>{
    try{const q=S({support:byId("slSup").value,L_m:Number(byId("slL").value),P_N:Number(byId("slP").value),w_N_per_m:Number(byId("slW").value),E_GPa:Number(byId("slE").value),I_mm4:Number(byId("slI").value),c_mm:Number(byId("slC").value)});byId("slOut").innerHTML=`<div style="${resS}">${kv([["R1 / Vmax",q.R1_N+" N"],["R2",q.R2_N+" N"],["Mmax",q.Mmax_Nm+" N·m"],["σmax",q.sigmaMax_MPa+" MPa"],["δmax",q.deltaMax_mm+" mm"]])}</div>`}
    catch(err){byId("slOut").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
  };
  ["slSup","slL","slP","slW","slE","slI","slC"].forEach(id=>byId(id).oninput=calc);calc();
}else if(pid==="SDSV928_ENG_MECHELEM"){
  root.innerHTML=`<div style="${css}">
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">Combined Shaft Stress (von Mises)</strong>
      <div style="${grid2}">${lbl("M (N·m)","meM","200","number")}${lbl("T (N·m)","meT","150","number")}${lbl("d (mm)","meD","30","number")}${lbl("Sy (MPa)","meSy","370","number")}</div>
      <div id="meOut1"></div>
    </div>
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">Helical Spring (Wahl Factor)</strong>
      <div style="${grid2}">${lbl("Wire d (mm)","spWd","3","number")}${lbl("Mean D (mm)","spMd","24","number")}${lbl("Active Coils","spN","8","number")}${lbl("Force (N)","spF","150","number")}${lbl("G (GPa)","spG","79","number")}</div>
      <div id="meOut2"></div>
    </div>
  </div>`;
  const calc=()=>{
    try{const s1=h({M_Nm:Number(byId("meM").value),T_Nm:Number(byId("meT").value),d_mm:Number(byId("meD").value),Sy_MPa:Number(byId("meSy").value)});byId("meOut1").innerHTML=`<div style="${resS}">${kv([["Bending",s1.bendingStress_MPa+" MPa"],["Torsion",s1.torsionalShear_MPa+" MPa"],["von Mises",s1.vonMises_MPa+" MPa"],["Safety Factor",s1.safetyFactor]])}</div>`}
    catch(err){byId("meOut1").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
    try{const s2=p({wireDia_mm:Number(byId("spWd").value),meanDia_mm:Number(byId("spMd").value),activeCoils:Number(byId("spN").value),force_N:Number(byId("spF").value),G_GPa:Number(byId("spG").value)});byId("meOut2").innerHTML=`<div style="${resS}">${kv([["Index C",s2.springIndex],["Wahl Kw",s2.wahlFactor],["Shear τ",s2.shearStress_MPa+" MPa"],["Rate k",s2.rate_N_per_mm+" N/mm"],["Deflection",s2.deflection_mm+" mm"]])}</div>`}
    catch(err){byId("meOut2").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
  };
  ["meM","meT","meD","meSy","spWd","spMd","spN","spF","spG"].forEach(id=>byId(id).oninput=calc);calc();
}else{
  root.innerHTML=`<div style="${css}">
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">32-bit Register Bitfield Decoder</strong>
      <div style="${grid2}">${lbl("Hex/Dec Value","rgVal","0xA500003C")}${lbl("Fields (name:msb:lsb)","rgFlds","MODE:5:2, TAG:31:24")}</div>
      <div id="rgOut1"></div>
    </div>
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">UART Baud Divider &amp; Error</strong>
      <div style="${grid2}">${lbl("fClk (Hz)","uaClk","16000000","number")}${lbl("Baud","uaBd","115200","number")}${lbl("Oversample","uaOs","16","number")}</div>
      <div id="rgOut2"></div>
    </div>
    <div style="${cardS}">
      <strong style="display:block;margin-bottom:6px">CRC-16 Modbus (ASCII text)</strong>
      <input id="crTxt" value="123456789" style="${inpS};font-family:monospace">
      <div id="rgOut3"></div>
    </div>
  </div>`;
  const calc=()=>{
    try{
      const val=Number(byId("rgVal").value);
      const flds=byId("rgFlds").value.split(",").map(s=>s.trim()).filter(Boolean).map(s=>{const p=s.split(":");return{name:p[0],msb:Number(p[1]),lsb:Number(p[2])}});
      const q=C(val,flds);
      byId("rgOut1").innerHTML=`<div style="${resS}"><b>${q.rawHex}</b><br>`+q.decoded.map(x=>`<code>${esc(x.name)}[${x.bits}]</code> = <b>${x.dec}</b> (${x.hex}, ${x.bin})`).join("<br>")+`</div>`;
    }catch(err){byId("rgOut1").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
    try{
      const uq=T(Number(byId("uaClk").value),Number(byId("uaBd").value),Number(byId("uaOs").value));
      byId("rgOut2").innerHTML=`<div style="${resS}">${kv([["Divider",uq.divider],["Actual Baud",uq.actualBaud],["Error",uq.errorPct+"%"],[uq.within2Pct?"Status":"Status",uq.within2Pct?"OK (≤2%)":"HIGH ERR"]])}</div>`;
    }catch(err){byId("rgOut2").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
    try{
      const bytes=[...byId("crTxt").value].map(ch=>ch.charCodeAt(0)&255);
      const crc=A(bytes);
      byId("rgOut3").innerHTML=`<div style="${resS}">CRC-16/MODBUS: <b>0x${crc.toString(16).toUpperCase().padStart(4,"0")}</b> (${crc})</div>`;
    }catch(err){byId("rgOut3").innerHTML=`<div style="${errS}">${esc(err.message||err)}</div>`}
  };
  ["rgVal","rgFlds","uaClk","uaBd","uaOs","crTxt"].forEach(id=>byId(id).oninput=calc);calc();
}
e.appendChild(root);
return{unmount:()=>{e.innerHTML=""}}}function x(){const t=[],n=(e,n,o="")=>{if(t.push({name:e,pass:Boolean(n),detail:o}),!n)throw new Error(`Self-test failed [${e}]: ${o}`)},o=m(["r = 10","area = pi * r^2","db20(10)"]);n("MATHPAD_EVAL",Math.abs(o.scope.area-314.159265)<1e-4&&Math.abs(o.results[2].value-20)<1e-6,JSON.stringify(o)),n("UNIT_CONV_IN_MM",Math.abs(r(1,"in","mm")-25.4)<1e-6,"Unit conv failed");const i=u(12,3.3,1e4);n("E24_DIVIDER",i.errorPct<1,JSON.stringify(i)),n("HANDBOOK_DB",276===d.AL_6061_T6.Sy_MPa&&58===c.M10.As_mm2,"Handbook DB mismatch");const s=l("rect",{b:50,h:100}),a=S({support:"simply_supported",L_m:4,P_N:1e4,E_GPa:200,I_mm4:s.I_mm4,c_mm:s.c_mm});n("BEAM_SS_MMAX",5e3===a.R1_N&&1e4===a.Mmax_Nm,JSON.stringify(a));const _=h({M_Nm:200,T_Nm:150,d_mm:30,Sy_MPa:370}),M=p({wireDia_mm:3,meanDia_mm:24,activeCoils:8,force_N:150});n("SHAFT_VM",_.vonMises_MPa>0&&_.safetyFactor>3,JSON.stringify(_)),n("SPRING_WAHL",8===M.springIndex&&M.wahlFactor>1.15,JSON.stringify(M));const f=D([{type:"V",n1:1,n2:0,value:10},{type:"R",n1:1,n2:2,value:1e3},{type:"R",n1:2,n2:0,value:1e3}],0);n("SPICE_DC_DIV",Math.abs(f.nodes[2].mag-5)<.001,JSON.stringify(f));const w=D([{type:"V",n1:1,n2:0,value:1},{type:"R",n1:1,n2:2,value:1e3},{type:"C",n1:2,n2:0,value:1e-6}],1/(2*Math.PI*1e3*1e-6));n("SPICE_AC_RC_3DB",Math.abs(w.nodes[2].db- -3.01)<.05&&Math.abs(w.nodes[2].phaseDeg- -45)<.5,JSON.stringify(w));const g=b("%FSLAX24Y24*%\n%ADD10C,0.010*%\nX0Y0D02*\nX10000Y20000D01*\nX10000Y20000D03*");n("GERBER_PARSE",1===g.apertureCount&&1===g.draws&&1===g.flashes&&1===g.bbox.width,JSON.stringify(g));const E=P({current_A:2,tempRise_C:10,copperOz:1}),R=N({w_mm:.36,h_mm:.2,t_mm:.035,er:4.3});n("IPC2221_MICROSTRIP",E.width_mm>.5&&R.z0_ohms>40&&R.z0_ohms<60,JSON.stringify({tr:E,z0:R}));const x=C(2768240700,[{name:"MODE",msb:5,lsb:2},{name:"TAG",msb:31,lsb:24}]);n("REG_BITFIELD",15===x.decoded[0].dec&&"0xA5"===x.decoded[1].hex,JSON.stringify(x));const y=A([49,50,51,52,53,54,55,56,57]);n("CRC16_MODBUS",19255===y,`got 0x${y.toString(16)}`);const O=T(16e6,9600,16);n("UART_BAUD",O.within2Pct,JSON.stringify(O));const I=k({Pd_W:12,Ta_C:45,TjMax_C:150,Rth_jc:1.5,Rth_cs:.5,Rth_sa:4}),L=v({Vin:24,Vout:5,Iout:3,fsw_Hz:4e5});return n("THERMAL_TJ",117===I.Tj_C&&I.safe,JSON.stringify(I)),n("BUCK_INDUCTOR",L.L_uH>10&&L.L_uH<12,JSON.stringify(L)),{module:e.id,passed:t.length,total:t.length,ok:!0}}function y(t={}){const n={meta:e,UNIT_FACTORS:o,MATERIALS_DB:d,ISO_BOLTS:c,convertUnit:r,evalMathExpr:a,runMathPadSheet:m,findVoltageDividerE24:u,computeSectionProps:l,solveBeam:S,solveShaftCombined:h,solveHelicalSpring:p,solveSpiceNetlist:D,parseGerberRS274X:b,computeIPC2221TraceWidth:P,computeMicrostripZ0:N,decodeRegister32:C,crc16Modbus:A,computeUartBaudError:T,computeThermalDerating:k,sizeBuckInductor:v,mount:R,runSelfTest:x};return t?.registerChunk&&t.registerChunk(e,n),t?.registerPack&&e.packs.forEach((n=>t.registerPack({...n,moduleId:e.id,mount:R}))),t?.registerTool&&t.registerTool(e.id,n),n}const O="eng-core-ee",I={id:O,meta:void 0!==e?e:"undefined"!=typeof MODULE_META?MODULE_META:{id:O},registerModule:y,runSelfTest:x,mount:"function"==typeof mount?mount:null};"undefined"!=typeof window&&(window.__SDS_MODE_CHUNKS=window.__SDS_MODE_CHUNKS||{},window.__SDS_MODE_CHUNKS[O]=I,window.SDSV928_ENG_MATHPAD={open:function(){return!!window.SDSModules&&window.SDSModules.ensure("sds-mode-host").then((function(){return window.SDSModeHost.openPack("eng-core-ee","SDSV928_ENG_MATHPAD")}))}},window.SDSV928_ENG_HANDBOOK={open:function(){return!!window.SDSModules&&window.SDSModules.ensure("sds-mode-host").then((function(){return window.SDSModeHost.openPack("eng-core-ee","SDSV928_ENG_HANDBOOK")}))}},window.SDSV928_ENG_STRUCTLITE={open:function(){return!!window.SDSModules&&window.SDSModules.ensure("sds-mode-host").then((function(){return window.SDSModeHost.openPack("eng-core-ee","SDSV928_ENG_STRUCTLITE")}))}},window.SDSV928_ENG_MECHELEM={open:function(){return!!window.SDSModules&&window.SDSModules.ensure("sds-mode-host").then((function(){return window.SDSModeHost.openPack("eng-core-ee","SDSV928_ENG_MECHELEM")}))}},window.SDSV928_ENG_SPICECORE={open:function(){return!!window.SDSModules&&window.SDSModules.ensure("sds-mode-host").then((function(){return window.SDSModeHost.openPack("eng-core-ee","SDSV928_ENG_SPICECORE")}))}},window.SDSV928_ENG_GERBERLAB={open:function(){return!!window.SDSModules&&window.SDSModules.ensure("sds-mode-host").then((function(){return window.SDSModeHost.openPack("eng-core-ee","SDSV928_ENG_GERBERLAB")}))}},window.SDSV928_ENG_REGPROTO={open:function(){return!!window.SDSModules&&window.SDSModules.ensure("sds-mode-host").then((function(){return window.SDSModeHost.openPack("eng-core-ee","SDSV928_ENG_REGPROTO")}))}},window.SDSV928_ENG_POWERDERATE={open:function(){return!!window.SDSModules&&window.SDSModules.ensure("sds-mode-host").then((function(){return window.SDSModeHost.openPack("eng-core-ee","SDSV928_ENG_POWERDERATE")}))}},window.SDSModeHost&&"function"==typeof window.SDSModeHost.onChunkLoaded&&window.SDSModeHost.onChunkLoaded(O,I)),"undefined"!=typeof globalThis&&(globalThis.__SDS_MODE_CHUNKS=globalThis.__SDS_MODE_CHUNKS||{},globalThis.__SDS_MODE_CHUNKS[O]=I)}();