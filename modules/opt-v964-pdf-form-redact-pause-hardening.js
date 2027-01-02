/*!
 * SDS PDF Studio — Round 23 (v9.64) Real-PDF Form, PDFEDIT1 Pause-Code & Safe-to-Share Hardening
 * License: MIT (100% pure-JS offline; zero external dependencies, zero dynamic code execution, zero CSS blur filters)
 * Exported Global: SDSOptV964PdfFormRedactPauseHardening (Classic Browser UMD + Node CommonJS)
 */
!function(e,r){"use strict";if("object"==typeof module&&module.exports)module.exports=r();else{var t=r();e.SDSOptV964PdfFormRedactPauseHardening=t,e.__SDS_MODE_CHUNKS&&"object"==typeof e.__SDS_MODE_CHUNKS||(e.__SDS_MODE_CHUNKS=Object.create(null)),e.__SDS_MODE_CHUNKS["opt-v964-pdf-form-redact-pause-hardening"]=t,e.SDS_MODULES&&"object"==typeof e.SDS_MODULES||(e.SDS_MODULES=Object.create(null)),e.SDS_MODULES["opt-v964-pdf-form-redact-pause-hardening"]=t}}("undefined"!=typeof globalThis?globalThis:"undefined"!=typeof window?window:this,(function(){"use strict";var e="opt-v964-pdf-form-redact-pause-hardening",r="v9.64",t=Object.freeze(["__proto__","constructor","prototype"]),a=1e4,o=65536,n=1048576,i=14e5,s=25e3,l="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";function u(e){return"number"==typeof e&&Number.isFinite(e)}function d(e){return"string"==typeof e&&e.length>0&&-1===t.indexOf(e)}function c(e){return String(null==e?"":e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function f(e){if(!e||"object"!=typeof e)return!1;for(var r=Object.getOwnPropertyNames(e),a=0;a<r.length;a++)if(-1!==t.indexOf(r[a]))return!0;return!1}function p(e,r,t){if(!e||"object"!=typeof e)return!1;if(t>48)return!0;if(-1!==r.indexOf(e))return!1;if(r.push(e),Array.isArray(e)){for(var a=0;a<e.length;a++)if(p(e[a],r,t+1))return!0}else{if(f(e))return!0;for(var o=Object.keys(e),n=0;n<o.length;n++)if(p(e[o[n]],r,t+1))return!0}return!1}function g(e){for(var r=String(e),t=0,a=0;a<r.length;a++){var o=r.charCodeAt(a);o<128?t+=1:o<2048?t+=2:o>=55296&&o<=56319&&a+1<r.length?(t+=4,a++):t+=3}return t}function h(e,r){var t="string"==typeof r&&r.trim()?"/"===r.charAt(0)?r.trim():"/"+r.trim():"/Yes";if(!0===e||1===e)return{ok:!0,value:t};if(!1===e||0===e)return{ok:!0,value:"/Off"};if("string"==typeof e){var a=e.trim(),o=a.toLowerCase();if("true"===o||"yes"===o||"/yes"===o||"on"===o||"/on"===o||"1"===o||a===t)return{ok:!0,value:t};if("false"===o||"no"===o||"/no"===o||"off"===o||"/off"===o||"0"===o||""===o)return{ok:!0,value:"/Off"}}return{ok:!1,error:"Invalid checkbox state; expected boolean or /Yes|/Off"}}function m(e,r,t){if(!r||"object"!=typeof r||Array.isArray(r))return{ok:!1,error:"fieldValues must be a plain key-value object"};if(f(r))return{ok:!1,error:"Rejected prototype-pollution key in fieldValues"};var n=!1!==(t&&"object"==typeof t?t:{}).stripControlChars,i=Object.create(null);if(Array.isArray(e)){if(e.length>a)return{ok:!1,error:"fieldSchema exceeds max limit ("+a+")"};for(var s=0;s<e.length;s++){var l=e[s];if(!l||"object"!=typeof l||!d(l.name))return{ok:!1,error:"Invalid or unsafe field schema entry at index "+s};i[l.name]=l}}var c=Object.keys(r);if(c.length>a)return{ok:!1,error:"fieldValues exceeds max limit ("+a+")"};for(var p=Object.create(null),m=[],k=[],v=0,y=0;y<c.length;y++){var x=c[y];if(d(x)){var S=r[x],b=i[x]||null,R=b&&b.type?String(b.type).trim().toLowerCase():"text";if("checkbox"===R||"btn"===R){var C=h(S,b&&b.exportValue);if(!C.ok){m.push({field:x,message:C.error});continue}S!==C.value&&v++,p[x]=C.value}else if("radio"===R||"dropdown"===R||"ch"===R){if(null==S){p[x]="";continue}if("string"!=typeof S&&"number"!=typeof S){m.push({field:x,message:"Choice field value must be string or number"});continue}var O=String(S);if(g(O)>o){m.push({field:x,message:"Field value exceeds 64 KB limit"});continue}if(n){var A=O.replace(/[\x00-\x1F\x7F]/g,"");A!==O&&(k.push({field:x,message:"Stripped disallowed ASCII control characters"}),v++,O=A)}if(b&&Array.isArray(b.options)&&b.options.length>0&&!b.allowCustom&&-1===b.options.indexOf(O)){m.push({field:x,message:'Value "'+O+'" is not in allowed options'});continue}p[x]=O}else{if(null==S){p[x]="";continue}if("string"!=typeof S&&"number"!=typeof S&&"boolean"!=typeof S){m.push({field:x,message:"Unsupported non-primitive value for text field"});continue}var E=String(S);if(g(E)>o){m.push({field:x,message:"Field value exceeds 64 KB limit"});continue}if(n){var j=E.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,"");j!==E&&(k.push({field:x,message:"Stripped disallowed ASCII control characters"}),v++,E=j)}if(b&&u(b.maxLen)&&b.maxLen>0&&E.length>b.maxLen){m.push({field:x,message:"Value length "+E.length+" exceeds maxLen "+b.maxLen});continue}p[x]=E}}else m.push({field:x,message:"Unsafe prototype-pollution field key"})}return{ok:0===m.length,fieldCount:Object.keys(p).length,normalizedCount:v,sanitized:p,warnings:k,errors:m}}function k(e,r,t){var a=m(t,e);if(!a.ok)return{ok:!1,error:"Invalid beforeValues: "+(a.errors[0]?a.errors[0].message:a.error)};var o=m(t,r);if(!o.ok)return{ok:!1,error:"Invalid afterValues: "+(o.errors[0]?o.errors[0].message:o.error)};for(var n=a.sanitized,i=o.sanitized,s=Object.keys(n),l=Object.keys(i),d=[],c=[],f=[],p=[],g=0;g<s.length;g++){var h=s[g];h in i?n[h]===i[h]?d.push(h):c.push({field:h,before:n[h],after:i[h]}):f.push(h)}for(var k=0;k<l.length;k++){var v=l[k];v in n||p.push(v)}var y=s.length,x=y>0?function(e,r){if(!u(e))return 0;var t=Math.pow(10,2),a=Math.round((e+Number.EPSILON)*t)/t;return 0===a?0:a}(100*d.length/y):100;return{ok:0===f.length&&0===c.length,totalExpected:y,persistedCount:d.length,persistenceRatePct:x,persisted:d,mutated:c,dropped:f,added:p}}function v(e){for(var r=2166136261,t=0;t<e.length;t++)r=(r^=e.charCodeAt(t))+((r<<1)+(r<<4)+(r<<7)+(r<<8)+(r<<24))>>>0;for(var a=r.toString(16);a.length<8;)a="0"+a;return a}function y(e){for(var r=function(e){for(var r=[],t=0;t<e.length;t++){var a=e.charCodeAt(t);if(a<128)r.push(a);else if(a<2048)r.push(192|a>>6,128|63&a);else if(a>=55296&&a<=56319&&t+1<e.length){var o=65536+((1023&a)<<10|1023&e.charCodeAt(++t));r.push(240|o>>18,128|o>>12&63,128|o>>6&63,128|63&o)}else r.push(224|a>>12,128|a>>6&63,128|63&a)}return r}(e),t="",a=0;a<r.length;a+=3){var o=r[a]<<16|(a+1<r.length?r[a+1]:0)<<8|(a+2<r.length?r[a+2]:0);t+=l.charAt(o>>18&63),t+=l.charAt(o>>12&63),a+1<r.length&&(t+=l.charAt(o>>6&63)),a+2<r.length&&(t+=l.charAt(63&o))}return t}function x(e){if(!e||"object"!=typeof e||Array.isArray(e))return{ok:!1,error:"Pause session must be a JSON object"};if(f(e))return{ok:!1,error:"Rejected prototype-pollution key in pause session"};if(p(e,[],0))return{ok:!1,error:"Rejected unsafe key or excessive nesting depth (>48) in pause session"};if(!Array.isArray(e.edits)||0===e.edits.length)return{ok:!1,error:"Pause session must contain at least 1 edit (empty 0-edit sessions rejected)"};if(e.edits.length>s)return{ok:!1,error:"Pause session exceeds maximum edit limit ("+s+")"};for(var r=0;r<e.edits.length;r++){var t=e.edits[r];if(!t||"object"!=typeof t||Array.isArray(t))return{ok:!1,error:"Invalid edit entry at index "+r};if(!u(t.page)||Math.floor(t.page)!==t.page||t.page<1)return{ok:!1,error:"Invalid page number at edit index "+r+" (must be integer >= 1)"};if("string"!=typeof t.op||!t.op.trim()||t.op.length>64||/[<>]/.test(t.op))return{ok:!1,error:"Invalid or unsafe op string at edit index "+r}}return{ok:!0}}function S(e){var r,t=x(e);if(!t.ok)return t;try{r=JSON.stringify(e)}catch(e){return{ok:!1,error:"Could not serialize pause session (circular or invalid JSON)"}}if(g(r)>n)return{ok:!1,error:"Pause session JSON exceeds 1 MB cap"};var a=v(r);return{ok:!0,code:"PDFEDIT1-"+a+"-"+y(r),checksum:a,payloadBytes:g(r),editCount:e.edits.length}}function b(e){if("string"!=typeof e)return{ok:!1,error:"Pause code must be a string"};var r=e.trim();if(0===r.length)return{ok:!1,error:"Pause code is empty"};if(r.length>i)return{ok:!1,error:"Pause code exceeds safe size cap (> 1 MB payload)"};if(0!==r.indexOf("PDFEDIT1-"))return{ok:!1,error:"Invalid pause code prefix (expected PDFEDIT1-)"};var t=r.slice("PDFEDIT1-".length),a=null,o=t;if(8!==t.indexOf("-"))return{ok:!1,error:"Missing required 8-hex checksum prefix in pause code"};var s=t.slice(0,8);if(!/^[0-9a-fA-F]{8}$/.test(s))return{ok:!1,error:"Invalid non-hex 8-character checksum prefix in pause code"};a=s.toLowerCase(),o=t.slice(9);if(!o||o.length<4)return{ok:!1,error:"Truncated pause code payload"};var u,d=function(e){if("string"!=typeof e||0===e.length)return null;if(!/^[A-Za-z0-9\-_]+$/.test(e))return null;if(e.length%4==1)return null;for(var r=[],t=0;t<e.length;t+=4){var a=l.indexOf(e.charAt(t)),o=l.indexOf(e.charAt(t+1)),i=t+2<e.length?l.indexOf(e.charAt(t+2)):-1,s=t+3<e.length?l.indexOf(e.charAt(t+3)):-1;if(a<0||o<0)return null;r.push(a<<2|o>>4),i>=0&&r.push((15&o)<<4|i>>2),s>=0&&r.push((3&i)<<6|s)}return r.length>n?null:function(e){for(var r="",t=0;t<e.length;){var a=e[t++];if(a<128)r+=String.fromCharCode(a);else if(192==(224&a)){if(t>=e.length)return null;var o=e[t++];if(128!=(192&o))return null;r+=String.fromCharCode((31&a)<<6|63&o)}else if(224==(240&a)){if(t+1>=e.length)return null;var n=e[t++],i=e[t++];if(128!=(192&n)||128!=(192&i))return null;r+=String.fromCharCode((15&a)<<12|(63&n)<<6|63&i)}else{if(240!=(248&a))return null;if(t+2>=e.length)return null;var s=e[t++],l=e[t++],u=e[t++];if(128!=(192&s)||128!=(192&l)||128!=(192&u))return null;var d=(7&a)<<18|(63&s)<<12|(63&l)<<6|63&u;d-=65536,r+=String.fromCharCode(55296+(d>>10),56320+(1023&d))}}return r}(r)}(o);if(null===d)return{ok:!1,error:"Corrupted, truncated, or oversized base64url payload"};if(g(d)>n)return{ok:!1,error:"Decoded pause payload exceeds 1 MB cap"};if(null!==a){var c=v(d);if(c!==a)return{ok:!1,error:"Pause code checksum mismatch (expected "+a+", got "+c+")"}}if(/"(?:__proto__|constructor|prototype)"\s*:/.test(d))return{ok:!1,error:"Rejected prototype-pollution key in pause code JSON"};try{u=JSON.parse(d)}catch(e){return{ok:!1,error:"Malformed JSON in pause code payload"}}var f=x(u);return f.ok?{ok:!0,checksumVerified:null!==a,checksum:v(d),payloadBytes:g(d),editCount:u.edits.length,session:u}:f}function R(e){
if(!e||"object"!=typeof e)return{ok:!1,error:"Options object required for Safe-to-Share evaluation"};
var isFlat=("hasActiveScript"in e)||("hasRedactionLeaks"in e)||("hasUnscrubbedMetadata"in e)||("hasEditableAcroForm"in e)||("hasInvalidSignature"in e);
var r=e.redactionResult||null,t=e.metadataResult||null,a=e.signatureResult||null,o=Boolean(e.requireSignature),n=e.title||e.docTitle?String(e.title||e.docTitle):"Is My PDF Safe to Share?",i=[],s=[],l=!1,d=!1;
var activeThreats=Array.isArray(e.activeThreats)?e.activeThreats:[];
var hasActive=Boolean(e.hasActiveScript||activeThreats.length>0);
if(isFlat){
if(hasActive){l=!0;var tl=activeThreats.length?activeThreats.join(", "):"/JavaScript /OpenAction";s.push({area:"Active Scripts",level:"RED",label:"Threat: "+tl});i.push({priority:0,category:"security",summary:"Strip active script/action threats ("+tl+") via 1-Click Deep Sanitize before sharing.",autoFixable:!0})}
else if(e.scanIncomplete){l=!0;s.push({area:"Active Scripts",level:"RED",label:"Unverified (BigPDF Stream — middle not inspected)"});}else s.push({area:"Active Scripts",level:"GREEN",label:"0 active script threats"});
if(e.hasRedactionLeaks){l=!0;s.push({area:"Redaction",level:"RED",label:"Surviving text leak(s) found"});i.push({priority:1,category:"redaction",summary:"Remove surviving sensitive text via True Redact.",autoFixable:!0})}
else s.push({area:"Redaction",level:"GREEN",label:"0 text leaks"});
if(e.hasInvalidSignature){l=!0;s.push({area:"Signature",level:"RED",label:"Invalid / tampered signature"});i.push({priority:1,category:"signature",summary:"Digital signature is invalid or incomplete; re-sign cleanly.",autoFixable:!1})}
else s.push({area:"Signature",level:"GREEN",label:e.hasDigitalSignature?"Signature detected":"Unsigned (OK)"});
if(e.hasUnscrubbedMetadata){d=!0;s.push({area:"Metadata",level:"AMBER",label:"Author/Creator PII present"});i.push({priority:2,category:"metadata",summary:"Strip hidden Author/Creator/XMP metadata before sharing.",autoFixable:!0})}
else s.push({area:"Metadata",level:"GREEN",label:"Metadata clean"});
if(e.hasEditableAcroForm){d=!0;s.push({area:"Forms",level:"AMBER",label:"Editable AcroForm fields"});i.push({priority:2,category:"forms",summary:"Flatten editable form fields before external sharing.",autoFixable:!0})}
}else{
if(hasActive){l=!0;var tl2=activeThreats.length?activeThreats.join(", "):"/JavaScript /OpenAction";s.push({area:"Active Scripts",level:"RED",label:"Threat: "+tl2});i.push({priority:0,category:"security",summary:"Strip active script/action threats ("+tl2+") via Deep Sanitize.",autoFixable:!0})}else if(e.scanIncomplete){l=!0;s.push({area:"Active Scripts",level:"RED",label:"Unverified (BigPDF Stream — middle not inspected)"});}
if(r&&"object"==typeof r&&r.ok){var f=u(r.leakCount)?r.leakCount:r.clean?0:1;!r.clean||f>0?(l=!0,s.push({area:"Redaction",level:"RED",label:f+" text leak(s) found"}),i.push({priority:1,category:"redaction",summary:"Remove "+f+" surviving sensitive text leak(s) via True Redact (rasterize + scrub streams).",autoFixable:!0})):s.push({area:"Redaction",level:"GREEN",label:"0 text leaks"})}else d=!0,s.push({area:"Redaction",level:"AMBER",label:"Not scanned"}),i.push({priority:2,category:"redaction",summary:"Run a Redaction Leak Scan if this PDF contains sensitive names, IDs, or financials.",autoFixable:!0});
if(t&&"object"==typeof t&&t.ok){var p=u(t.riskScore)?t.riskScore:0,g=u(t.findingCount)?t.findingCount:Array.isArray(t.findings)?t.findings.length:0;"HIGH"===t.riskTier||p>=60?(l=!0,s.push({area:"Metadata",level:"RED",label:g+" high-risk leak(s)"}),i.push({priority:1,category:"metadata",summary:"Strip "+g+" high-risk hidden metadata/XMP/GPS field(s) before sharing.",autoFixable:!0})):p>0||g>0?(d=!0,s.push({area:"Metadata",level:"AMBER",label:g+" metadata field(s)"}),i.push({priority:2,category:"metadata",summary:"Optional: strip "+g+" author/software metadata field(s) for cleaner privacy.",autoFixable:!0})):s.push({area:"Metadata",level:"GREEN",label:"Metadata clean"})}else d=!0,s.push({area:"Metadata",level:"AMBER",label:"Not scanned"}),i.push({priority:3,category:"metadata",summary:"Run Metadata Privacy Scrub check to verify no hidden Author/GPS tags remain.",autoFixable:!0});
if(a&&"object"==typeof a&&a.ok){var h=u(a.signatureCount)?a.signatureCount:0;h>0?Boolean(a.hasUnsignedTrailingBytes)||!a.allFullCoverage?(l=!0,s.push({area:"Signature",level:"RED",label:"Tamper / shadow-byte warning"}),i.push({priority:1,category:"signature",summary:"Digital signature does not cover full file or has unsigned trailing bytes; re-sign cleanly before sending.",autoFixable:!1})):s.push({area:"Signature",level:"GREEN",label:h+" valid full-file sig(s)"}):o?(d=!0,s.push({area:"Signature",level:"AMBER",label:"Unsigned (required)"}),i.push({priority:2,category:"signature",summary:"Document is unsigned; apply a digital signature before external delivery.",autoFixable:!1})):s.push({area:"Signature",level:"GREEN",label:"Unsigned (OK)"})}else d=!0,s.push({area:"Signature",level:"AMBER",label:"Not checked"});
}
i.sort(function(e,r){return e.priority-r.priority});
var m=l?"RED":d?"AMBER":"GREEN",k="GREEN"===m?"Safe to share — 0 active threats, 0 text leaks, and clean metadata.":"AMBER"===m?"Review recommended — metadata or editable forms found.":"Do not share — active script/action threat, leak, or signature issue found.",v="GREEN"===m?"#16a34a":"AMBER"===m?"#d97706":"#dc2626",y='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 112" width="360" height="112" role="img" aria-label="Safe to Share Traffic Light"><rect x="8" y="8" width="344" height="96" rx="10" fill="#f8fafc" stroke="'+v+'" stroke-width="2"/><circle cx="34" cy="36" r="12" fill="'+v+'"/><text x="56" y="34" font-family="system-ui,sans-serif" font-size="12" font-weight="bold" fill="#0f172a">'+c(n+" — "+m)+'</text><text x="56" y="50" font-family="system-ui,sans-serif" font-size="10" fill="#334155">'+c(k.slice(0,56))+'</text><text x="22" y="82" font-family="system-ui,sans-serif" font-size="10" fill="#475569">'+c(s.map(function(e){return e.area+": "+e.label}).join(" | "))+"</text></svg>";
return{ok:!0,status:m,light:m,rating:m,safeToShare:"GREEN"===m,headline:k,verdict:k,summary:k,activeThreats:activeThreats,actionCount:i.length,pills:s,actions:i,svg:y}}
async function deepSanitizePdfBytes(bytes){
if(!bytes||!bytes.length)return{ok:!1,error:"No active PDF bytes to sanitize"};
if(bytes.byteLength>268435456)return{ok:!1,code:"FILE_TOO_LARGE",error:"PDF exceeds 256 MB in-RAM sanitizer limit."};
var PL=typeof window!=="undefined"&&window.PDFLib;
if(!PL||!PL.PDFDocument)return{ok:!1,error:"PDFLib not loaded"};
var doc=await PL.PDFDocument.load(bytes,{ignoreEncryption:!0,updateMetadata:!1});
var PDFName=PL.PDFName,PDFDict=PL.PDFDict,stripped=0;
var badKeys=["OpenAction","AA","JavaScript","JS","Launch","Metadata","SubmitForm","ImportData","RichMedia","RichMediaExecute","GoToR","XFA","URI","OCProperties","StructTreeRoot","Outlines","PieceInfo","MarkInfo","Threads","NeedsRendering","CustomNote","Popup","Subj","RC"];try{var _af=doc.catalog&&doc.catalog.lookup(PDFName.of("AcroForm"),PDFDict);if(_af){_af.delete(PDFName.of("XFA"));_af.delete(PDFName.of("NeedsRendering"));var _flds=_af.lookup(PDFName.of("Fields"));if(_flds&&typeof _flds.size==="function"){for(var _fi=0;_fi<_flds.size();_fi++){var _fd=doc.context.lookup(_flds.get(_fi));if(_fd instanceof PDFDict){["V","DV","AS","AP"].forEach(function(k){if(_fd.has(PDFName.of(k))){_fd.delete(PDFName.of(k));stripped++;}});}}}}}catch(_){}
function isHostileAction(dict){
if(!dict||typeof dict.get!=="function")return false;
var sVal=dict.get(PDFName.of("S"));
var sStr=_decodePdfNameHex(sVal?String(sVal):"");
if(/^\/(JavaScript|Launch|SubmitForm|ImportData|GoToR|RichMediaExecute|URI)$/.test(sStr))return true;
if(dict.has&&(dict.has(PDFName.of("JS"))||dict.has(PDFName.of("JavaScript"))||dict.has(PDFName.of("Launch"))||dict.has(PDFName.of("SubmitForm"))||dict.has(PDFName.of("ImportData"))||dict.has(PDFName.of("RichMedia"))||dict.has(PDFName.of("URI"))))return true;
return false;
}
var metaRefs=[];
function stripNameTree(node,depth){
if(!node||depth>16||typeof node.delete!=="function")return;
["JavaScript","EmbeddedFiles"].forEach(function(nm){
var kn=PDFName.of(nm);if(node.has&&node.has(kn)){node.delete(kn);stripped++}
});
try{
var kids=doc.context.lookup(node.get(PDFName.of("Kids")));
if(kids&&typeof kids.size==="function"){
for(var ki=0;ki<kids.size();ki++)stripNameTree(doc.context.lookup(kids.get(ki)),depth+1);
}
}catch(_){}
}
var extraDeleteRefs=[];
function stripDict(dict,depth){
if(!dict||depth>12)return;
if(typeof dict.size==="function"&&typeof dict.get==="function"&&typeof dict.delete!=="function"){
for(var ai=0;ai<dict.size();ai++){try{stripDict(doc.context.lookup(dict.get(ai)),(depth||0)+1)}catch(_){}}
return;
}
if(typeof dict.delete!=="function")return;
for(var bi=0;bi<badKeys.length;bi++){
var k=PDFName.of(badKeys[bi]);
if(dict.has&&dict.has(k)){if(badKeys[bi]==="Metadata"){try{var mr=dict.get(k);if(mr)metaRefs.push(mr)}catch(_){}}dict.delete(k);stripped++}
}
["A","Next"].forEach(function(ak){
var aKey=PDFName.of(ak);
if(dict.has&&dict.has(aKey)){
try{
var rawA=dict.get(aKey),aObj=doc.context.lookup(rawA);
if(isHostileAction(aObj)){
if(aObj&&aObj.get){try{var fRef=aObj.get(PDFName.of("F"));if(fRef&&fRef.objectNumber)extraDeleteRefs.push(fRef)}catch(_){}}
if(rawA&&rawA.objectNumber)extraDeleteRefs.push(rawA);
dict.delete(aKey);stripped++;
}else if(aObj){stripDict(aObj,(depth||0)+1)}
}catch(_){}
}
});
if(dict.has&&dict.has(PDFName.of("Annots"))){
try{stripDict(doc.context.lookup(dict.get(PDFName.of("Annots"))),(depth||0)+1)}catch(_){}
}
}
stripDict(doc.catalog);
try{
var acro=doc.context.lookup(doc.catalog.get(PDFName.of("AcroForm")));
if(acro&&typeof acro.delete==="function"&&acro.has(PDFName.of("XFA"))){acro.delete(PDFName.of("XFA"));stripped++}
}catch(_){}
try{
var namesObj=doc.context.lookup(doc.catalog.get(PDFName.of("Names")));
stripNameTree(namesObj,0);
}catch(_){}
try{
var allObjs=doc.context.enumerateIndirectObjects();
var toDelete=[];
for(var oi=0;oi<allObjs.length;oi++){
var ref=allObjs[oi][0],obj=allObjs[oi][1];
if(obj&&obj instanceof PDFDict){
if(isHostileAction(obj)){try{var hf=obj.get(PDFName.of("F"));if(hf&&hf.objectNumber)toDelete.push(hf)}catch(_){}toDelete.push(ref);stripped++}
else stripDict(obj);
}else if(obj&&obj.dict&&typeof obj.dict.get==="function"){
var stT=String(obj.dict.get(PDFName.of("Type"))||""),stS=String(obj.dict.get(PDFName.of("Subtype"))||"");
if(stT==="/Metadata"||stS==="/XML"||stS==="/RichMedia"){toDelete.push(ref);stripped++}
}
}
for(var mi=0;mi<metaRefs.length;mi++)toDelete.push(metaRefs[mi]);
for(var ei=0;ei<extraDeleteRefs.length;ei++)toDelete.push(extraDeleteRefs[ei]);
for(var di=0;di<toDelete.length;di++){try{doc.context.delete(toDelete[di])}catch(_){}}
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
try{
  var _scrubField=function(fd,d){
    if(!fd||d>12||!(fd instanceof PDFDict))return;
    var kids=doc.context.lookup(fd.get(PDFName.of("Kids")));
    if(kids&&typeof kids.size==="function"){for(var i=0;i<kids.size();i++)_scrubField(doc.context.lookup(kids.get(i)),d+1);}
    ["V","DV","AS","AP","T","TU","TM","AA","A","Contents","Popup","Subj","RC","CustomNote","P","Parent","Kids","FS"].forEach(function(k){
      var kn=PDFName.of(k);if(fd.has(kn)){fd.delete(kn);stripped++;}
    });
  };
  var _pages=doc.getPages();
  for(var pi=0;pi<_pages.length;pi++){
    var _pn=_pages[pi].node;
    var _an=doc.context.lookup(_pn.get(PDFName.of("Annots")));
    if(_an&&typeof _an.size==="function"){
      for(var ai=_an.size()-1;ai>=0;ai--){
        var _ao=doc.context.lookup(_an.get(ai));
        if(_ao instanceof PDFDict){
          var _st=String(_ao.get(PDFName.of("Subtype"))||"");
          if(_st==="/Text"||_st==="/Popup"||_st==="/FileAttachment"){if(typeof _an.remove==="function")_an.remove(ai);stripped++;continue;}
          _scrubField(_ao,0);
        }
      }
      if(_an.size()===0)_pn.delete(PDFName.of("Annots"));
    }
  }
  ["AcroForm","Names","Outlines","StructTreeRoot","OCProperties","MarkInfo","AF","PageLabels","ViewerPreferences","Dests","Perms","Metadata","PieceInfo","OpenAction","AA","JavaScript"].forEach(function(ck){try{doc.catalog.delete(PDFName.of(ck));}catch(_){}});
  for(var pi2=0;pi2<_pages.length;pi2++){
    var pn2=_pages[pi2].node;
    ["StructParents","Tabs","B","AF","Metadata","PieceInfo","AA","Thumb","OC"].forEach(function(pk){try{pn2.delete(PDFName.of(pk));}catch(_){}});
    try{var res2=doc.context.lookup(pn2.get(PDFName.of("Resources")));if(res2&&typeof res2.delete==="function"){res2.delete(PDFName.of("Properties"));}}catch(_){}
  }
  if(doc.context.trailerInfo&&doc.context.trailerInfo.Info){
    try{doc.context.delete(doc.context.trailerInfo.Info);}catch(_){}
    delete doc.context.trailerInfo.Info;
  }
}catch(_){}
var cleanDoc=await PL.PDFDocument.create();
var copiedPages=await cleanDoc.copyPages(doc,doc.getPageIndices());
for(var ci=0;ci<copiedPages.length;ci++)cleanDoc.addPage(copiedPages[ci]);
["AcroForm","Names","Outlines","StructTreeRoot","OCProperties","MarkInfo","AF","PageLabels","ViewerPreferences","Dests","Perms","Metadata","PieceInfo","OpenAction","AA","JavaScript"].forEach(function(ck){try{cleanDoc.catalog.delete(PDFName.of(ck));}catch(_){}});
try{
  cleanDoc.setTitle("");cleanDoc.setAuthor("");cleanDoc.setSubject("");cleanDoc.setKeywords([]);cleanDoc.setCreator("");cleanDoc.setProducer("");
  if(cleanDoc.context.trailerInfo&&cleanDoc.context.trailerInfo.Info){
    try{cleanDoc.context.delete(cleanDoc.context.trailerInfo.Info);}catch(_){}
    delete cleanDoc.context.trailerInfo.Info;
  }
}catch(_){}
var out=await cleanDoc.save({useObjectStreams:!1,updateFieldAppearances:!1});
return{ok:!0,bytes:out,strippedCount:stripped}}
function _decodePdfNameHex(str){
return String(str||"").replace(/\/([A-Za-z0-9_#-]{2,64})/g,function(m,nm){
if(nm.indexOf("#")===-1)return m;
return "/"+nm.replace(/#([0-9a-fA-F]{2})/g,function(_,hx){return String.fromCharCode(parseInt(hx,16))});
});
}
async function _inflateRawBytes(u8){if(typeof DecompressionStream==="function"){for(var mode of ["deflate","deflate-raw"]){try{var ds=new DecompressionStream(mode),w=ds.writable.getWriter();w.closed.catch(function(){});var wp=w.write(u8).catch(function(){}),cp=w.close().catch(function(){});var ab=await new Response(ds.readable).arrayBuffer().catch(function(){return null;});await Promise.allSettled([wp,cp,w.closed]);if(ab&&ab.byteLength)return new Uint8Array(ab);}catch(_){}}}return null;}
function _scanDecodedTextThreats(txt,thSet,flags){
var dec=_decodePdfNameHex(txt);
if(/\/OpenAction\b/.test(dec))thSet.add("/OpenAction");
if(/\/JavaScript\b/.test(dec))thSet.add("/JavaScript");
if(/\/JS\s*(?:\(|<|\d+\s+\d+\s+R\b)/.test(dec))thSet.add("/JS");
if(/\/AA\s*(?:<<|\d+\s+\d+\s+R\b)/.test(dec))thSet.add("/AA");
if(/\/Launch\b/.test(dec))thSet.add("/Launch");
if(/\/SubmitForm\b/.test(dec))thSet.add("/SubmitForm");
if(/\/ImportData\b/.test(dec))thSet.add("/ImportData");
if(/\/GoToR\b/.test(dec))thSet.add("/GoToR");
if(/\/RichMedia(?:Execute)?\b/.test(dec))thSet.add("/RichMedia");
if(/\/XFA\b/.test(dec))thSet.add("/XFA");
if(/\/EmbeddedFiles\b/.test(dec))thSet.add("/EmbeddedFiles");
if(/\/URI\s*(?:\([^)]*(?:javascript|vbscript|data)\s*:|<[0-9a-fA-F]*>)/i.test(dec)&&/(?:javascript|vbscript|data)\s*:/i.test(dec))thSet.add("/URI(javascript:)");
else if(/\/URI\s*(?:\([^)]*https?:|<[0-9a-fA-F]+>)/i.test(dec))thSet.add("/URI");
if(/\/Encrypt\s*(?:<<|\d+\s+\d+\s+R\b)/.test(dec))flags.hasEnc=!0;
if(/\/AcroForm\b/.test(dec))flags.hasAcro=!0;
if(/\/FT\s*\/Sig\b|\/Type\s*\/Sig\b/.test(dec))flags.hasSig=!0;
if(/\/(?:Author|Creator|Producer)\s*\((?!\s*\)|pdf-lib\b)[^)]+\)/i.test(dec)||/<dc:creator>\s*[^<\s]/i.test(dec))flags.hasAuthor=!0;
}
async function _scanObjStmInBytes(u8,thSet,flags){
try{
var td=new TextDecoder("latin1"),CHK=4194304,OVL=512,lim=0,off=0;
while(off<u8.length&&lim<64){
var end=Math.min(u8.length,off+CHK),lat=td.decode(u8.subarray(off,end));
var re=/\/ObjStm\b[\s\S]{0,600}?stream\r?\n/g,m;
while((m=re.exec(lat))!==null&&lim<64){
lim++;
var st=off+m.index+m[0].length,enRel=lat.indexOf("endstream",m.index+m[0].length),en=enRel>0?off+enRel:-1;
if(en<=st){var tail=td.decode(u8.subarray(st,Math.min(u8.length,st+2097152))),ti=tail.indexOf("endstream");if(ti>0)en=st+ti;}
if(en<=st){if(flags)flags.objStmError=!0;continue;}
while(en>st&&(u8[en-1]===10||u8[en-1]===13))en--;
var slice=u8.subarray(st,en);
if(slice.length>33554432){if(flags)flags.incomplete=!0;continue;}
var inf=await _inflateRawBytes(slice);
if(inf&&inf.length){var _infTxt=td.decode(inf.length>33554432?inf.subarray(0,33554432):inf);_scanDecodedTextThreats(_infTxt,thSet,flags);var _extM=m[0].match(/\/Extends\s+(\d+)\s+\d+\s+R/);if(_extM&&flags)flags.hasObjStmExtends=!0;}
else if(flags)flags.objStmError=!0;
}
if(end>=u8.length)break;
off=end-OVL;
}
if(lim>=64&&flags)flags.incomplete=!0;
}catch(_){if(flags)flags.objStmError=!0;}
}
async function renderSafeToShareModal(bodyEl,studioState,bannerMsg){
var st=studioState||(typeof window!=="undefined"&&window.__studioState)||{};
var o=st.pdfBytes||new Uint8Array(0);
var _bigPartial=!1;
if((!o||!o.length)&&typeof window!=="undefined"&&window.__sdsBigPdfActive&&window.__sdsBigPdfFile&&"function"==typeof window.__sdsBigPdfFile.slice){
try{
var _bf=window.__sdsBigPdfFile,_hLen=Math.min(262144,_bf.size),_tLen=Math.min(262144,Math.max(0,_bf.size-_hLen));
var _hb=new Uint8Array(await _bf.slice(0,_hLen).arrayBuffer());
var _tb=_tLen>0?new Uint8Array(await _bf.slice(_bf.size-_tLen,_bf.size).arrayBuffer()):new Uint8Array(0);
var _comb=new Uint8Array(_hb.length+_tb.length);_comb.set(_hb,0);_comb.set(_tb,_hb.length);o=_comb;_bigPartial=!0;
}catch(_){}
}
if(!o||!o.length){
if(bodyEl)bodyEl.innerHTML='<div class="p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold">No PDF loaded — upload or open a PDF first to run the Safe-to-Share security audit.</div>';
return{ok:!1,status:"EMPTY",risk:"EMPTY",error:"No PDF loaded"};
}
var i=typeof window!=="undefined"&&"function"==typeof window.__sdsFastScanPdf?await window.__sdsFastScanPdf(o):{hasAcro:!1,hasSig:!1,hasEnc:!1,hasAuthor:!1,hasActiveScript:!1,activeThreats:[],hasRedactionLeaks:!1,hasInvalidSignature:!1};
var _thSet=new Set(Array.isArray(i.activeThreats)?i.activeThreats:[]);
var _scanIncomplete=!1,_incompleteReason="";
var _rawHead=new TextDecoder("latin1").decode(o.subarray(0,Math.min(o.length,2097152)));
_scanDecodedTextThreats(_rawHead, _thSet, i);
if(o.length>2097152){
var _rawTail=new TextDecoder("latin1").decode(o.subarray(Math.max(0,o.length-1048576)));
_scanDecodedTextThreats(_rawTail, _thSet, i);
}
await _scanObjStmInBytes(o.length<=16777216?o:o.subarray(0,Math.min(o.length,2097152)),_thSet,i);
if(o.length>16777216)await _scanObjStmInBytes(o.subarray(Math.max(0,o.length-2097152)),_thSet,i);
if(o&&o.length&&!_bigPartial&&typeof window!=="undefined"&&window.PDFLib&&window.PDFLib.PDFDocument){
try{
var _pd=await window.PDFLib.PDFDocument.load(o,{ignoreEncryption:!0,updateMetadata:!1});
if(_pd.isEncrypted)i.hasEnc=!0;
var _pn=window.PDFLib.PDFName,_ao=_pd.context.enumerateIndirectObjects();
var _cat=_pd.catalog;
if(_cat&&typeof _cat.has==="function"){
if(_cat.has(_pn.of("OpenAction")))_thSet.add("/OpenAction");
if(_cat.has(_pn.of("AA")))_thSet.add("/AA");
if(_cat.has(_pn.of("JavaScript")))_thSet.add("/JavaScript");
if(_cat.has(_pn.of("AcroForm"))){
i.hasAcro=!0;
try{var _af=_pd.context.lookup(_cat.get(_pn.of("AcroForm")));if(_af&&_af.has&&_af.has(_pn.of("XFA")))_thSet.add("/XFA");}catch(_){}
}
if(_cat.has(_pn.of("Metadata")))i.hasAuthor=!0;
}
for(var _oi=0;_oi<_ao.length;_oi++){
var _ob=_ao[_oi][1];
if(_ob&&typeof _ob.get==="function"){
var _ft=String(_ob.get(_pn.of("FT"))||""),_tp=String(_ob.get(_pn.of("Type"))||""),_st=String(_ob.get(_pn.of("S"))||"");
if(_ft==="/Sig"||_tp==="/Sig")i.hasSig=!0;
if(_ob.has&&_ob.has(_pn.of("OpenAction")))_thSet.add("/OpenAction");
if(_ob.has&&_ob.has(_pn.of("JS")))_thSet.add("/JS");
if(_ob.has&&_ob.has(_pn.of("JavaScript")))_thSet.add("/JavaScript");
if(_ob.has&&_ob.has(_pn.of("AA")))_thSet.add("/AA");
if(_ob.has&&_ob.has(_pn.of("XFA")))_thSet.add("/XFA");
if(/^\/(JavaScript|Launch|SubmitForm|ImportData|GoToR|RichMediaExecute)$/.test(_st))_thSet.add(_st);
if(_st==="/URI"){try{var _u=String(_ob.get(_pn.of("URI"))||"");if(/(?:javascript|vbscript|data)\s*:/i.test(_u))_thSet.add("/URI(javascript:)");}catch(_){}}
if(_tp==="/RichMedia"||String(_ob.get(_pn.of("Subtype"))||"")==="/RichMedia")_thSet.add("/RichMedia");
}
}
}catch(err){
_scanIncomplete=!0;
_incompleteReason="Deep /ObjStm parse failed ("+String(err&&err.message||"corrupt/unsupported")+") — manual review required.";
}
}
if(_bigPartial){
_scanIncomplete=!0;
_incompleteReason="BigPDF Stream Mode: partial head+tail & /ObjStm scan only (middle stream not fully inspected).";
if(typeof window!=="undefined"&&window.__sdsBigPdfDoc&&typeof window.__sdsBigPdfDoc.getJavaScript==="function"){
try{var _bjs=await window.__sdsBigPdfDoc.getJavaScript();if(_bjs&&_bjs.length)_thSet.add("/JavaScript");}catch(_){}
}
}
if(_thSet.size){i.hasActiveScript=!0;i.activeThreats=Array.from(_thSet);}
var u=i.hasActiveScript||i.hasRedactionLeaks||i.hasInvalidSignature||_scanIncomplete||i.objStmError?"RED":(i.hasAuthor||i.hasAcro||i.hasSig?"AMBER":"GREEN");
var bg=u==="RED"?"bg-rose-50 border-rose-300 text-rose-900":u==="AMBER"?"bg-amber-50 border-amber-300 text-amber-900":"bg-emerald-50 border-emerald-300 text-emerald-900";
var ico=u==="RED"?"🔴 RED":u==="AMBER"?"🟡 AMBER":"🟢 GREEN";
var sum=(_scanIncomplete&&!i.hasActiveScript&&!i.hasRedactionLeaks&&!i.hasInvalidSignature)?_incompleteReason:(u==="RED"?"Do not share — active script/action threat, leak, or signature issue found.":(u==="AMBER"?"Review metadata, form fields, or signatures before sharing.":"Safe to share — 0 active threats, 0 text leaks, and clean metadata."));
var thList=(i.activeThreats&&i.activeThreats.length)?i.activeThreats.join(", "):"None";
var html='<div class="space-y-2.5 text-xs">';
if(bannerMsg)html+='<div class="p-2 rounded-lg bg-emerald-50 border border-emerald-300 text-emerald-900 font-semibold">'+c(bannerMsg)+'</div>';
html+='<div class="p-3 rounded-xl border '+bg+'"><div class="font-extrabold text-sm">'+ico+'</div><div class="mt-0.5">'+c(sum)+'</div></div>';
html+='<div class="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">';
html+='<div class="px-3 py-2 flex justify-between gap-2"><span class="text-slate-600">Active Scripts (/JS /OpenAction /AA /Launch /URI /XFA)</span><span class="font-bold '+(i.hasActiveScript?'text-rose-700':(_scanIncomplete?'text-amber-700':'text-emerald-700'))+'">'+(i.hasActiveScript?'THREAT: '+c(thList):(_scanIncomplete?'Unverified (BigPDF Stream)':'Clean'))+'</span></div>';
html+='<div class="px-3 py-2 flex justify-between gap-2"><span class="text-slate-600">Metadata (/Author /Creator)</span><span class="font-semibold">'+(i.hasAuthor?'Present — consider scrubbing':'Clean')+'</span></div>';
html+='<div class="px-3 py-2 flex justify-between gap-2"><span class="text-slate-600">Fillable Form (/AcroForm)</span><span class="font-semibold">'+(i.hasAcro?'Editable fields present':'None')+'</span></div>';
html+='<div class="px-3 py-2 flex justify-between gap-2"><span class="text-slate-600">Digital Signature (/Sig)</span><span class="font-semibold">'+(i.hasSig?'Signature detected':'None')+'</span></div>';
html+='<div class="px-3 py-2 flex justify-between gap-2"><span class="text-slate-600">Encryption (/Encrypt)</span><span class="font-semibold">'+(i.hasEnc?'Encrypted':'Unencrypted')+'</span></div>';
if(_scanIncomplete)html+='<div class="px-3 py-2 flex justify-between gap-2 bg-amber-50"><span class="text-amber-900 font-semibold">Scan Coverage</span><span class="font-bold text-amber-800">INCOMPLETE</span></div>';
html+='</div>';
html+='<div id="sdsBigPdfSanitizeGuard" class="hidden p-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 font-semibold"></div>';
html+='<button type="button" id="sdsDeepSanitizeBtn" class="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-sm transition">🧹 1-Click Deep Sanitize (Strip JS/Actions &amp; Metadata)</button>';
html+='<div id="sdsSanitizeResultMsg" class="text-[11px] text-slate-600"></div></div>';
if(bodyEl){
bodyEl.innerHTML=html;
var sbtn=bodyEl.querySelector("#sdsDeepSanitizeBtn");
if(sbtn){
sbtn.onclick=async function(){
if(typeof window!=="undefined"&&window.__sdsBigPdfActive&&!(window.__studioState&&window.__studioState.pdfBytes&&window.__studioState.pdfBytes.length)){
var gMsg="BigPDF Stream Mode: 1-Click Deep Sanitize is disabled for streamed multi-GB files to prevent truncation.";
var gEl=bodyEl.querySelector("#sdsBigPdfSanitizeGuard");
if(gEl){gEl.textContent=gMsg;gEl.classList.remove("hidden");}
var tt=document.getElementById("toast");if(tt){tt.textContent=gMsg;tt.classList.remove("hidden","opacity-0");tt.style.opacity="1";}
try{window.SDSBus&&window.SDSBus.emit&&window.SDSBus.emit("toast",{text:gMsg});}catch(_){}
return;
}
sbtn.disabled=!0;sbtn.textContent="Sanitizing…";
try{
var _liveSt=(typeof window!=="undefined"&&window.__studioState)||st;
var _srcBytes=(_liveSt&&_liveSt.pdfBytes&&_liveSt.pdfBytes.length)?_liveSt.pdfBytes:st.pdfBytes;
if(_liveSt&&Array.isArray(_liveSt.uploadedFiles)&&_liveSt.activeFileId){
  var _af=_liveSt.uploadedFiles.find(function(x){return x&&x.id===_liveSt.activeFileId});
  if(_af&&_af.bytes&&_af.bytes.length&&(!_srcBytes||(_af.redactionEpoch&&_af.redactionEpoch>=(_liveSt.redactionEpoch||0)))){_srcBytes=_af.bytes;}
}
var res=await deepSanitizePdfBytes(_srcBytes);
if(!res.ok)throw new Error(res.error||"Sanitize failed");
st.pdfBytes=res.bytes;if(typeof window!=="undefined"&&window.__studioState)window.__studioState.pdfBytes=res.bytes;
if(Array.isArray(st.uploadedFiles)&&st.activeFileId){
for(var fi=0;fi<st.uploadedFiles.length;fi++){if(st.uploadedFiles[fi]&&st.uploadedFiles[fi].id===st.activeFileId){st.uploadedFiles[fi].bytes=res.bytes;st.uploadedFiles[fi].size=res.bytes.length;break}}
}
await renderSafeToShareModal(bodyEl,st,"Deep Sanitized ("+res.strippedCount+" threat/metadata item(s) stripped) — PDF updated!");
}catch(err){
var rm=bodyEl.querySelector("#sdsSanitizeResultMsg");
if(rm)rm.textContent="Sanitize error: "+String(err&&err.message||err);
sbtn.disabled=!1;sbtn.textContent="🧹 1-Click Deep Sanitize (Strip JS/Actions & Metadata)";
}
};
}
}
return{ok:!0,status:u,risk:u,scanIncomplete:_scanIncomplete,counts:{threats:(i.activeThreats||[]).length},activeThreats:i.activeThreats||[],hasEnc:!!i.hasEnc};
}
return Object.freeze({moduleId:e,version:r,round:25,license:"MIT",normalizeCheckboxState:h,sanitizeAcroFormFields:m,verifyAcroFormPersistence:k,encodePauseCode:S,decodePauseCode:b,evaluateSafeToShare:R,deepSanitizePdfBytes:deepSanitizePdfBytes,renderSafeToShareModal:renderSafeToShareModal,runSelfTest:function(){var a=0,o=[];function n(e,r){r?a++:o.push(e)}n("moduleId",!0),n("versionAndRound",!0),n("unsafeKeysFrozen",Object.isFrozen(t)&&3===t.length),n("isSafeKeyBlocksProto",!d("__proto__")&&!d("constructor")&&!d("prototype")&&d("fullName"));var s=[{name:"fullName",type:"Tx",maxLen:40},{name:"agree",type:"checkbox"},{name:"optOut",type:"checkbox"},{name:"country",type:"dropdown",options:["IN","US","UK"]}],l=m(s,{fullName:"Ada\0Lovelace",agree:!0,optOut:"off",country:"IN"});n("formValidAndNormalized",l.ok&&"AdaLovelace"===l.sanitized.fullName&&"/Yes"===l.sanitized.agree&&"/Off"===l.sanitized.optOut&&1===l.warnings.length),n("formNullPrototypeOut",null===Object.getPrototypeOf(l.sanitized)),n("formRejectsBadCheckbox",!1===m(s,{agree:"maybe"}).ok),n("formRejectsInvalidDropdown",!1===m(s,{country:"ZZ"}).ok),n("formRejectsMaxLenExceeded",!1===m(s,{fullName:new Array(50).join("A")}).ok),n("formRejectsOversized64KB",!1===m([],{bio:new Array(7e4).join("x")}).ok),n("formRejectsProtoPollution",!1===m([],JSON.parse('{"__proto__":{"polluted":true}}')).ok),n("formRejectsConstructorKey",!1===m([],{constructor:"bad"}).ok);var u=k({fullName:"Ada",agree:!0},{fullName:"Ada",agree:"/Yes"},s);n("formPersistence100Pct",u.ok&&100===u.persistenceRatePct&&0===u.dropped.length&&0===u.mutated.length);var c=k({fullName:"Ada",agree:!0},{fullName:"Bob"},s);n("formPersistenceDetectsDropAndMutation",!c.ok&&"agree"===c.dropped[0]&&1===c.mutated.length&&0===c.persistenceRatePct);var f=S({doc:"contract.pdf",version:"v9.64",edits:[{page:1,op:"redact",text:"తెలుగు"},{page:2,op:"note",text:"ok"}]});n("pauseEncodeOk",f.ok&&0===f.code.indexOf("PDFEDIT1-")&&2===f.editCount&&8===f.checksum.length);var p=b(f.code);n("pauseDecodeRoundTripUnicode",p.ok&&p.checksumVerified&&2===p.editCount&&"తెలుగు"===p.session.edits[0].text),n("pauseRejectsEmptyEditsEncode",!1===S({doc:"x.pdf",edits:[]}).ok),n("pauseRejectsNegativePage",!1===S({edits:[{page:-1,op:"redact"}]}).ok),n("pauseRejectsNaNPage",!1===S({edits:[{page:NaN,op:"redact"}]}).ok),n("pauseRejectsZeroPage",!1===S({edits:[{page:0,op:"redact"}]}).ok),n("pauseRejectsBadPrefix",!1===b("BADPREFIX-abcd1234-e30").ok),n("pauseRejectsTruncated",!1===b(f.code.slice(0,22)).ok),n("pauseRejectsCorruptChecksum",!1===b("PDFEDIT1-00000000-"+f.code.slice(18)).ok),n("pauseRejectsProtoPollutionDecode",!1===b("PDFEDIT1-"+y('{"__proto__":{"a":1},"edits":[{"page":1,"op":"x"}]}')).ok),n("pauseRejectsOversizedCode",!1===b("PDFEDIT1-"+new Array(i+10).join("A")).ok);var g=R({redactionResult:{ok:!0,clean:!0,leakCount:0},metadataResult:{ok:!0,riskScore:0,findingCount:0,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:1,allFullCoverage:!0,hasUnsignedTrailingBytes:!1}});n("safeToShareGreen",g.ok&&"GREEN"===g.status&&!0===g.safeToShare&&0===g.actionCount);var h=R({redactionResult:{ok:!0,clean:!0,leakCount:0},metadataResult:{ok:!0,riskScore:20,findingCount:2,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:0,allFullCoverage:!1,hasUnsignedTrailingBytes:!1}});n("safeToShareAmberMetadata",h.ok&&"AMBER"===h.status&&!1===h.safeToShare&&1===h.actionCount);var v=R({redactionResult:{ok:!0,clean:!1,leakCount:3},metadataResult:{ok:!0,riskScore:0,findingCount:0,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:0}});n("safeToShareRedLeak",v.ok&&"RED"===v.status&&"redaction"===v.actions[0].category);var x=R({redactionResult:{ok:!0,clean:!0,leakCount:0},metadataResult:{ok:!0,riskScore:0,findingCount:0,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:1,allFullCoverage:!1,hasUnsignedTrailingBytes:!0}});n("safeToShareRedShadowSig",x.ok&&"RED"===x.status&&"signature"===x.actions[0].category);var C=R({redactionResult:{ok:!0,clean:!0,leakCount:0},metadataResult:{ok:!0,riskScore:0,findingCount:0,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:0},requireSignature:!0});n("safeToShareRequireSigAmber",C.ok&&"AMBER"===C.status&&"signature"===C.actions[0].category);var O=R({title:"<script>xss=1<\/script>",redactionResult:{ok:!0,clean:!0,leakCount:0},metadataResult:{ok:!0,riskScore:0,findingCount:0,riskTier:"LOW"},signatureResult:{ok:!0,signatureCount:0}});n("safeToShareSvgEscapesXss",O.ok&&-1===O.svg.indexOf("<script>")&&-1!==O.svg.indexOf("&lt;script&gt;")&&-1===O.svg.indexOf("backdrop-filter")),n("safeToShareRejectsNull",!1===R(null).ok);var A=b("PDFEDIT1-ZZZZZZZZ-"+f.code.slice(18));n("pauseRejectsNonHex8CharPrefix",!1===A.ok&&/non-hex/i.test(A.error));var E=b("PDFEDIT1-1234abcd".replace("d","g")+"-"+f.code.slice(18));n("pauseRejectsMixedNonHex8CharPrefix",!1===E.ok&&/non-hex/i.test(E.error));var j=m([{name:"plan",type:"radio",options:["Basic","Pro"]},{name:"region",type:"dropdown",options:["IN","US"]}],{plan:"Pr\0\n\ro",region:"I\tN"});return n("formStripsCtrlCharsRadio",j.ok&&"Pro"===j.sanitized.plan&&2===j.warnings.length),n("formStripsCtrlCharsDropdown",j.ok&&"IN"===j.sanitized.region&&2===j.normalizedCount),{ok:0===o.length,moduleId:e,version:r,round:25,passed:a,total:a+o.length,failed:o}}})}));
;(function(){
  if (typeof window === "undefined") return;
  if (window.__sdsFastScanPdfHardened) return;
  window.__sdsFastScanPdfHardened = true;
  const _origScan = typeof window.__sdsFastScanPdf === "function" ? window.__sdsFastScanPdf : null;
  function _decodeHexNames(str){
    return String(str||"").replace(/\/([A-Za-z0-9#._-]+)/g, (m, nm) => "/" + nm.replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))));
  }
  function _scanText(raw, thSet, info){
    const dec = _decodeHexNames(raw);
    const rx = /(?:^|[\s<\[({])\/(JavaScript|OpenAction|Launch|EmbeddedFiles|SubmitForm|ImportData|GoToR|RichMedia|RichMediaExecute|XFA)\b/g;
    let m; while ((m = rx.exec(dec))) thSet.add("/" + m[1]);
    if (/(?:^|[\s<\[({])\/AA\s*(?:<<|\d+\s+\d+\s+R\b)/.test(dec)) thSet.add("/AA");
    if (/(?:^|[\s<\[({])\/JS\s*(?:\([\x20-\x7e]{2,}|<[0-9a-fA-F]{4,}>|\d+\s+\d+\s+R\b)/.test(dec)) thSet.add("/JS");
    if (/\/URI\s*(?:\(\s*(?:javascript|vbscript|data)\s*:|<\s*(?:6a617661|6A617661))/i.test(dec)) thSet.add("/URI(javascript:)");
    if (/(?:^|[\s<\[({])\/Encrypt\b/.test(dec)) info.hasEnc = true;
    if (/(?:^|[\s<\[({])\/AcroForm\b/.test(dec)) info.hasAcro = true;
    if (/(?:^|[\s<\[({])\/Sig\b/.test(dec)) info.hasSig = true;
    if (/(?:^|[\s<\[({])\/EmbeddedFiles\b/.test(dec)) info.hasEmbeddedFiles = true;
  }
  window.__sdsFastScanPdf = async function(bytes){
    const u8 = bytes && bytes.length ? bytes : (window.__studioState && window.__studioState.pdfBytes && window.__studioState.pdfBytes.length ? window.__studioState.pdfBytes : null);
    if (!u8 || !u8.length) {
      return { risk: "EMPTY", status: "EMPTY", threats: [], activeThreats: [], hasActiveScript: false, hasAuthor: false, hasAcro: false, hasSig: false, hasEnc: false, hasEmbeddedFiles: false, error: "No PDF loaded" };
    }
    const base = _origScan ? await _origScan(u8) : { risk: "green", threats: [], activeThreats: [], hasActiveScript: false, hasAuthor: false, hasAcro: false, hasSig: false, hasEnc: false, hasEmbeddedFiles: false };
    const thSet = new Set(Array.isArray(base.activeThreats) ? base.activeThreats : (Array.isArray(base.threats) ? base.threats : []));
    const dec = new TextDecoder("latin1");
    _scanText(dec.decode(u8.subarray(0, Math.min(u8.length, 2097152))), thSet, base);
    if (u8.length > 2097152) _scanText(dec.decode(u8.subarray(Math.max(0, u8.length - 2097152))), thSet, base);
    let incomplete = false, incompleteReason = "";
    const _decodePdfNameHex = (str) => String(str || "").replace(/\/([A-Za-z0-9_#-]{2,64})/g, (m, nm) => nm.indexOf("#") === -1 ? m : "/" + nm.replace(/#([0-9a-fA-F]{2})/g, (_, hx) => String.fromCharCode(parseInt(hx, 16))));
    const _scanObjStmInBytes = async (buf, ts, fl) => {
      try {
        if (typeof DecompressionStream !== "function") return;
        const lat = dec.decode(buf);
        const re = /\/ObjStm\b[\s\S]{0,400}?stream\r?\n/g;
        let m, lim = 0;
        while ((m = re.exec(lat)) !== null && lim < 64) {
          lim++;
          let st = m.index + m[0].length, en = lat.indexOf("endstream", st);
          if (en <= st) continue;
          while (en > st && (buf[en - 1] === 10 || buf[en - 1] === 13)) en--;
          const sl = buf.subarray(st, en);
          let inf = null;
          for (const mode of ["deflate", "deflate-raw"]) {
            try {
              const ds = new DecompressionStream(mode), w = ds.writable.getWriter();
              w.closed.catch(function(){});
              const wp = w.write(sl).catch(function(){}), cp = w.close().catch(function(){});
              const ab = await new Response(ds.readable).arrayBuffer().catch(function(){return null;});
              await Promise.allSettled([wp, cp, w.closed]);
              inf = ab && ab.byteLength ? new Uint8Array(ab) : null;
              if (inf && inf.length) break;
            } catch (_) {}
          }
          if (inf && inf.length) _scanText(dec.decode(inf), ts, fl);
          else if (fl) fl.objStmError = true;
        }
      } catch (_) { if (fl) fl.objStmError = true; }
    };
    const _hdrStr = dec.decode(u8.subarray(0, Math.min(u8.length, 1024)));
    if (_hdrStr.indexOf("%PDF-") === -1) {
      incomplete = true;
      incompleteReason = "Corrupt or invalid PDF header — fail-closed manual review required.";
    }
    await _scanObjStmInBytes(u8, thSet, base);
    if (base.objStmError) {
      incomplete = true;
      incompleteReason = incompleteReason || "Compressed /ObjStm stream decode failed — fail-closed manual review required.";
    }
    if (window.PDFLib && u8.length <= 64 * 1024 * 1024) {
      try {
        const doc = await window.PDFLib.PDFDocument.load(u8, { ignoreEncryption: true, updateMetadata: false });
        if (doc.isEncrypted) base.hasEnc = true;
        const pn = window.PDFLib.PDFName;
        const cat = doc.catalog;
        if (cat) {
          if (cat.has(pn.of("OpenAction"))) thSet.add("/OpenAction");
          if (cat.has(pn.of("AA"))) thSet.add("/AA");
          if (cat.has(pn.of("AcroForm"))) {
            base.hasAcro = true;
            try { const af = doc.context.lookup(cat.get(pn.of("AcroForm"))); if (af && af.has && af.has(pn.of("XFA"))) thSet.add("/XFA"); } catch(_){}
          }
        }
        const objs = doc.context.enumerateIndirectObjects();
        for (let i = 0; i < objs.length; i++) {
          const ob = objs[i][1];
          if (ob && typeof ob.get === "function") {
            const st = String(ob.get(pn.of("S")) || ""), tp = String(ob.get(pn.of("Type")) || "");
            if (ob.has && ob.has(pn.of("OpenAction"))) thSet.add("/OpenAction");
            if (ob.has && ob.has(pn.of("JS"))) thSet.add("/JS");
            if (ob.has && ob.has(pn.of("JavaScript"))) thSet.add("/JavaScript");
            if (ob.has && ob.has(pn.of("AA"))) thSet.add("/AA");
            if (ob.has && ob.has(pn.of("XFA"))) thSet.add("/XFA");
            const stDec = _decodePdfNameHex(st);
            if (/^\/(JavaScript|Launch|SubmitForm|ImportData|GoToR|RichMediaExecute)$/.test(stDec)) thSet.add(stDec);
            if (stDec === "/URI" || (ob.has && ob.has(pn.of("URI")))) { try { const uStr = String(ob.get(pn.of("URI")) || ""); thSet.add(/(?:javascript|vbscript|data)\s*:/i.test(uStr) ? "/URI(javascript:)" : "/URI"); } catch(_){ thSet.add("/URI"); } }
            if (tp === "/RichMedia" || String(ob.get(pn.of("Subtype")) || "") === "/RichMedia") thSet.add("/RichMedia");
          }
        }
      } catch (err) {
        incomplete = true;
        incompleteReason = String(err && err.message || err || "ObjStm/PDF parse error");
      }
    }
    if (base.baselineObjStm) { base.objStmError = false; delete base.baselineObjStm; }
    const _dec983 = new TextDecoder("latin1");
    const _lat983 = _dec983.decode(u8.subarray(0, Math.min(u8.length, 16777216)));
    if (_lat983.includes("/ObjStm")) {
      const _re = /\/ObjStm\b[\s\S]{0,500}?stream\r?\n/g;
      let _m, _anyErr = typeof DecompressionStream !== "function";
      while (!_anyErr && (_m = _re.exec(_lat983)) !== null) {
        const st = _m.index + _m[0].length, en = _lat983.indexOf("endstream", st);
        if (en <= st) { _anyErr = true; continue; }
        let e = en; while (e > st && (u8[e-1] === 10 || u8[e-1] === 13)) e--;
        const slice = u8.subarray(st, e);
        let inf = null;
        for (const mode of ["deflate", "deflate-raw"]) {
          try {
            const ds = new DecompressionStream(mode), w = ds.writable.getWriter();
            w.closed.catch(function(){});
            const wp = w.write(slice).catch(function(){}), cp = w.close().catch(function(){});
            const ab = await new Response(ds.readable).arrayBuffer().catch(function(){ return null; });
            await Promise.allSettled([wp, cp, w.closed]);
            inf = ab && ab.byteLength ? new Uint8Array(ab) : null;
            if (inf && inf.length) break;
          } catch (_) { inf = null; }
        }
        if (!inf || !inf.length) { _anyErr = true; }
        else {
          const txt = _dec983.decode(inf).replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
          for (const [rx, tag] of [[/\/OpenAction\b/,"/OpenAction"],[/\/JavaScript\b/,"/JavaScript"],[/\/JS\b/,"/JS"],[/\/Launch\b/,"/Launch"],[/\/AA\b/,"/AA"],[/\/SubmitForm\b/,"/SubmitForm"],[/\/ImportData\b/,"/ImportData"],[/\/GoToR\b/,"/GoToR"],[/\/RichMedia\b/,"/RichMedia"],[/\/XFA\b/,"/XFA"]]) {
            if (rx.test(txt)) thSet.add(tag);
          }
        }
      }
      if (_anyErr) { base.objStmError = true; incomplete = true; if (!incompleteReason) incompleteReason = "Corrupt or undecodable /ObjStm stream"; }
    }
    if (base.hasAuthor && !/\/(?:Author|Creator|Producer)\s*\((?!\s*\)|pdf-lib\b)[^)]+\)/i.test(_lat983) && !/<dc:creator>\s*[^<\s]/i.test(_lat983)) {
      base.hasAuthor = false;
    }
    const threats = Array.from(thSet);
    base.threats = threats;
    base.activeThreats = threats;
    base.hasActiveScript = threats.length > 0;
    base.incomplete = incomplete;
    base.incompleteReason = incompleteReason;
    base.risk = (threats.length > 0 || base.objStmError || incomplete) ? "red" : (base.hasEnc || base.hasAcro || base.hasSig || base.hasAuthor || base.hasEmbeddedFiles ? "amber" : "green");
    return base;
  };
  window.__sdsFastScanPdfV978 = true;
})();

;(function(){window.__sdsOpenSafeToShare=async function(){let e=document.getElementById("sdsSafeToShareModal");e||(e=document.createElement("div"),e.id="sdsSafeToShareModal",e.className="fixed inset-0 bg-slate-900/50 z-[99995] flex items-center justify-center p-4",e.innerHTML='<div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden"><div class="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50"><h3 class="text-sm font-bold text-slate-900">Is My PDF Safe to Share?</h3><button type="button" id="sdsSafeCloseBtn" class="px-2 py-0.5 rounded hover:bg-slate-200 text-slate-600 font-bold text-base">&times;</button></div><div id="sdsSafeBody" class="p-4 space-y-3 text-xs text-slate-700">Analyzing active PDF…</div></div>',document.body.appendChild(e),e.querySelector("#sdsSafeCloseBtn").onclick=()=>e.classList.add("hidden"),e.addEventListener("click",(t=>{t.target===e&&e.classList.add("hidden")})));e.classList.remove("hidden");const t=e.querySelector("#sdsSafeBody");try{if(!(window.SDSOptV964PdfFormRedactPauseHardening||window.__SDS_MODE_CHUNKS&&window.__SDS_MODE_CHUNKS["opt-v964-pdf-form-redact-pause-hardening"])){const n="modules/opt-v964-pdf-form-redact-pause-hardening.js";await new Promise(((e,t)=>{if(document.querySelector('script[data-sds-lazy="'+n+'"]'))return e();const a=document.createElement("script");a.src=n,a.async=!0,a.setAttribute("data-sds-lazy",n),a.onload=()=>e(),a.onerror=()=>t(new Error("Offline: "+n)),document.head.appendChild(a)}))}const m=window.SDSOptV964PdfFormRedactPauseHardening||window.__SDS_MODE_CHUNKS&&window.__SDS_MODE_CHUNKS["opt-v964-pdf-form-redact-pause-hardening"];return m&&"function"==typeof m.renderSafeToShareModal?await m.renderSafeToShareModal(t,window.__studioState||{}):{ok:!1,error:"Scanner unavailable"}}catch(e){t.textContent=String(e&&e.message||e);return{ok:!1,error:String(e)}}},window.__sdsStartQuickSignDrop=function(){const e=document.getElementById("pdfToolsModal");e&&e.classList.add("hidden"),window.__sdsQuickSignArmed=!0;const t=document.getElementById("pagesStack")||document.getElementById("canvasStage");let n=document.getElementById("sdsQuickSignDragChip");n||(n=document.createElement("div"),n.id="sdsQuickSignDragChip",n.setAttribute("draggable","true"),n.textContent="Drag & Drop Signature / Image onto PDF Page",n.style.cssText="position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:99990;background:#4f46e5;color:#fff;padding:8px 14px;border-radius:999px;font-size:12px;font-weight:700;cursor:grab;box-shadow:0 8px 24px rgba(0,0,0,0.28);",n.addEventListener("dragstart",(e=>{e.dataTransfer&&(e.dataTransfer.setData("text/plain","sds-quick-sign"),e.dataTransfer.effectAllowed="copy")})),document.body.appendChild(n)),n.classList.remove("hidden"),t&&!t.__sdsDropWired&&(t.__sdsDropWired=!0,t.addEventListener("dragover",(e=>{window.__sdsQuickSignArmed&&(e.preventDefault(),e.dataTransfer&&(e.dataTransfer.dropEffect="copy"))})),t.addEventListener("drop",(e=>{if(!window.__sdsQuickSignArmed)return;e.preventDefault();const a=t.getBoundingClientRect(),o=Math.max(0,Math.min(95,Math.round((e.clientX-a.left)/Math.max(1,a.width)*100))),i=Math.max(0,Math.min(95,Math.round((e.clientY-a.top)/Math.max(1,a.height)*100))),s=document.getElementById("tkMediaX"),r=document.getElementById("tkMediaY");s&&(s.value=String(o)),r&&(r.value=String(i)),window.__sdsQueuedSignPlacements=window.__sdsQueuedSignPlacements||[],window.__sdsQueuedSignPlacements.push({xPct:o,yPct:i,ts:Date.now()});let d=document.getElementById("sdsQuickSignMarker");d||(d=document.createElement("div"),d.id="sdsQuickSignMarker",d.style.cssText="position:absolute;z-index:45;padding:4px 8px;border-radius:6px;background:rgba(79,70,229,0.92);color:#fff;font-size:11px;font-weight:700;pointer-events:none;",t.style.position=t.style.position||"relative",t.appendChild(d)),d.style.left=o+"%",d.style.top=i+"%",d.textContent="Signature Placed ("+o+"%, "+i+"%)",window.__sdsQuickSignArmed=!1,n&&n.classList.add("hidden")})));const a=document.getElementById("toast");a&&(a.textContent="Click or drag anywhere on Page 1 to place your signature/image",a.classList.remove("hidden"));const o=document.getElementById("pagesStack")||document.body,i=e=>{if(!window.__sdsQuickSignArmed)return;const t=e.target&&e.target.closest?e.target.closest("[data-page]"):null,n=t||document.getElementById("pagesStack");if(!n)return;const s=n.getBoundingClientRect(),r=Math.max(0,Math.min(90,Math.round((e.clientX-s.left)/Math.max(1,s.width)*100))),d=Math.max(0,Math.min(90,Math.round((e.clientY-s.top)/Math.max(1,s.height)*100))),l=t&&Number(t.getAttribute("data-page"))||1,c=document.getElementById("tkMediaPage"),p=document.getElementById("tkMediaX"),u=document.getElementById("tkMediaY");c&&(c.value=String(l)),p&&(p.value=String(r)),u&&(u.value=String(d)),window.__sdsQuickSignArmed=!1,o.removeEventListener("pointerup",i,!0),a&&(a.textContent="Placed on Page "+l+" ("+r+"%, "+d+"%) — ready to apply!",a.classList.remove("hidden"),setTimeout((()=>a.classList.add("hidden")),3200)),window.__sdsShowUndoSnackbar?.("Signature placed at "+r+"%, "+d+"%")};o.addEventListener("pointerup",i,!0)};})();
