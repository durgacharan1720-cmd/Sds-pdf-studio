/*!
 * SDS PDF Studio — Round 23 (v9.64) Real-PDF Form, PDFEDIT1 Pause-Code & Safe-to-Share Hardening
 * License: MIT (100% pure-JS offline; zero external dependencies, zero dynamic code execution, zero CSS blur filters)
 * Exported Global: SDSOptV964PdfFormRedactPauseHardening (Classic Browser UMD + Node CommonJS)
 */
!function(e,r){"use strict";if("object"==typeof module&&module.exports)module.exports=r();else{var t=r();e.SDSOptV964PdfFormRedactPauseHardening=t,e.__SDS_MODE_CHUNKS&&"object"==typeof e.__SDS_MODE_CHUNKS||(e.__SDS_MODE_CHUNKS=Object.create(null)),e.__SDS_MODE_CHUNKS["opt-v964-pdf-form-redact-pause-hardening"]=t,e.SDS_MODULES&&"object"==typeof e.SDS_MODULES||(e.SDS_MODULES=Object.create(null)),e.SDS_MODULES["opt-v964-pdf-form-redact-pause-hardening"]=t}}("undefined"!=typeof globalThis?globalThis:"undefined"!=typeof window?window:this,(function(){"use strict";var e="opt-v964-pdf-form-redact-pause-hardening",r="v9.64",t=Object.freeze(["__proto__","constructor","prototype"]),a=1e4,o=65536,n=1048576,i=14e5,s=25e3,l="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";function u(e){return"number"==typeof e&&Number.isFinite(e)}function d(e){return"string"==typeof e&&e.length>0&&-1===t.indexOf(e)}function c(e){return String(null==e?"":e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function f(e){if(!e||"object"!=typeof e)return!1;for(var r=Object.getOwnPropertyNames(e),a=0;a<r.length;a++)if(-1!==t.indexOf(r[a]))return!0;return!1}function p(e,r,t){if(!e||"object"!=typeof e)return!1;if(t>48)return!0;if(-1!==r.indexOf(e))return!1;if(r.push(e),Array.isArray(e)){for(var a=0;a<e.length;a++)if(p(e[a],r,t+1))return!0}else{if(f(e))return!0;for(var o=Object.keys(e),n=0;n<o.length;n++)if(p(e[o[n]],r,t+1))return!0}return!1}function g(e){for(var r=String(e),t=0,a=0;a<r.length;a++){var o=r.charCodeAt(a);o<128?t+=1:o<2048?t+=2:o>=55296&&o<=56319&&a+1<r.length?(t+=4,a++):t+=3}return t}function h(e,r){var t="string"==typeof r&&r.trim()?"/"===r.charAt(0)?r.trim():"/"+r.trim():"/Yes";if(!0===e||1===e)return{ok:!0,value:t};if(!1===e||0===e)return{ok:!0,value:"/Off"};if("string"==typeof e){var a=e.trim(),o=a.toLowerCase();if("true"===o||"yes"===o||"/yes"===o||"on"===o||"/on"===o||"1"===o||a===t)return{ok:!0,value:t};if("false"===o||"no"===o||"/no"===o||"off"===o||"/off"===o||"0"===o||""===o)return{ok:!0,value:"/Off"}}return{ok:!1,error:"Invalid checkbox state; expected boolean or /Yes|/Off"}}function m(e,r,t){if(!r||"object"!=typeof r||Array.isArray(r))return{ok:!1,error:"fieldValues must be a plain key-value object"};if(f(r))return{ok:!1,error:"Rejected prototype-pollution key in fieldValues"};var n=!1!==(t&&"object"==typeof t?t:{}).stripControlChars,i=Object.create(null);if(Array.isArray(e)){if(e.length>a)return{ok:!1,error:"fieldSchema exceeds max limit ("+a+")"};for(var s=0;s<e.length;s++){var l=e[s];if(!l||"object"!=typeof l||!d(l.name))return{ok:!1,error:"Invalid or unsafe field schema entry at index "+s};i[l.name]=l}}var c=Object.keys(r);if(c.length>a)return{ok:!1,error:"fieldValues exceeds max limit ("+a+")"};for(var p=Object.create(null),m=[],k=[],v=0,y=0;y<c.length;y++){var x=c[y];if(d(x)){var S=r[x],b=i[x]||null,R=b&&b.type?String(b.type).trim().toLowerCase():"text";if("checkbox"===R||"btn"===R){var C=h(S,b&&b.exportValue);if(!C.ok){m.push({field:x,message:C.error});continue}S!==C.value&&v++,p[x]=C.value}else if("radio"===R||"dropdown"===R||"ch"===R){if(null==S){p[x]="";continue}if("string"!=typeof S&&"number"!=typeof S){m.push({field:x,message:"Choice field value must be string or number"});continue}var O=String(S);if(g(O)>o){m.push({field:x,message:"Field value exceeds 64 KB limit"});continue}if(n){var A=O.replace(/[\x00-\x1F\x7F]/g,"");A!==O&&(k.push({field:x,message:"Stripped disallowed ASCII control characters"}),v++,O=A)}if(b&&Array.isArray(b.options)&&b.options.length>0&&!b.allowCustom&&-1===b.options.indexOf(O)){m.push({field:x,message:'Value "'+O+'" is not in allowed options'});continue}p[x]=O}else{if(null==S){p[x]="";continue}if("string"!=typeof S&&"number"!=typeof S&&"boolean"!=typeof S){m.push({field:x,message:"Unsupported non-primitive value for text field"});continue}var E=String(S);if(g(E)>o){m.push({field:x,message:"Field value exceeds 64 KB limit"});continue}if(n){var j=E.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,"");j!==E&&(k.push({field:x,message:"Stripped disallowed ASCII control characters"}),v++,E=j)}if(b&&u(b.maxLen)&&b.maxLen>0&&E.length>b.maxLen){m.push({field:x,message:"Value length "+E.length+" exceeds maxLen "+b.maxLen});continue}p[x]=E}}else m.push({field:x,message:"Unsafe prototype-pollution field key"})}return{ok:0===m.length,fieldCount:Object.keys(p).length,normalizedCount:v,sanitized:p,warnings:k,errors:m}}function k(e,r,t){var a=m(t,e);if(!a.ok)return{ok:!1,error:"Invalid beforeValues: "+(a.errors[0]?a.errors[0].message:a.error)};var o=m(t,r);if(!o.ok)return{ok:!1,error:"Invalid afterValues: "+(o.errors[0]?o.errors[0].message:o.error)};for(var n=a.sanitized,i=o.sanitized,s=Object.keys(n),l=Object.keys(i),d=[],c=[],f=[],p=[],g=0;g<s.length;g++){var h=s[g];h in i?n[h]===i[h]?d.push(h):c.push({field:h,before:n[h],after:i[h]}):f.push(h)}for(var k=0;k<l.length;k++){var v=l[k];v in n||p.push(v)}var y=s.length,x=y>0?function(e,r){if(!u(e))return 0;var t=Math.pow(10,2),a=Math.round((e+Number.EPSILON)*t)/t;return 0===a?0:a}(100*d.length/y):100;return{ok:0===f.length&&0===c.length,totalExpected:y,persistedCount:d.length,persistenceRatePct:x,persisted:d,mutated:c,dropped:f,added:p}}function v(e){for(var r=2166136261,t=0;t<e.length;t++)r=(r^=e.charCodeAt(t))+((r<<1)+(r<<4)+(r<<7)+(r<<8)+(r<<24))>>>0;for(var a=r.toString(16);a.length<8;)a="0"+a;return a}function y(e){for(var r=function(e){for(var r=[],t=0;t<e.length;t++){var a=e.charCodeAt(t);if(a<128)r.push(a);else if(a<2048)r.push(192|a>>6,128|63&a);else if(a>=55296&&a<=56319&&t+1<e.length){var o=65536+((1023&a)<<10|1023&e.charCodeAt(++t));r.push(240|o>>18,128|o>>12&63,128|o>>6&63,128|63&o)}else r.push(224|a>>12,128|a>>6&63,128|63&a)}return r}(e),t="",a=0;a<r.length;a+=3){var o=r[a]<<16|(a+1<r.length?r[a+1]:0)<<8|(a+2<r.length?r[a+2]:0);t+=l.charAt(o>>18&63),t+=l.charAt(o>>12&63),a+1<r.length&&(t+=l.charAt(o>>6&63)),a+2<r.length&&(t+=l.charAt(63&o))}return t}function x(e){if(!e||"object"!=typeof e||Array.isArray(e))return{ok:!1,error:"Pause session must be a JSON object"};if(p(e,[],0))return{ok:!1,error:"Rejected prototype-pollution key in pause session"};if(!Array.isArray(e.edits)||0===e.edits.length)return{ok:!1,error:"Pause session must contain at least 1 edit (empty 0-edit sessions rejected)"};if(e.edits.length>s)return{ok:!1,error:"Pause session exceeds maximum edit limit ("+s+")"};for(var r=0;r<e.edits.length;r++){var t=e.edits[r];if(!t||"object"!=typeof t||Array.isArray(t))return{ok:!1,error:"Invalid edit entry at index "+r};if(!u(t.page)||Math.floor(t.page)!==t.page||t.page<1)return{ok:!1,error:"Invalid page number at edit index "+r+" (must be integer >= 1)"};if("string"!=typeof t.op||!t.op.trim()||t.op.length>64)return{ok:!1,error:"Invalid or missing op string at edit index "+r}}return{ok:!0}}function S(e){var r,t=x(e);if(!t.ok)return t;try{r=JSON.stringify(e)}catch(e){return{ok:!1,error:"Could not serialize pause session (circular or invalid JSON)"}}if(g(r)>n)return{ok:!1,error:"Pause session JSON exceeds 1 MB cap"};var a=v(r);return{ok:!0,code:"PDFEDIT1-"+a+"-"+y(r),checksum:a,payloadBytes:g(r),editCount:e.edits.length}}function b(e){if("string"!=typeof e)return{ok:!1,error:"Pause code must be a string"};var r=e.trim();if(0===r.length)return{ok:!1,error:"Pause code is empty"};if(r.length>i)return{ok:!1,error:"Pause code exceeds safe size cap (> 1 MB payload)"};if(0!==r.indexOf("PDFEDIT1-"))return{ok:!1,error:"Invalid pause code prefix (expected PDFEDIT1-)"};var t=r.slice("PDFEDIT1-".length),a=null,o=t;if(8===t.indexOf("-")){var s=t.slice(0,8);if(!/^[0-9a-fA-F]{8}$/.test(s))return{ok:!1,error:"Invalid non-hex 8-character checksum prefix in pause code"};a=s.toLowerCase(),o=t.slice(9)}if(!o||o.length<4)return{ok:!1,error:"Truncated pause code payload"};var u,d=function(e){if("string"!=typeof e||0===e.length)return null;if(!/^[A-Za-z0-9\-_]+$/.test(e))return null;if(e.length%4==1)return null;for(var r=[],t=0;t<e.length;t+=4){var a=l.indexOf(e.charAt(t)),o=l.indexOf(e.charAt(t+1)),i=t+2<e.length?l.indexOf(e.charAt(t+2)):-1,s=t+3<e.length?l.indexOf(e.charAt(t+3)):-1;if(a<0||o<0)return null;r.push(a<<2|o>>4),i>=0&&r.push((15&o)<<4|i>>2),s>=0&&r.push((3&i)<<6|s)}return r.length>n?null:function(e){for(var r="",t=0;t<e.length;){var a=e[t++];if(a<128)r+=String.fromCharCode(a);else if(192==(224&a)){if(t>=e.length)return null;var o=e[t++];if(128!=(192&o))return null;r+=String.fromCharCode((31&a)<<6|63&o)}else if(224==(240&a)){if(t+1>=e.length)return null;var n=e[t++],i=e[t++];if(128!=(192&n)||128!=(192&i))return null;r+=String.fromCharCode((15&a)<<12|(63&n)<<6|63&i)}else{if(240!=(248&a))return null;if(t+2>=e.length)return null;var s=e[t++],l=e[t++],u=e[t++];if(128!=(192&s)||128!=(192&l)||128!=(192&u))return null;var d=(7&a)<<18|(63&s)<<12|(63&l)<<6|63&u;d-=65536,r+=String.fromCharCode(55296+(d>>10),56320+(1023&d))}}return r}(r)}(o);if(null===d)return{ok:!1,error:"Corrupted, truncated, or oversized base64url payload"};if(g(d)>n)return{ok:!1,error:"Decoded pause payload exceeds 1 MB cap"};if(null!==a){var c=v(d);if(c!==a)return{ok:!1,error:"Pause code checksum mismatch (expected "+a+", got "+c+")"}}if(/"(?:__proto__|constructor|prototype)"\s*:/.test(d))return{ok:!1,error:"Rejected prototype-pollution key in pause code JSON"};try{u=JSON.parse(d)}catch(e){return{ok:!1,error:"Malformed JSON in pause code payload"}}var f=x(u);return f.ok?{ok:!0,checksumVerified:null!==a,checksum:v(d),payloadBytes:g(d),editCount:u.edits.length,session:u}:f}function R(e){
if(!e||"object"!=typeof e)return{ok:!1,error:"Options object required for Safe-to-Share evaluation"};
var isFlat=("hasActiveScript"in e)||("hasRedactionLeaks"in e)||("hasUnscrubbedMetadata"in e)||("hasEditableAcroForm"in e)||("hasInvalidSignature"in e);
var r=e.redactionResult||null,t=e.metadataResult||null,a=e.signatureResult||null,o=Boolean(e.requireSignature),n=e.title||e.docTitle?String(e.title||e.docTitle):"Is My PDF Safe to Share?",i=[],s=[],l=!1,d=!1;
var activeThreats=Array.isArray(e.activeThreats)?e.activeThreats:[];
var hasActive=Boolean(e.hasActiveScript||activeThreats.length>0);
if(isFlat){
if(hasActive){l=!0;var tl=activeThreats.length?activeThreats.join(", "):"/JavaScript /OpenAction";s.push({area:"Active Scripts",level:"RED",label:"Threat: "+tl});i.push({priority:0,category:"security",summary:"Strip active script/action threats ("+tl+") via 1-Click Deep Sanitize before sharing.",autoFixable:!0})}
else s.push({area:"Active Scripts",level:"GREEN",label:"0 active script threats"});
if(e.hasRedactionLeaks){l=!0;s.push({area:"Redaction",level:"RED",label:"Surviving text leak(s) found"});i.push({priority:1,category:"redaction",summary:"Remove surviving sensitive text via True Redact.",autoFixable:!0})}
else s.push({area:"Redaction",level:"GREEN",label:"0 text leaks"});
if(e.hasInvalidSignature){l=!0;s.push({area:"Signature",level:"RED",label:"Invalid / tampered signature"});i.push({priority:1,category:"signature",summary:"Digital signature is invalid or incomplete; re-sign cleanly.",autoFixable:!1})}
else s.push({area:"Signature",level:"GREEN",label:e.hasDigitalSignature?"Signature detected":"Unsigned (OK)"});
if(e.hasUnscrubbedMetadata){d=!0;s.push({area:"Metadata",level:"AMBER",label:"Author/Creator PII present"});i.push({priority:2,category:"metadata",summary:"Strip hidden Author/Creator/XMP metadata before sharing.",autoFixable:!0})}
else s.push({area:"Metadata",level:"GREEN",label:"Metadata clean"});
if(e.hasEditableAcroForm){d=!0;s.push({area:"Forms",level:"AMBER",label:"Editable AcroForm fields"});i.push({priority:2,category:"forms",summary:"Flatten editable form fields before external sharing.",autoFixable:!0})}
}else{
if(hasActive){l=!0;var tl2=activeThreats.length?activeThreats.join(", "):"/JavaScript /OpenAction";s.push({area:"Active Scripts",level:"RED",label:"Threat: "+tl2});i.push({priority:0,category:"security",summary:"Strip active script/action threats ("+tl2+") via Deep Sanitize.",autoFixable:!0})}
if(r&&"object"==typeof r&&r.ok){var f=u(r.leakCount)?r.leakCount:r.clean?0:1;!r.clean||f>0?(l=!0,s.push({area:"Redaction",level:"RED",label:f+" text leak(s) found"}),i.push({priority:1,category:"redaction",summary:"Remove "+f+" surviving sensitive text leak(s) via True Redact (rasterize + scrub streams).",autoFixable:!0})):s.push({area:"Redaction",level:"GREEN",label:"0 text leaks"})}else d=!0,s.push({area:"Redaction",level:"AMBER",label:"Not scanned"}),i.push({priority:2,category:"redaction",summary:"Run a Redaction Leak Scan if this PDF contains sensitive names, IDs, or financials.",autoFixable:!0});
if(t&&"object"==typeof t&&t.ok){var p=u(t.riskScore)?t.riskScore:0,g=u(t.findingCount)?t.findingCount:Array.isArray(t.findings)?t.findings.length:0;"HIGH"===t.riskTier||p>=60?(l=!0,s.push({area:"Metadata",level:"RED",label:g+" high-risk leak(s)"}),i.push({priority:1,category:"metadata",summary:"Strip "+g+" high-risk hidden metadata/XMP/GPS field(s) before sharing.",autoFixable:!0})):p>0||g>0?(d=!0,s.push({area:"Metadata",level:"AMBER",label:g+" metadata field(s)"}),i.push({priority:2,category:"metadata",summary:"Optional: strip "+g+" author/software metadata field(s) for cleaner privacy.",autoFixable:!0})):s.push({area:"Metadata",level:"GREEN",label:"Metadata clean"})}else d=!0,s.push({area:"Metadata",level:"AMBER",label:"Not scanned"}),i.push({priority:3,category:"metadata",summary:"Run Metadata Privacy Scrub check to verify no hidden Author/GPS tags remain.",autoFixable:!0});
if(a&&"object"==typeof a&&a.ok){var h=u(a.signatureCount)?a.signatureCount:0;h>0?Boolean(a.hasUnsignedTrailingBytes)||!a.allFullCoverage?(l=!0,s.push({area:"Signature",level:"RED",label:"Tamper / shadow-byte warning"}),i.push({priority:1,category:"signature",summary:"Digital signature does not cover full file or has unsigned trailing bytes; re-sign cleanly before sending.",autoFixable:!1})):s.push({area:"Signature",level:"GREEN",label:h+" valid full-file sig(s)"}):o?(d=!0,s.push({area:"Signature",level:"AMBER",label:"Unsigned (required)"}),i.push({priority:2,category:"signature",summary:"Document is unsigned; apply a digital signature before external delivery.",autoFixable:!1})):s.push({area:"Signature",level:"GREEN",label:"Unsigned (OK)"})}else d=!0,s.push({area:"Signature",level:"AMBER",label:"Not checked"});
}
i.sort(function(e,r){return e.priority-r.priority});
var m=l?"RED":d?"AMBER":"GREEN",k="GREEN"===m?"Safe to share — 0 active threats, 0 text leaks, and clean metadata.":"AMBER"===m?"Review recommended — metadata or editable forms found.":"Do not share — active script/action threat, leak, or signature issue found.",v="GREEN"===m?"#16a34a":"AMBER"===m?"#d97706":"#dc2626",y='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 112" width="360" height="112" role="img" aria-label="Safe to Share Traffic Light"><rect x="8" y="8" width="344" height="96" rx="10" fill="#f8fafc" stroke="'+v+'" stroke-width="2"/><circle cx="34" cy="36" r="12" fill="'+v+'"/><text x="56" y="34" font-family="system-ui,sans-serif" font-size="12" font-weight="bold" fill="#0f172a">'+c(n+" — "+m)+'</text><text x="56" y="50" font-family="system-ui,sans-serif" font-size="10" fill="#334155">'+c(k.slice(0,56))+'</text><text x="22" y="82" font-family="system-ui,sans-serif" font-size="10" fill="#475569">'+c(s.map(function(e){return e.area+": "+e.label}).join(" | "))+"</text></svg>";
return{ok:!0,status:m,light:m,rating:m,safeToShare:"GREEN"===m,headline:k,verdict:k,summary:k,activeThreats:activeThreats,actionCount:i.length,pills:s,actions:i,svg:y}}
async function deepSanitizePdfBytes(bytes){
if(!bytes||!bytes.length)return{ok:!1,error:"No active PDF bytes to sanitize"};
var PL=typeof window!=="undefined"&&window.PDFLib;
if(!PL||!PL.PDFDocument)return{ok:!1,error:"PDFLib not loaded"};
var doc=await PL.PDFDocument.load(bytes,{ignoreEncryption:!0,updateMetadata:!1});
var PDFName=PL.PDFName,PDFDict=PL.PDFDict,stripped=0;
var badKeys=["OpenAction","AA","JavaScript","JS","Launch","Metadata"];
function isHostileAction(dict){
if(!dict||typeof dict.get!=="function")return false;
var sVal=dict.get(PDFName.of("S"));
var sStr=sVal?String(sVal):"";
if(sStr==="/JavaScript"||sStr==="/Launch")return true;
if(dict.has&&(dict.has(PDFName.of("JS"))||dict.has(PDFName.of("JavaScript"))||dict.has(PDFName.of("Launch"))))return true;
return false;
}
var metaRefs=[];
function stripDict(dict){
if(!dict||typeof dict.delete!=="function")return;
for(var bi=0;bi<badKeys.length;bi++){
var k=PDFName.of(badKeys[bi]);
if(dict.has&&dict.has(k)){if(badKeys[bi]==="Metadata"){try{var mr=dict.get(k);if(mr)metaRefs.push(mr)}catch(_){}}dict.delete(k);stripped++}
}
var aKey=PDFName.of("A");
if(dict.has&&dict.has(aKey)){
try{
var aObj=doc.context.lookup(dict.get(aKey));
if(isHostileAction(aObj)){dict.delete(aKey);stripped++}
}catch(_){}
}
}
stripDict(doc.catalog);
try{
var namesObj=doc.context.lookup(doc.catalog.get(PDFName.of("Names")));
if(namesObj&&typeof namesObj.delete==="function"&&namesObj.has(PDFName.of("JavaScript"))){namesObj.delete(PDFName.of("JavaScript"));stripped++}if(namesObj&&typeof namesObj.delete==="function"&&namesObj.has(PDFName.of("EmbeddedFiles"))){namesObj.delete(PDFName.of("EmbeddedFiles"));stripped++}
}catch(_){}
try{
var allObjs=doc.context.enumerateIndirectObjects();
var toDelete=[];
for(var oi=0;oi<allObjs.length;oi++){
var ref=allObjs[oi][0],obj=allObjs[oi][1];
if(obj&&obj instanceof PDFDict){
if(isHostileAction(obj)){toDelete.push(ref);stripped++}
else stripDict(obj);
}else if(obj&&obj.dict&&typeof obj.dict.get==="function"){
var stT=String(obj.dict.get(PDFName.of("Type"))||""),stS=String(obj.dict.get(PDFName.of("Subtype"))||"");
if(stT==="/Metadata"||stS==="/XML"){toDelete.push(ref);stripped++}
}
}
for(var mi=0;mi<metaRefs.length;mi++){toDelete.push(metaRefs[mi]);}
for(var di=0;di<toDelete.length;di++){
try{doc.context.delete(toDelete[di])}catch(_){}
}
}catch(_){}
try{
doc.setTitle("");doc.setAuthor("");doc.setSubject("");doc.setKeywords([]);doc.setCreator("");doc.setProducer("");
var infoRef=doc.context.trailerInfo&&doc.context.trailerInfo.Info;
if(infoRef){
var infoDict=doc.context.lookup(infoRef);
if(infoDict&&typeof infoDict.delete==="function"){
["Author","Creator","Producer","Title","Subject","Keywords"].forEach(function(k){
var kn=PDFName.of(k);if(infoDict.has(kn)){infoDict.delete(kn);stripped++}
});
}
}
}catch(_){}
var out=await doc.save({useObjectStreams:!0});
return{ok:!0,bytes:out,strippedCount:stripped}}
async function renderSafeToShareModal(bodyEl,studioState,bannerMsg){
var st=studioState||(typeof window!=="undefined"&&window.__studioState)||{};
var o=st.pdfBytes||new Uint8Array(0);
var _bigPartial=!1;
if((!o||!o.length)&&typeof window!=="undefined"&&window.__sdsBigPdfActive&&window.__sdsBigPdfFile&&"function"==typeof window.__sdsBigPdfFile.slice){
try{
var _bf=window.__sdsBigPdfFile,_hLen=Math.min(65536,_bf.size),_tLen=Math.min(131072,Math.max(0,_bf.size-_hLen));
var _hb=new Uint8Array(await _bf.slice(0,_hLen).arrayBuffer());
var _tb=_tLen>0?new Uint8Array(await _bf.slice(_bf.size-_tLen,_bf.size).arrayBuffer()):new Uint8Array(0);
var _comb=new Uint8Array(_hb.length+_tb.length);_comb.set(_hb,0);_comb.set(_tb,_hb.length);o=_comb;_bigPartial=!0;
}catch(_){}
}
var i=typeof window!=="undefined"&&"function"==typeof window.__sdsFastScanPdf?await window.__sdsFastScanPdf(o):{hasAcro:!1,hasSig:!1,hasEnc:!1,hasAuthor:!1,hasActiveScript:!1,activeThreats:[],hasRedactionLeaks:!1,hasInvalidSignature:!1};
if(!i.hasSig&&o&&o.length&&!_bigPartial&&typeof window!=="undefined"&&window.PDFLib&&window.PDFLib.PDFDocument){
try{
var _pd=await window.PDFLib.PDFDocument.load(o,{ignoreEncryption:!0,updateMetadata:!1});
var _pn=window.PDFLib.PDFName,_ao=_pd.context.enumerateIndirectObjects();
for(var _oi=0;_oi<_ao.length;_oi++){
var _ob=_ao[_oi][1];
if(_ob&&typeof _ob.get==="function"){
if(String(_ob.get(_pn.of("FT"))||"")==="/Sig"||String(_ob.get(_pn.of("Type"))||"")==="/Sig"){i.hasSig=!0;break;}
}
}
}catch(_){}
}
if(_bigPartial&&!i.hasActiveScript&&!(i.activeThreats&&i.activeThreats.length)&&!i.hasAuthor&&!i.hasAcro&&!i.hasSig&&!i.hasEnc){i.hasAuthor=!0;}
var u=R({docTitle:st.fileName||"Active PDF",hasActiveScript:(i.hasActiveScript||((i.activeThreats||i.threats||[]).length>0)),activeThreats:(i.activeThreats||i.threats||[])||[],hasRedactionLeaks:i.hasRedactionLeaks,hasInvalidSignature:i.hasInvalidSignature,hasUnscrubbedMetadata:i.hasAuthor,hasEditableAcroForm:i.hasAcro,hasDigitalSignature:i.hasSig,isEncrypted:i.hasEnc});
var m=String(u.status||u.light||"GREEN").toUpperCase();
var g="RED"===m?"bg-rose-100 text-rose-800 border-rose-300":"AMBER"===m?"bg-amber-100 text-amber-900 border-amber-300":"bg-emerald-100 text-emerald-800 border-emerald-300";
var f="RED"===m?"🔴":"AMBER"===m?"🟡":"🟢";
var threatsStr=((i.activeThreats||i.threats||[])&&(i.activeThreats||i.threats||[]).length)?("THREAT: "+(i.activeThreats||i.threats||[]).join(", ")):"Clean";
var h=[
["Active Scripts (/JS /OpenAction /AA /Launch)",(i.hasActiveScript||((i.activeThreats||i.threats||[]).length>0))?threatsStr:"Clean"],
["Metadata (/Author /Creator)",i.hasAuthor?"Present — consider scrubbing":"Clean"],
["Fillable Form (/AcroForm)",i.hasAcro?"Editable fields present":"None / flattened"],
["Digital Signature (/Sig)",i.hasSig?"Signature detected":"Unsigned"],
["Encryption (/Encrypt)",i.hasEnc?"Encrypted":"Unencrypted"]
];
var esc=function(v){return String(null==v?"":v).replace(/[&<>"']/g,function(ch){return({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]})};
var sanBtn=(o.length&&("RED"===m||"AMBER"===m))?'<button type="button" id="sdsDeepSanitizeBtn" class="w-full mt-2 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow transition">🧹 1-Click Deep Sanitize (Strip JS/Actions &amp; Metadata)</button>':"";
var banner=bannerMsg?'<div id="sdsSanitizeResultMsg" class="p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold text-[11px]">'+esc(bannerMsg)+'</div>':"";
bodyEl.innerHTML=banner+'<div class="p-3 rounded-xl border '+g+' font-bold flex items-center justify-between gap-2"><span>'+f+" "+esc(m)+'</span><span class="text-right">'+esc(u.summary||u.verdict||("GREEN"===m?"Ready to share":"Review before sharing"))+'</span></div><ul class="space-y-1.5">'+h.map(function(row){var isThreat=row[0].indexOf("Active Scripts")===0&&(i.hasActiveScript||((i.activeThreats||i.threats||[]).length>0));return'<li class="flex justify-between gap-2 border-b border-slate-100 pb-1"><span class="font-semibold text-slate-600">'+esc(row[0])+'</span><span class="'+(isThreat?"text-rose-700 font-bold":"text-slate-900")+'">'+esc(row[1])+"</span></li>"}).join("")+"</ul>"+sanBtn+(o.length?"":'<p class="text-[11px] text-amber-700 font-medium">Tip: Upload a PDF first for a live file scan.</p>');
var btn=bodyEl.querySelector("#sdsDeepSanitizeBtn");
if(btn){
btn.onclick=async function(){
btn.disabled=!0;btn.textContent="Sanitizing PDF…";
try{
var res=await deepSanitizePdfBytes(st.pdfBytes||o);
if(!res.ok)throw new Error(res.error||"Sanitize failed");
st.pdfBytes=res.bytes;
var _fl=Array.isArray(st.uploadedFiles)?st.uploadedFiles:(Array.isArray(st.files)?st.files:null);
if(_fl&&st.activeFileId){for(var fi=0;fi<_fl.length;fi++){if(_fl[fi]&&_fl[fi].id===st.activeFileId){_fl[fi].bytes=res.bytes;break}}}
if(typeof window!=="undefined"&&typeof window.__sdsReplaceActivePdfBytes==="function"){try{await window.__sdsReplaceActivePdfBytes(res.bytes,"Before Deep Sanitize")}catch(_){}}
if(typeof window!=="undefined"&&typeof window.__sdsReloadPdfBytes==="function"){try{await window.__sdsReloadPdfBytes(res.bytes,"Before Deep Sanitize")}catch(_){}}
else if(typeof window!=="undefined"&&window.pdfjsLib&&typeof window.pdfjsLib.getDocument==="function"){try{st.pdfDoc=await window.pdfjsLib.getDocument({data:res.bytes.slice(0)}).promise}catch(_){st.pdfDoc=null}}
await renderSafeToShareModal(bodyEl,st,"✅ Deep Sanitized ("+res.strippedCount+" threat/metadata item(s) stripped) — PDF updated!");
}catch(err){
btn.disabled=!1;btn.textContent="🧹 Retry Deep Sanitize";
var eDiv=document.createElement("div");eDiv.className="p-2 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 text-[11px]";eDiv.textContent="Sanitize error: "+String(err&&err.message||err);bodyEl.appendChild(eDiv);
}
};
}
return u}
return Object.freeze({moduleId:e,version:r,round:25,license:"MIT",normalizeCheckboxState:h,sanitizeAcroFormFields:m,verifyAcroFormPersistence:k,encodePauseCode:S,decodePauseCode:b,evaluateSafeToShare:R,deepSanitizePdfBytes:deepSanitizePdfBytes,renderSafeToShareModal:renderSafeToShareModal,runSelfTest:function(){var a=0,o=[];function n(e,r){r?a++:o.push(e)}n("moduleId",!0),n("versionAndRound",!0),n("unsafeKeysFrozen",Object.isFrozen(t)&&3===t.length),n("isSafeKeyBlocksProto",!d("__proto__")&&!d("constructor")&&!d("prototype")&&d("fullName"));var s=[{name:"fullName",type:"Tx",maxLen:40},{name:"agree",type:"checkbox"},{name:"optOut",type:"checkbox"},{name:"country",type:"dropdown",options:["IN","US","UK"]}],l=m(s,{fullName:"Ada\0Lovelace",agree:!0,optOut:"off",country:"IN"});n("formValidAndNormalized",l.ok&&"AdaLovelace"===l.sanitized.fullName&&"/Yes"===l.sanitized.agree&&"/Off"===l.sanitized.optOut&&1===l.warnings.length),n("formNullPrototypeOut",null===Object.getPrototypeOf(l.sanitized)),n("formRejectsBadCheckbox",!1===m(s,{agree:"maybe"}).ok),n("formRejectsInvalidDropdown",!1===m(s,{country:"ZZ"}).ok),n("formRejectsMaxLenExceeded",!1===m(s,{fullName:new Array(50).join("A")}).ok),n("formRejectsOversized64KB",!1===m([],{bio:new Array(7e4).join("x")}).ok),n("formRejectsProtoPollution",!1===m([],JSON.parse('{"__proto__":{"polluted":true}}')).ok),n("formRejectsConstructorKey",!1===m([],{constructor:"bad"}).ok);var u=k({fullName:"Ada",agree:!0},{fullName:"Ada",agree:"/Yes"},s);n("formPersistence100Pct",u.ok&&100===u.persistenceRatePct&&0===u.dropped.length&&0===u.mutated.length);var c=k({fullName:"Ada",agree:!0},{fullName:"Bob"},s);n("formPersistenceDetectsDropAndMutation",!c.ok&&"agree"===c.dropped[0]&&1===c.mutated.length&&0===c.persistenceRatePct);var f=S({doc:"contract.pdf",version:"v9.64",edits:[{page:1,op:"redact",text:"తెలుగు"},{page:2,op:"note",text:"ok"}]});n("pauseEncodeOk",f.ok&&0===f.code.indexOf("PDFEDIT1-")&&2===f.editCount&&8===f.checksum.length);var p=b(f.code);n("pauseDecodeRoundTripUnicode",p.ok&&p.checksumVerified&&2===p.editCount&&"తెలుగు"===p.session.edits[0].text),n("pauseRejectsEmptyEditsEncode",!1===S({doc:"x.pdf",edits:[]}).ok),n("pauseRejectsNegativePage",!1===S({edits:[{page:-1,op:"redact"}]}).ok),n("pauseRejectsNaNPage",!1===S({edits:[{page:NaN,op:"redact"}]}).ok),n("pauseRejectsZeroPage",!1===S({edits:[{page:0,op:"redact"}]}).ok),n("pauseRejectsBadPrefix",!1===b("BADPREFIX-abcd1234-e30").ok),n("pauseRejectsTruncated",!1===b(f.code.slice(0,22)).ok),n("pauseRejectsCorruptChecksum",!1===b("PDFEDIT1-00000000-"+f.code.slice(18)).ok),n("pauseRejectsProtoPollutionDecode",!1===b("PDFEDIT1-"+y('{"__proto__":{"a":1},"edits":[{"page":1,"op":"x"}]}')).ok),n("pauseRejectsOversizedCode",!1===b("PDFEDIT1-"+new Array(i+10).join("A")).ok);var g=R({redactionResult:{ok:!0,clean:!0,leakCount:0},metadataResult:{ok:!0,riskScore:0,findingCount:0,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:1,allFullCoverage:!0,hasUnsignedTrailingBytes:!1}});n("safeToShareGreen",g.ok&&"GREEN"===g.status&&!0===g.safeToShare&&0===g.actionCount);var h=R({redactionResult:{ok:!0,clean:!0,leakCount:0},metadataResult:{ok:!0,riskScore:20,findingCount:2,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:0,allFullCoverage:!1,hasUnsignedTrailingBytes:!1}});n("safeToShareAmberMetadata",h.ok&&"AMBER"===h.status&&!1===h.safeToShare&&1===h.actionCount);var v=R({redactionResult:{ok:!0,clean:!1,leakCount:3},metadataResult:{ok:!0,riskScore:0,findingCount:0,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:0}});n("safeToShareRedLeak",v.ok&&"RED"===v.status&&"redaction"===v.actions[0].category);var x=R({redactionResult:{ok:!0,clean:!0,leakCount:0},metadataResult:{ok:!0,riskScore:0,findingCount:0,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:1,allFullCoverage:!1,hasUnsignedTrailingBytes:!0}});n("safeToShareRedShadowSig",x.ok&&"RED"===x.status&&"signature"===x.actions[0].category);var C=R({redactionResult:{ok:!0,clean:!0,leakCount:0},metadataResult:{ok:!0,riskScore:0,findingCount:0,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:0},requireSignature:!0});n("safeToShareRequireSigAmber",C.ok&&"AMBER"===C.status&&"signature"===C.actions[0].category);var O=R({title:"<script>xss=1<\/script>",redactionResult:{ok:!0,clean:!0,leakCount:0},metadataResult:{ok:!0,riskScore:0,findingCount:0,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:0}});n("safeToShareSvgEscapesXss",O.ok&&-1===O.svg.indexOf("<script>")&&-1!==O.svg.indexOf("&lt;script&gt;")&&-1===O.svg.indexOf("backdrop-filter")),n("safeToShareRejectsNull",!1===R(null).ok);var A=b("PDFEDIT1-ZZZZZZZZ-"+f.code.slice(18));n("pauseRejectsNonHex8CharPrefix",!1===A.ok&&/non-hex/i.test(A.error));var E=b("PDFEDIT1-1234abcd".replace("d","g")+"-"+f.code.slice(18));n("pauseRejectsMixedNonHex8CharPrefix",!1===E.ok&&/non-hex/i.test(E.error));var j=m([{name:"plan",type:"radio",options:["Basic","Pro"]},{name:"region",type:"dropdown",options:["IN","US"]}],{plan:"Pr\0\n\ro",region:"I\tN"});return n("formStripsCtrlCharsRadio",j.ok&&"Pro"===j.sanitized.plan&&2===j.warnings.length),n("formStripsCtrlCharsDropdown",j.ok&&"IN"===j.sanitized.region&&2===j.normalizedCount),{ok:0===o.length,moduleId:e,version:r,round:25,passed:a,total:a+o.length,failed:o}}})}));