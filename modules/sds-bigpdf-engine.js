!function(e,t){"use strict";if("object"==typeof module&&module.exports)module.exports=t();else if("function"==typeof define&&define.amd)define([],t);else{var r=t();e&&(e.SDSBigPdfEngine=r,e.SDS_BIGPDF_ENGINE=r)}}("undefined"!=typeof globalThis?globalThis:"undefined"!=typeof self?self:this,(function(){"use strict";var e="sds-bigpdf-engine",t="v9.76",r=1048576,n=1024*r,a=Object.freeze(["__proto__","constructor","prototype"]),s=Object.freeze({desktop:Object.freeze({tier2MinBytes:50*r,tier3MinBytes:250*r,maxRecommendedBytes:10*n}),ipad:Object.freeze({tier2MinBytes:25*r,tier3MinBytes:100*r,maxRecommendedBytes:1*n})}),i=Object.freeze(["DCTDecode","JPXDecode","JBIG2Decode","CCITTFaxDecode","FlateDecode"]);function o(){return Object.create(null)}function d(e,t){return"number"==typeof e&&Number.isFinite(e)&&e>=0?e:t}function l(e){for(var t=e.length,r=new Uint8Array(t),n=0;n<t;n++)r[n]=255&e.charCodeAt(n);return r}function u(e,t,r){for(var n=t||0,a="number"==typeof r?Math.min(r,e.length):e.length,s=[],i=n;i<a;i+=8192){for(var o=Math.min(i+8192,a),d=[],l=i;l<o;l++)d.push(String.fromCharCode(e[l]));s.push(d.join(""))}return s.join("")}function c(e){var t,r=0;for(t=0;t<e.length;t++)r+=e[t].byteLength;var n=new Uint8Array(r),a=0;for(t=0;t<e.length;t++)n.set(e[t],a),a+=e[t].byteLength;return n}var f=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function h(e){var t=e instanceof Uint8Array?e:l(String(e||"")),r=t.length,n=Math.floor(r/536870912),a=r<<3>>>0,s=r+9+63&-64,i=new Uint8Array(s);i.set(t,0),i[r]=128,i[s-8]=n>>>24&255,i[s-7]=n>>>16&255,i[s-6]=n>>>8&255,i[s-5]=255&n,i[s-4]=a>>>24&255,i[s-3]=a>>>16&255,i[s-2]=a>>>8&255,i[s-1]=255&a;var o,d,u=1779033703,c=3144134277,h=1013904242,g=2773480762,p=1359893119,b=2600822924,v=528734635,m=1541459225,y=new Uint32Array(64);for(o=0;o<s;o+=64){for(d=0;d<16;d++){var S=o+4*d;y[d]=(i[S]<<24|i[S+1]<<16|i[S+2]<<8|i[S+3])>>>0}for(d=16;d<64;d++){var w=y[d-15],R=(w>>>7|w<<25)^(w>>>18|w<<14)^w>>>3,j=y[d-2],P=(j>>>17|j<<15)^(j>>>19|j<<13)^j>>>10;y[d]=y[d-16]+R+y[d-7]+P>>>0}var _=u,B=c,O=h,F=g,C=p,x=b,k=v,L=m;for(d=0;d<64;d++){var z=L+((C>>>6|C<<26)^(C>>>11|C<<21)^(C>>>25|C<<7))+(C&x^~C&k)+f[d]+y[d]>>>0,T=_&B^_&O^B&O;L=k,k=x,x=C,C=F+z>>>0,F=O,O=B,B=_,_=z+(((_>>>2|_<<30)^(_>>>13|_<<19)^(_>>>22|_<<10))+T>>>0)>>>0}u=u+_>>>0,c=c+B>>>0,h=h+O>>>0,g=g+F>>>0,p=p+C>>>0,b=b+x>>>0,v=v+k>>>0,m=m+L>>>0}var A=[u,c,h,g,p,b,v,m],D="";for(o=0;o<8;o++){for(var M=A[o].toString(16);M.length<8;)M="0"+M;D+=M}return D}function g(){this.bytes=[],this.cur=0,this.bitCount=0}g.prototype.writeBits=function(e,t){for(var r=0;r<t;r++)this.cur|=(e>>>r&1)<<this.bitCount,this.bitCount++,8===this.bitCount&&(this.bytes.push(this.cur),this.cur=0,this.bitCount=0)},g.prototype.writeRevBits=function(e,t){for(var r=t-1;r>=0;r--)this.cur|=(e>>>r&1)<<this.bitCount,this.bitCount++,8===this.bitCount&&(this.bytes.push(this.cur),this.cur=0,this.bitCount=0)},g.prototype.finish=function(){return this.bitCount>0&&(this.bytes.push(this.cur),this.cur=0,this.bitCount=0),new Uint8Array(this.bytes)};var p=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],b=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],v=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],m=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];function y(e,t){t<=143?e.writeRevBits(48+t,8):t<=255?e.writeRevBits(t-144+400,9):t<=279?e.writeRevBits(t-256,7):e.writeRevBits(t-280+192,8)}function S(e){var t=e instanceof Uint8Array?e:l(String(e||"")),r=new g;r.writeBits(1,1),r.writeBits(1,2);var n,a=t.length,s=new Int32Array(4096),i=new Int32Array(a);for(n=0;n<4096;n++)s[n]=-1;for(var o=0;o<a;){var d=0,u=0;if(o+2<a){var c=4095&(t[o]<<4^t[o+1]<<2^t[o+2]),f=s[c];i[o]=f,s[c]=o;for(var h=0;-1!==f&&o-f<=32768&&h<32;){for(var S=Math.min(258,a-o),w=0;w<S&&t[f+w]===t[o+w];)w++;if(w>=3&&w>d&&(u=o-f,258===(d=w)))break;f=i[f],h++}}if(d>=3){var R=0;for(R=p.length-1;R>=0&&!(d>=p[R]);R--);y(r,257+R),b[R]>0&&r.writeBits(d-p[R],b[R]);var j=0;for(j=v.length-1;j>=0&&!(u>=v[j]);j--);r.writeRevBits(j,5),m[j]>0&&r.writeBits(u-v[j],m[j]);for(var P=1;P<d;P++)if(o+P+2<a){var _=4095&(t[o+P]<<4^t[o+P+1]<<2^t[o+P+2]);i[o+P]=s[_],s[_]=o+P}o+=d}else y(r,t[o]),o++}y(r,256);var B=r.finish(),O=function(e){for(var t=1,r=0,n=0;n<e.length;n++)r=(r+(t=(t+e[n])%65521))%65521;return(r<<16|t)>>>0}(t),F=new Uint8Array(2+B.length+4);return F[0]=120,F[1]=156,F.set(B,2),F[F.length-4]=O>>>24&255,F[F.length-3]=O>>>16&255,F[F.length-2]=O>>>8&255,F[F.length-1]=255&O,F}function w(e){if("function"==typeof require)try{var t=require("zlib");if(t&&"function"==typeof t.deflateSync){var r=t.deflateSync(e,{level:6});return new Uint8Array(r.buffer,r.byteOffset,r.byteLength)}}catch(e){}return S(e)}function R(e,t){var r,n=new Int32Array(16);for(r=0;r<t;r++)e[r]>0&&n[e[r]]++;for(var a=new Int32Array(16),s=0,i=1;i<=15;i++)s=s+n[i-1]<<1,a[i]=s;var d=o();for(r=0;r<t;r++){var l=e[r];l>0&&(d[l<<16|a[l]++]=r)}return d}function j(e){var t=e instanceof Uint8Array?e:new Uint8Array(e);if(t.length<6)throw new Error("Invalid zlib stream: too short.");var r=t[0],n=t[1];if(8!=(15&r)||((r<<8)+n)%31!=0)throw new Error("Invalid zlib header.");var a=32&n?6:2,s=0,i=0;function o(e){for(;i<e;){if(a>=t.length)throw new Error("Unexpected EOF in zlib stream.");s|=t[a++]<<i,i+=8}var r=s&(1<<e)-1;return s>>>=e,i-=e,r}function d(e){for(var t=0,r=1;r<=15;r++){var n=r<<16|(t=t<<1|o(1));if(void 0!==e[n])return e[n]}throw new Error("Invalid Huffman code in deflate stream.")}var l,u=new Uint8Array(288);for(l=0;l<=143;l++)u[l]=8;for(l=144;l<=255;l++)u[l]=9;for(l=256;l<=279;l++)u[l]=7;for(l=280;l<=287;l++)u[l]=8;var c=R(u,288),f=new Uint8Array(32);for(l=0;l<32;l++)f[l]=5;for(var h=R(f,32),g=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],y=[],S=0;!S;){S=o(1);var w=o(2);if(0===w){if(s=0,i=0,a+4>t.length)throw new Error("Truncated stored deflate block.");var j=t[a]|t[a+1]<<8,P=t[a+2]|t[a+3]<<8;if(a+=4,(65535&(65535^j))!==P)throw new Error("Invalid stored block length.");for(l=0;l<j;l++)y.push(t[a++])}else{if(1!==w&&2!==w)throw new Error("Reserved deflate block type 3.");var _=c,B=h;if(2===w){var O=o(5)+257,F=o(5)+1,C=o(4)+4,x=new Uint8Array(19);for(l=0;l<C;l++)x[g[l]]=o(3);for(var k=R(x,19),L=O+F,z=new Uint8Array(L),T=0;T<L;){var A=d(k);if(A<16)z[T++]=A;else if(16===A)for(var D=o(2)+3,M=T>0?z[T-1]:0;D-- >0&&T<L;)z[T++]=M;else if(17===A)for(var N=o(3)+3;N-- >0&&T<L;)z[T++]=0;else if(18===A)for(var I=o(7)+11;I-- >0&&T<L;)z[T++]=0}_=R(z.subarray(0,O),O),B=R(z.subarray(O,L),F)}for(;;){var U=d(_);if(U<256)y.push(U);else{if(256===U)break;var E=U-257;if(E<0||E>=p.length)throw new Error("Invalid deflate length symbol.");var X=p[E]+(b[E]>0?o(b[E]):0),W=d(B);if(W<0||W>=v.length)throw new Error("Invalid deflate distance symbol.");for(var q=v[W]+(m[W]>0?o(m[W]):0),G=0;G<X;G++){y.push(y[y.length-q]);if(y.length>67108864||(e.length>64&&y.length>e.length*250))throw new Error("FlateDecode decompression limit exceeded.")}}}}}return new Uint8Array(y)}function P(e){if("function"==typeof require)try{var t=require("zlib");if(t&&"function"==typeof t.inflateSync){var r=t.inflateSync(e,{maxOutputLength:67108864});if(e.length>64&&r.byteLength>e.length*250)throw new Error("FlateDecode expansion ratio limit exceeded.");return new Uint8Array(r.buffer,r.byteOffset,r.byteLength)}}catch(e){if(/maxOutputLength|limit/i.test(String(e&&e.message||e)))throw e}return j(e)}function _(e){var t=e||{};if("ipad"===t.profile||!0===t.isIPad)return"ipad";if("desktop"===t.profile||!1===t.isIPad)return"desktop";var r="undefined"!=typeof navigator&&navigator?navigator:null,n=String(t.userAgent||r&&r.userAgent||""),a=String(t.platform||r&&r.platform||""),s=d("number"==typeof t.maxTouchPoints?t.maxTouchPoints:r&&r.maxTouchPoints,0);return/iPad|iPhone|iPod/i.test(n)||"MacIntel"===a&&s>1?"ipad":"desktop"}function B(e,t){var r=d(e,0),n=_(t),a=s[n];return r<a.tier2MinBytes?Object.freeze({tier:1,mode:"standard",profile:n,fileSizeBytes:r,badge:null,thresholds:a,capabilities:Object.freeze({allowEagerArrayBuffer:!0,useRangeTransport:!1,maxUndoStatesInRam:20,undoSpillover:"none",thumbnailStrategy:"full-grid",sidebarStorage:"buffer",compressOcrStreaming:!1,saveStrategy:"full-pdflib",guardFullRewrite:!1,autoActivateBigPdf:!1})}):r<=a.tier3MinBytes?Object.freeze({tier:2,mode:"large-stream",profile:n,fileSizeBytes:r,badge:Object.freeze({text:"Large Stream",tone:"info"}),thresholds:a,capabilities:Object.freeze({allowEagerArrayBuffer:!1,useRangeTransport:!0,maxUndoStatesInRam:1,undoSpillover:"opfs-idb",thumbnailStrategy:"lazy-visible",sidebarStorage:"blob-ref",compressOcrStreaming:!0,saveStrategy:"incremental-preferred",guardFullRewrite:!1,autoActivateBigPdf:!0})}):Object.freeze({tier:3,mode:"gb-safe-stream",profile:n,fileSizeBytes:r,badge:Object.freeze({text:"GB Mode • Zero-Copy",tone:"accent"}),thresholds:a,capabilities:Object.freeze({allowEagerArrayBuffer:!1,useRangeTransport:!0,maxUndoStatesInRam:1,undoSpillover:"opfs-idb",thumbnailStrategy:"lazy-visible",sidebarStorage:"blob-ref",compressOcrStreaming:!0,saveStrategy:"incremental-only",guardFullRewrite:!0,autoActivateBigPdf:!0,exceedsRecommendedCeiling:r>a.maxRecommendedBytes})})}class O{constructor(e){this._options=e||{},this._listeners=[],this._state=B(0,this._options),this._activeFileName=null,this._undoRamStack=[],this._undoSpilloverCount=0}getState(){return this._state}onModeChange(e){return"function"==typeof e&&this._listeners.push(e),()=>{var t=this._listeners.indexOf(e);-1!==t&&this._listeners.splice(t,1)}}_emit(e,t){for(var r=0;r<this._listeners.length;r++)try{this._listeners[r](t,e)}catch(e){}}activateForFile(e,t){var r=e&&"object"==typeof e&&"number"==typeof e.size?e.size:d(e,0),n=e&&"object"==typeof e&&e.name?String(e.name):null,a=Object.assign({},this._options,t||{}),s=this._state,i=B(r,a);this._state=i,this._activeFileName=n;var o=i.capabilities.maxUndoStatesInRam;if(this._undoRamStack.length>o){var l=this._undoRamStack.length-o;this._undoRamStack=this._undoRamStack.slice(this._undoRamStack.length-o),this._undoSpilloverCount+=l}return s.tier===i.tier&&s.profile===i.profile||this._emit(s,i),i}resetToStandard(){var e=this._state,t=B(0,this._options);return this._state=t,this._activeFileName=null,this._undoRamStack=[],this._undoSpilloverCount=0,e.tier!==t.tier&&this._emit(e,t),t}pushUndoSnapshot(e){var t=this._state.capabilities.maxUndoStatesInRam;this._undoRamStack.push(e);var r=!1;return this._undoRamStack.length>t&&(this._undoRamStack.shift(),"none"!==this._state.capabilities.undoSpillover&&(this._undoSpilloverCount++,r=!0)),{ramCount:this._undoRamStack.length,ramCap:t,spilledToOpfs:r,totalSpilled:this._undoSpilloverCount}}guardOperation(e){var t=String(e||"").toLowerCase(),r=this._state.capabilities;return"eager-arraybuffer"!==t&&"file.arraybuffer"!==t||r.allowEagerArrayBuffer?"full-rewrite"!==t&&"pdflib-full-save"!==t&&"merge-in-ram"!==t||!r.guardFullRewrite?{allowed:!0,tier:this._state.tier,mode:this._state.mode}:{allowed:!1,tier:this._state.tier,mode:this._state.mode,reason:"Full-file in-RAM rewrite is guarded in GB Safe-Stream Mode.",alternatives:["incremental-append-save","page-range-export","opfs-stream-compress"]}:{allowed:!1,tier:this._state.tier,mode:this._state.mode,reason:"Eager full-file arrayBuffer() is disabled in "+this._state.mode+" to prevent OOM.",alternatives:["SDSRangeTransport.requestDataRange","streaming-chunk-read"]}}}class F{constructor(e,t){if(!e||"number"!=typeof e.size||"function"!=typeof e.slice)throw new TypeError("SDSRangeTransport requires a File/Blob-like object with numeric size and slice(begin, end).");var r=t||{};this.file=e,this.length=e.size,this.initialData=r.initialData||null,this.progressiveDone=Boolean(r.progressiveDone),this.contentEncoding=r.contentEncoding||"",this.chunkSize=d(r.chunkSize,65536)||65536,this.maxRangeBytes=d(r.maxRangeBytes,0)||16777216,this._rangeListeners=[],this._progressiveListeners=[],this._aborted=!1,this._stats={rangeRequests:0,bytesRead:0,maxSingleReadBytes:0,lastBegin:-1,lastEnd:-1}}addRangeListener(e){"function"==typeof e&&this._rangeListeners.push(e)}addProgressiveReadListener(e){"function"==typeof e&&this._progressiveListeners.push(e)}onDataRange(e,t){for(var r=0;r<this._rangeListeners.length;r++)this._rangeListeners[r](e,t)}onDataProgressiveRead(e){for(var t=0;t<this._progressiveListeners.length;t++)this._progressiveListeners[t](e)}requestDataRange(e,t){if(this._aborted)return Promise.reject(new Error("SDSRangeTransport has been aborted."));var r=Math.max(0,Math.floor(d(e,0))),n=Math.min(this.length,Math.floor(d(t,this.length)));if(n<=r){var a=new Uint8Array(0);return this.onDataRange(r,a),Promise.resolve({begin:r,end:r,chunk:a})}var _mrb=this.maxRangeBytes||16777216;if(n-r>_mrb)return Promise.reject(new Error("Range request "+(n-r)+" B exceeds "+_mrb+" B streaming cap"));var s=this.file.slice(r,n);return("function"==typeof s.arrayBuffer?s.arrayBuffer():Promise.resolve(s)).then((e=>{if(this._aborted)throw new Error("SDSRangeTransport aborted during range read.");var t=e instanceof Uint8Array?e:new Uint8Array(e);return this._stats.rangeRequests++,this._stats.bytesRead+=t.byteLength,t.byteLength>this._stats.maxSingleReadBytes&&(this._stats.maxSingleReadBytes=t.byteLength),this._stats.lastBegin=r,this._stats.lastEnd=r+t.byteLength,this.onDataRange(r,t),{begin:r,end:r+t.byteLength,chunk:t}}))}getStats(){return Object.assign({},this._stats,{fileLength:this.length,aborted:this._aborted})}abort(){this._aborted=!0,this._rangeListeners=[],this._progressiveListeners=[]}}function C(e,t,r){var n=new F(e,r);if(t&&"function"==typeof t.PDFDataRangeTransport){var a=t.PDFDataRangeTransport;class r extends a{constructor(){super(e.size,null,!1,""),this._sdsInner=n}requestDataRange(e,t){this._sdsInner.requestDataRange(e,t).then((e=>{this.onDataRange(e.begin,e.chunk)})).catch((err=>{try{console.warn("[BigPDF RangeErr]",err);this._sdsFatalErr=err;if("function"==typeof this._onSdsFatalErr)this._onSdsFatalErr(err);this.abort()}catch(_){}}))}abort(){this._sdsInner.abort(),"function"==typeof super.abort&&super.abort()}}return new r}return n}class x{constructor(e,t){var r=t||{};this.totalPages=Math.max(0,Math.floor(d(e,0))),this.windowRadius=Math.max(1,Math.floor(d(r.windowRadius,2))),this.evictRadius=Math.max(this.windowRadius+1,Math.floor(d(r.evictRadius,3))),this.maxActiveCanvases=Math.max(1,Math.floor(d(r.maxActiveCanvases,5))),this.defaultPageWidth=d(r.defaultPageWidth,612),this.defaultPageHeight=d(r.defaultPageHeight,792),this.renderPageFn="function"==typeof r.renderPageFn?r.renderPageFn:null,this.revokeObjectURL="function"==typeof r.revokeObjectURL?r.revokeObjectURL:"undefined"!=typeof URL&&"function"==typeof URL.revokeObjectURL?URL.revokeObjectURL.bind(URL):function(){},this.currentPage=this.totalPages>0?1:0,this._slots=new Array(this.totalPages),this._activePages=o(),this._activeCount=0,this._tick=0,this._evictionCount=0,this._renderCount=0,this._observer=null;for(var n=0;n<this.totalPages;n++)this._slots[n]={pageNum:n+1,width:this.defaultPageWidth,height:this.defaultPageHeight,state:"placeholder",canvas:null,pageProxy:null,objectUrl:null,lastTouched:0}}_evictSlot(e){if(!e||"rendered"!==e.state)return!1;if(e.canvas){try{e.canvas.width=0,e.canvas.height=0,"function"==typeof e.canvas.remove&&e.canvas.remove()}catch(e){}e.canvas=null}if(e.pageProxy&&"function"==typeof e.pageProxy.cleanup)try{e.pageProxy.cleanup()}catch(e){}if(e.pageProxy=null,e.objectUrl){try{this.revokeObjectURL(e.objectUrl)}catch(e){}e.objectUrl=null}return e.state="placeholder",this._activePages[e.pageNum]&&(delete this._activePages[e.pageNum],this._activeCount--),this._evictionCount++,!0}_renderSlot(e){if(!e)return!1;if(this._tick++,e.lastTouched=this._tick,"rendered"===e.state)return!1;var t=this.renderPageFn?this.renderPageFn(e.pageNum,e):{canvas:{width:e.width,height:e.height,removed:!1,remove:function(){this.removed=!0}},pageProxy:{cleaned:!1,cleanup:function(){this.cleaned=!0}}};return e.canvas=t&&t.canvas?t.canvas:null,e.pageProxy=t&&t.pageProxy?t.pageProxy:null,e.objectUrl=t&&t.objectUrl?t.objectUrl:null,e.state="rendered",this._activePages[e.pageNum]||(this._activePages[e.pageNum]=e,this._activeCount++),this._renderCount++,!0}setCurrentPage(e){if(0===this.totalPages)return{currentPage:0,activePages:[],evictedPages:[],renderedPages:[]};var t=Math.min(this.totalPages,Math.max(1,Math.floor(d(e,1))));this.currentPage=t;var r,n=Math.max(1,t-this.windowRadius),a=Math.min(this.totalPages,t+this.windowRadius),s=[],i=[],o=Object.keys(this._activePages);for(r=0;r<o.length;r++){var l=Number(o[r]);Math.abs(l-t)>this.evictRadius&&this._evictSlot(this._activePages[l])&&s.push(l)}for(var u=n;u<=a;u++){for(var c=this._slots[u-1];c&&"rendered"!==c.state&&this._activeCount>=this.maxActiveCanvases;){for(var f=-1,h=1/0,g=Object.keys(this._activePages),p=0;p<g.length;p++){var b=Number(g[p]);if(!(b>=n&&b<=a)){var v=this._activePages[b];v.lastTouched<h&&(h=v.lastTouched,f=b)}}if(-1===f)for(var m=0;m<g.length;m++){var y=Number(g[m]),S=this._activePages[y];S.lastTouched<h&&(h=S.lastTouched,f=y)}if(-1===f||!this._evictSlot(this._activePages[f]))break;s.push(f)}this._renderSlot(c)&&i.push(u)}return{currentPage:t,activePages:Object.keys(this._activePages).map(Number).sort((function(e,t){return e-t})),evictedPages:s,renderedPages:i}}attachIntersectionObserver(e,t){var r=t||("undefined"!=typeof IntersectionObserver?IntersectionObserver:null);return!(!r||!e||(this._observer&&"function"==typeof this._observer.disconnect&&this._observer.disconnect(),this._observer=new r((e=>{for(var t=-1,r=0,n=0;n<e.length;n++){var a=e[n];if(a&&a.isIntersecting&&a.intersectionRatio>=r){var s=a.target&&a.target.getAttribute?a.target.getAttribute("data-page-num"):null,i=Number(s);Number.isFinite(i)&&i>=1&&i<=this.totalPages&&(r=a.intersectionRatio,t=i)}}-1!==t&&this.setCurrentPage(t)}),{root:e,threshold:[.1,.5]}),0))}getMemoryStats(){var e=200*this.totalPages,t=Number((8.5*this._activeCount+e/r).toFixed(2));return{totalPages:this.totalPages,currentPage:this.currentPage,activeCanvasCount:this._activeCount,maxActiveCanvases:this.maxActiveCanvases,placeholderBytes:e,estimatedRamMB:t,evictionCount:this._evictionCount,renderCount:this._renderCount}}dispose(){for(var e=Object.keys(this._activePages),t=0;t<e.length;t++)this._evictSlot(this._activePages[Number(e[t])]);this._observer&&"function"==typeof this._observer.disconnect&&(this._observer.disconnect(),this._observer=null)}}function k(e,t){var r=d(t,e.length),n=u(e,0,e.length),a=n.lastIndexOf("startxref");if(-1===a)throw new Error("Invalid PDF tail: missing startxref.");var s=n.slice(a+9),i=s.match(/\s*(\d+)/);if(!i)throw new Error("Invalid PDF tail: unreadable startxref offset.");var o=Number(i[1]);if(!Number.isFinite(o)||o<0||o>=r)throw new Error("Invalid PDF tail: startxref offset out of bounds.");if(-1===s.indexOf("%%EOF"))throw new Error("Invalid PDF tail: missing %%EOF after startxref.");var l=n.lastIndexOf("trailer"),_xr=(function(){var m=n.match(/\/Type\s*\/XRef(?![A-Za-z0-9_])/g);return m?n.lastIndexOf(m[m.length-1]):-1})(),_xs=_xr>l&&_xr<a,c=_xs?n.slice(Math.max(0,_xr-64),a):(-1!==l?n.slice(l,a):n.slice(0,a)),f=c.match(/\/Size\s+(\d+)/),h=c.match(/\/Root\s+(\d+\s+\d+\s+R)/),g=c.match(/\/Info\s+(\d+\s+\d+\s+R)/);if(!f||!h){var p=n.match(/\/Size\s+(\d+)/g),b=n.match(/\/Root\s+(\d+\s+\d+\s+R)/g);if(p&&p.length&&(f=p[p.length-1].match(/\/Size\s+(\d+)/)),b&&b.length&&(h=b[b.length-1].match(/\/Root\s+(\d+\s+\d+\s+R)/)),!g){var v=n.match(/\/Info\s+(\d+\s+\d+\s+R)/g);v&&v.length&&(g=v[v.length-1].match(/\/Info\s+(\d+\s+\d+\s+R)/))}}if(!f||!h)throw new Error("Invalid PDF tail: missing /Size or /Root in trailer.");return{originalLength:r,prevStartXref:o,size:Number(f[1]),rootRef:h[1],infoRef:g?g[1]:null,isXrefStream:Boolean(_xs)}}function L(e){for(var t=String(Math.floor(e));t.length<10;)t="0"+t;return t}function z(e,t,r){var n,s,i=r||{},o=e instanceof Uint8Array?e:new Uint8Array(e),u=d(i.originalLength,o.length),f=k(o,u),h=t||{},g=[],p=f.size,b=f.infoRef;if(Array.isArray(h.objects))for(var _q=0;_q<h.objects.length;_q++){var _qo=h.objects[_q];if(_qo&&"number"==typeof _qo.objNum&&Number.isFinite(_qo.objNum)&&_qo.objNum>0){var _qn=Math.floor(_qo.objNum);if(_qn>=p)p=_qn+1}}if(u>=1e10)f.isXrefStream=!0;if(h.infoPatch&&"object"==typeof h.infoPatch){for(var v=Object.keys(h.infoPatch),m=[],y=0;y<v.length;y++){var S=v[y];if(s=S,-1===a.indexOf(String(s))){var w=S.replace(/[^A-Za-z0-9_]/g,"");w&&m.push("/"+w+" ("+(n=h.infoPatch[S],String(n).replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)").replace(/\r/g,"\\r").replace(/\n/g,"\\n")+")"))}}if(m.length>0){var R=p++;g.push({objNum:R,gen:0,body:"<< "+m.join(" ")+" >>"}),b=R+" 0 R"}}if(Array.isArray(h.objects))for(var j=0;j<h.objects.length;j++){var P=h.objects[j];if(P&&"string"==typeof P.body){var _="number"==typeof P.objNum&&Number.isFinite(P.objNum)&&P.objNum>0?Math.floor(P.objNum):p++;_>=p&&(p=_+1),g.push({objNum:_,gen:Math.floor(d(P.gen,0)),body:P.body})}}var _gm=new Map();for(var _gi=0;_gi<g.length;_gi++)_gm.set(g[_gi].objNum,g[_gi]);g=Array.from(_gm.values()).sort((function(e,t){return e.objNum-t.objNum}));var B=[],O=u,F=l("\n");B.push(F),O+=F.byteLength;for(var C=[],x=0;x<g.length;x++){var z=g[x],T=O,A=l(z.objNum+" "+z.gen+" obj\n"+z.body+"\nendobj\n");B.push(A),O+=A.byteLength,C.push({objNum:z.objNum,gen:z.gen,offset:T})}var D=O;if(D>=1e10)f.isXrefStream=!0;if(f.isXrefStream){var _xObj=p++;C.push({objNum:_xObj,gen:0,offset:D});C.sort(function(a,b){return a.objNum-b.objNum});var _idx=[],_rows=[];for(var N=0;N<C.length;){var I=C[N].objNum,U=1;while(N+U<C.length&&C[N+U].objNum===I+U)U++;_idx.push(I,U);for(var E=0;E<U;E++){var X=C[N+E],off=X.offset;var _hi=Math.floor(off/4294967296),_lo=off-4294967296*_hi;_rows.push(1,(_hi>>>8)&255,_hi&255,(_lo>>>24)&255,(_lo>>>16)&255,(_lo>>>8)&255,_lo&255,(X.gen>>>8)&255,X.gen&255)}N+=U}var _sb=new Uint8Array(_rows),_hd="/Type /XRef /Size "+p+" /Root "+f.rootRef+" /Prev "+f.prevStartXref+(b?" /Info "+b:"")+" /W [1 6 2] /Index ["+_idx.join(" ")+"] /Length "+_sb.length;B.push(l(_xObj+" 0 obj\n<< "+_hd+" >>\nstream\n"),_sb,l("\nendstream\nendobj\nstartxref\n"+D+"\n%%EOF\n"))}else{for(var M=["xref\n","0 1\n","0000000000 65535 f \n"],N=0;N<C.length;){for(var I=C[N].objNum,U=1;N+U<C.length&&C[N+U].objNum===I+U;)U++;M.push(I+" "+U+"\n");for(var E=0;E<U;E++){for(var X=C[N+E],W=String(X.gen);W.length<5;)W="0"+W;M.push(L(X.offset)+" "+W+" n \n")}N+=U}var q=["/Size "+p,"/Root "+f.rootRef,"/Prev "+f.prevStartXref];b&&q.push("/Info "+b),M.push("trailer\n<< "+q.join(" ")+" >>\n"),M.push("startxref\n"+D+"\n%%EOF\n"),B.push(l(M.join("")))}var G=c(B);return{deltaBytes:G,originalLength:u,newTotalLength:u+G.byteLength,prevStartXref:f.prevStartXref,newStartXref:D,newSize:p,objectCountWritten:g.length,infoRef:b}}function T(e){for(var t,r=e instanceof Uint8Array?e:new Uint8Array(e),n=u(r,0,r.length),a=o(),s=[],i=/(?:^|[\r\n])(\d+)\s+(\d+)\s+obj(?:\s|(?=[<\[\(\/]))/g;null!==(t=i.exec(n));){var d=Number(t[1]),l=Number(t[2]),c=t.index+t[0].length,f=-1,h=(n.indexOf(">>",c),n.indexOf("stream",c)),g=n.indexOf("endobj",c),p=!1,b="",v=null;if(-1!==h&&(-1===g||h<g)){var m=n.slice(c,h),y=m.lastIndexOf(">>");if(-1!==y&&/^\s*$/.test(m.slice(y+2))){b=m.slice(0,y+2).trim();var S=h+6;13===r[S]&&10===r[S+1]?S+=2:10!==r[S]&&13!==r[S]||(S+=1);var w=b.match(/\/Length\s+(\d+)(?!\s+\d+\s+R)/),R=-1;if(w){var j=S+Number(w[1]);if(j<=r.length){var _=n.slice(j,Math.min(r.length,j+20));/^\s*endstream/.test(_)&&(R=j)}}if(-1===R){var B=n.indexOf("endstream",S);-1!==B&&((R=B)>S&&10===r[R-1]&&R--,R>S&&13===r[R-1]&&R--)}if(-1!==R){p=!0,v=r.subarray(S,R);var O=n.indexOf("endstream",R);f=n.indexOf("endobj",O+9)}}}if(!p){if(-1===(f=g))continue;b=n.slice(c,f).trim()}-1!==f&&(a[d]||s.push(d),a[d]={objNum:d,gen:l,dictStr:b,hasStream:p,streamBytes:v},i.lastIndex=f+6)}var F=n.match(/%%EOF/g),C=r.subarray(Math.max(0,r.length-262144)),x=u(C,0,C.length),L=/\/Encrypt\s+(?:\d+\s+\d+\s+R|<<)/.test(x),z=null;try{z=k(C,r.length)}catch(e){z=null}for(var T=!1,A=!1,D=0,M=[],N=s.slice(),I=0;I<N.length;I++){var U=a[N[I]];U&&(/\/Type\s*\/Encrypt(?![A-Za-z0-9_])/.test(U.dictStr)&&(L=!0),/\/Type\s*\/ObjStm(?![A-Za-z0-9_])/.test(U.dictStr)&&M.push(U.objNum))}if(!L&&M.length>0)for(var E=0;E<M.length;E++){var X=a[M[E]];try{if(!X||!X.hasStream||!X.streamBytes){T=!0;break}if(/\/Extends(?![A-Za-z0-9_])/.test(X.dictStr)){A=!0,T=!0;break}if(/\/DecodeParms(?![A-Za-z0-9_])/.test(X.dictStr)){T=!0;break}var W=X.dictStr.match(/\/Filter\s*(\[[^\]]*\]|\/[A-Za-z0-9_]+)/),q=X.streamBytes;if(W){var G=W[1];if(!/^\s*\/FlateDecode\s*$/.test(G)&&!/^\s*\[\s*\/FlateDecode\s*\]\s*$/.test(G)){T=!0;break}q=P(X.streamBytes)}var H=X.dictStr.match(/\/N\s+(\d+)/),Z=X.dictStr.match(/\/First\s+(\d+)/);if(!H||!Z){T=!0;break}var J=Number(H[1]),V=Number(Z[1]);if(!Number.isFinite(J)||!Number.isFinite(V)||J<=0||V>q.length){T=!0;break}var $=u(q,0,V).trim().split(/\s+/);if($.length<2*J){T=!0;break}for(var K=[],Q=0;Q<J;Q++){var Y=Number($[2*Q]),ee=Number($[2*Q+1]);if(!Number.isFinite(Y)||!Number.isFinite(ee)||Y<=0||ee<0){T=!0;break}K.push({objNum:Y,absStart:V+ee})}if(T)break;for(var te=0;te<K.length;te++){var re=K[te].absStart,ne=te+1<K.length?K[te+1].absStart:q.length;if(re<V||ne<re||ne>q.length){T=!0;break}var ae=u(q,re,ne).trim(),se=K[te].objNum;a[se]||(s.push(se),a[se]={objNum:se,gen:0,dictStr:ae,hasStream:!1,streamBytes:null,fromObjStm:!0}),D++}if(T)break}catch(e){T=!0;break}}return{objects:a,order:s,eofCount:F?F.length:1,tailMeta:z,isEncrypted:L,objStmCount:M.length,objStmUnpackedCount:D,objStmExtendsDetected:A,objStmUnpackFailed:T}}function A(e){for(var t=0;t<i.length;t++)if(-1!==e.indexOf("/"+i[t]))return!0;return!1}function D(e){for(var t,r=[],n=/(\d+)\s+(\d+)\s+R\b/g;null!==(t=n.exec(e));)r.push(Number(t[1]));return r}function M(e,t){var r=t||{},n=e instanceof Uint8Array?e:e&&e.buffer?new Uint8Array(e):null;if(!n&&e&&"function"==typeof e.slice){var a=Math.min(e.size,d(r.sampleBytes,524288));return Promise.all([e.slice(0,a).arrayBuffer(),e.slice(Math.max(0,e.size-262144),e.size).arrayBuffer()]).then((function(t){var n=u(new Uint8Array(t[0])),a=(u(new Uint8Array(t[1])).match(/%%EOF/g)||[]).length,s=/stream[\r\n]/.test(n)&&!/\/FlateDecode/.test(n),i=/\/Thumb\s+\d+\s+\d+\s+R/.test(n),o=[];a>1&&o.push("multiple-incremental-revisions"),s&&o.push("uncompressed-streams-detected"),i&&o.push("embedded-thumbnails");var d=o.length>0;return{sampledBytes:t[0].byteLength+t[1].byteLength,totalBytes:e.size,eofCount:a,worthOptimizing:d,reasons:o,bannerState:{visible:d,headline:d?"Lossless PDF savings detected":null,actionLabel:"Lossless Shrink in Background",autoOptimizeOptIn:Boolean(r.autoOptimizeOptIn)}}}))}var s=T(n);if(s.isEncrypted)return{totalBytes:n.length,objectCount:s.order.length,eofCount:s.eofCount,duplicateStreamCount:0,duplicateStreamBytes:0,uncompressedStreams:0,uncompressedBytes:0,thumbnailCount:0,estimatedSavingsBytes:0,estimatedSavingsPct:0,worthOptimizing:!1,reasons:["encrypted-skipped"],bannerState:{visible:!1,headline:null,actionLabel:"Lossless Shrink in Background",autoOptimizeOptIn:!1}};for(var i=o(),l=0,c=0,f=0,g=0,p=0,b=0;b<s.order.length;b++){var v=s.objects[s.order[b]];if(/\/Thumb\s+\d+\s+\d+\s+R/.test(v.dictStr)&&p++,v.hasStream&&v.streamBytes){var m=h(v.streamBytes);i[m]?(l++,c+=v.streamBytes.byteLength):i[m]=v.objNum,!A(v.dictStr)&&-1===v.dictStr.indexOf("/Filter")&&v.streamBytes.byteLength>=64&&(f++,g+=v.streamBytes.byteLength)}}var y=c+Math.floor(.45*g),S=n.length>0?Number((y/n.length*100).toFixed(2)):0,w=[];l>0&&w.push("duplicate-streams:"+l),f>0&&w.push("uncompressed-streams:"+f),s.eofCount>1&&w.push("incremental-revisions:"+s.eofCount),p>0&&w.push("thumbnails:"+p);var R=y>=256||l>0||f>0||s.eofCount>1;return{totalBytes:n.length,objectCount:s.order.length,eofCount:s.eofCount,duplicateStreamCount:l,duplicateStreamBytes:c,uncompressedStreams:f,uncompressedBytes:g,thumbnailCount:p,estimatedSavingsBytes:y,estimatedSavingsPct:S,worthOptimizing:R,reasons:w,bannerState:{visible:R,headline:R?"Save ~"+S+"% losslessly without altering quality":null,actionLabel:"Lossless Shrink in Background",autoOptimizeOptIn:Boolean(r.autoOptimizeOptIn)}}}function N(e,t,r){var n=e;return n=/\/Length\s+\d+/.test(n)?n.replace(/\/Length\s+\d+/,"/Length "+t):n.replace(/>>\s*$/," /Length "+t+" >>"),r&&-1===n.indexOf("/Filter")&&(n=n.replace(/>>\s*$/," /Filter /FlateDecode >>")),n}function I(e,t,r,n){for(var a=r,s=n-1;s>=0;s--)e[t+s]=255&a,a=Math.floor(a/256)}function U(e,t){var r,n=t||{},a=e instanceof Uint8Array?e:new Uint8Array(e||0);function s(e){return{bytes:a,stats:{originalBytes:a.byteLength,optimizedBytes:a.byteLength,savedBytes:0,savedPct:0,originalObjects:0,objStmUnpackedObjects:0,deadObjectsStripped:0,duplicatesMerged:0,streamsFlateCompressed:0,streamsSkippedImageCodec:0,thumbnailsStripped:0,privateMetadataStripped:0,objStmPackedObjects:0,usedCompressedXRef:!1,skippedReason:e},skippedReason:e,overwroteOriginal:!1}}if(!a||a.byteLength<8||-1===u(a,0,Math.min(1024,a.byteLength)).indexOf("%PDF-"))return s("invalid_pdf");try{r=T(a)}catch(e){return s("parse_error")}var i=r.objects,d={originalBytes:a.byteLength,optimizedBytes:a.byteLength,savedBytes:0,savedPct:0,originalObjects:r.order.length,objStmUnpackedObjects:r.objStmUnpackedCount||0,deadObjectsStripped:0,duplicatesMerged:0,streamsFlateCompressed:0,streamsSkippedImageCodec:0,thumbnailsStripped:0,privateMetadataStripped:0,objStmPackedObjects:0,usedCompressedXRef:!1,skippedReason:null};function f(e){return d.optimizedBytes=a.byteLength,d.savedBytes=0,d.savedPct=0,d.skippedReason=e,{bytes:a,stats:d,skippedReason:e,overwroteOriginal:!1}}if(r.isEncrypted)return f("encrypted");if(r.objStmExtendsDetected)return f("objstm_extends_unsupported");if(r.objStmUnpackFailed)return f("objstm_unsupported");if(!r.tailMeta||!r.tailMeta.rootRef)return f("root_unresolved");var g=Number(r.tailMeta.rootRef.split(/\s+/)[0]),p=r.tailMeta.infoRef?Number(r.tailMeta.infoRef.split(/\s+/)[0]):null;if(!Number.isFinite(g)||!i[g])return f("root_unresolved");var b,v=r.order.slice();for(b=0;b<v.length;b++){var m=i[v[b]];n.stripThumbnails&&/\/Thumb\s+\d+\s+\d+\s+R/.test(m.dictStr)&&(m.dictStr=m.dictStr.replace(/\/Thumb\s+\d+\s+\d+\s+R/g,""),d.thumbnailsStripped++),n.stripPrivateMetadata&&/\/PieceInfo\s+(?:\d+\s+\d+\s+R|<<[^>]*>>)/.test(m.dictStr)&&(m.dictStr=m.dictStr.replace(/\/PieceInfo\s+(?:\d+\s+\d+\s+R|<<[^>]*>>)/g,""),d.privateMetadataStripped++)}var y=o(),S=[];for(i[g]&&(y[g]=!0,S.push(g)),p&&i[p]&&(y[p]=!0,S.push(p));S.length>0;){var R=i[S.shift()];if(R)for(var j=D(R.dictStr),P=0;P<j.length;P++){var _=j[P];!y[_]&&i[_]&&(y[_]=!0,S.push(_))}}var B=[],O=0;for(b=0;b<v.length;b++){var F=v[b],C=i[F];C&&(/\/Type\s*\/(?:ObjStm|XRef)(?![A-Za-z0-9_])/.test(C.dictStr)||(y[F]?(B.push(F),/\/Type\s*\/Page(?![A-Za-z0-9_])/.test(C.dictStr)&&O++):d.deadObjectsStripped++))}if(!y[g]||0===B.length||O<1)return f(y[g]?"no_pages_resolved":"root_unresolved");var x=o(),k=o(),z=[];for(b=0;b<B.length;b++){var M=B[b],U=i[M];if(U.hasStream&&U.streamBytes&&M!==g&&M!==p){var E=U.dictStr.replace(/\/Length\s+\d+/g,"").replace(/\s+/g," ").trim(),X=h(U.streamBytes)+"|"+E;if(x[X]){k[M]=x[X],d.duplicatesMerged++;continue}x[X]=M}z.push(M)}if(d.duplicatesMerged>0)for(b=0;b<z.length;b++){var W=i[z[b]];W.dictStr=W.dictStr.replace(/(\d+)\s+(\d+)\s+R\b/g,(function(e,t,r){var n=k[Number(t)];return n?n+" "+r+" R":e}))}for(b=0;b<z.length;b++){var q=i[z[b]];if(q.hasStream&&q.streamBytes)if(A(q.dictStr))/\/(DCTDecode|JPXDecode|JBIG2Decode|CCITTFaxDecode)/.test(q.dictStr)&&d.streamsSkippedImageCodec++;else if(-1===q.dictStr.indexOf("/Filter")&&q.streamBytes.byteLength>=32){var G=w(q.streamBytes);G.byteLength+22<q.streamBytes.byteLength&&(q.streamBytes=G,q.dictStr=N(q.dictStr,G.byteLength,!0),d.streamsFlateCompressed++)}}z.sort((function(e,t){return e-t}));var H=o();for(b=0;b<z.length;b++)H[z[b]]=b+1;var Z=[];for(b=0;b<z.length;b++){var J=z[b],V=H[J],$=i[J],K=$.dictStr.replace(/(\d+)\s+(\d+)\s+R\b/g,(function(e,t,r){var n=H[Number(t)];return n?n+" "+r+" R":e}));Z.push({objNum:V,gen:0,dictStr:K,hasStream:$.hasStream,streamBytes:$.streamBytes})}var Q=H[g],Y=p&&H[p]?H[p]:null,ee=!1!==n.useObjStm&&Z.length>=3,te=[],re=0;function ne(e){te.push(e),re+=e.byteLength}function ae(e){ne(l(e))}if(ae(ee?"%PDF-1.5\n%âãÏÓ\n":"%PDF-1.4\n%âãÏÓ\n"),ee){var se=[],ie=[];for(b=0;b<Z.length;b++){var oe=Z[b];oe.hasStream||oe.objNum===Q||0!==oe.gen?ie.push(oe):se.push(oe)}var de=o();for(b=0;b<ie.length;b++){var le=ie[b];if(de[le.objNum]={type:1,field2:re,field3:0},le.hasStream){var ue=N(le.dictStr,le.streamBytes.byteLength,!1);ae(le.objNum+" 0 obj\n"+ue+"\nstream\n"),ne(le.streamBytes),ae("\nendstream\nendobj\n")}else ae(le.objNum+" 0 obj\n"+le.dictStr+"\nendobj\n")}var ce=Z.length+1;if(se.length>0){var fe=ce++,he=[],ge=[],pe=0;for(b=0;b<se.length;b++){var be=se[b];he.push(be.objNum+" "+pe);var ve=be.dictStr+"\n";ge.push(ve),pe+=ve.length,de[be.objNum]={type:2,field2:fe,field3:b}}var me=he.join(" ")+"\n",ye=l(me+ge.join("")),Se=w(ye),we=Se.byteLength<ye.byteLength,Re=we?Se:ye;de[fe]={type:1,field2:re,field3:0},ae(fe+" 0 obj\n<< /Type /ObjStm /N "+se.length+" /First "+me.length+(we?" /Filter /FlateDecode":"")+" /Length "+Re.byteLength+" >>\nstream\n"),ne(Re),ae("\nendstream\nendobj\n"),d.objStmPackedObjects=se.length}var je=ce++,Pe=ce,_e=re;de[je]={type:1,field2:_e,field3:0};var Be=new Uint8Array(7*Pe);Be[0]=0,I(Be,1,0,4),I(Be,5,65535,2);for(var Oe=1;Oe<Pe;Oe++){var Fe=de[Oe],Ce=7*Oe;Fe&&(Be[Ce]=Fe.type,I(Be,Ce+1,Fe.field2,4),I(Be,Ce+5,Fe.field3,2))}var xe=w(Be),ke=xe.byteLength<Be.byteLength,Le=ke?xe:Be;ae(je+" 0 obj\n<< /Type /XRef /Size "+Pe+" /W [1 4 2] /Root "+Q+" 0 R"+(Y?" /Info "+Y+" 0 R":"")+(ke?" /Filter /FlateDecode":"")+" /Length "+Le.byteLength+" >>\nstream\n"),ne(Le),ae("\nendstream\nendobj\nstartxref\n"+_e+"\n%%EOF\n"),d.usedCompressedXRef=!0}else{var ze=new Array(Z.length+1);for(b=0;b<Z.length;b++){var Te=Z[b];if(ze[Te.objNum]=re,Te.hasStream){var Ae=N(Te.dictStr,Te.streamBytes.byteLength,!1);ae(Te.objNum+" 0 obj\n"+Ae+"\nstream\n"),ne(Te.streamBytes),ae("\nendstream\nendobj\n")}else ae(Te.objNum+" 0 obj\n"+Te.dictStr+"\nendobj\n")}for(var De=re,Me=["xref\n0 "+(Z.length+1)+"\n0000000000 65535 f \n"],Ne=1;Ne<=Z.length;Ne++)Me.push(L(ze[Ne])+" 00000 n \n");Me.push("trailer\n<< /Size "+(Z.length+1)+" /Root "+Q+" 0 R"+(Y?" /Info "+Y+" 0 R":"")+" >>\nstartxref\n"+De+"\n%%EOF\n"),ae(Me.join(""))}var Ie=c(te);return Ie.byteLength>=a.byteLength&&!0!==n.allowNoGain?f("no_size_gain"):(d.optimizedBytes=Ie.byteLength,d.savedBytes=Math.max(0,d.originalBytes-d.optimizedBytes),d.savedPct=d.originalBytes>0?Number((d.savedBytes/d.originalBytes*100).toFixed(2)):0,{bytes:Ie,stats:d,skippedReason:null,overwroteOriginal:!1})}function E(e){var t=e||{},r=Boolean(t.autoOptimizeOptIn),n=!1;return{getConfig:function(){return{autoOptimizeOptIn:r,actionLabel:"Lossless Shrink in Background",neverOverwritesOriginal:!0}},setAutoOptimizeOptIn:function(e){return r=Boolean(e)},runBackground:function(e,r){return n=!1,new Promise((function(a,s){("function"==typeof setTimeout?setTimeout:function(e){e()})((function(){if(n)s(new Error("Background lossless optimization cancelled."));else try{var i=U(e,Object.assign({},t,r||{}));a(i)}catch(e){s(e)}}),0)}))},abort:function(){n=!0}}}function X(e){for(var t=e||"BT /F1 12 Tf 72 720 Td (SDS BigPDF Engine Lossless Dedupe Test "+"ABCDEFGH12345678 ".repeat(24)+") Tj ET",r=l(t),n=["1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n","2 0 obj\n<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>\nendobj\n","3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 5 0 R /Resources << /Font << /F1 7 0 R >> >> >>\nendobj\n","4 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> >> >>\nendobj\n","5 0 obj\n<< /Length "+r.length+" >>\nstream\n"+t+"\nendstream\nendobj\n","6 0 obj\n<< /Length "+r.length+" >>\nstream\n"+t+"\nendstream\nendobj\n","7 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n","8 0 obj\n<< /DeadOrphan (unreferenced revision debris) >>\nendobj\n"],a="%PDF-1.4\n",s=[0],i=0;i<n.length;i++)s.push(a.length),a+=n[i];var o=a.length;a+="xref\n0 "+(n.length+1)+"\n0000000000 65535 f \n";for(var d=1;d<=n.length;d++)a+=L(s[d])+" 00000 n \n";return l(a+="trailer\n<< /Size "+(n.length+1)+" /Root 1 0 R >>\nstartxref\n"+o+"\n%%EOF\n")}return Object.freeze({moduleId:e,version:t,round:29,THRESHOLDS:s,detectDeviceProfile:_,evaluateMemoryTier:B,AdaptiveMemoryModeController:O,SDSRangeTransport:F,createPdfJsRangeTransport:C,VirtualizedPageWindowManager:x,parsePdfTailMetadata:k,buildIncrementalUpdate:z,writeIncrementalPdf:function(e,t,n){var a=n||{},s=d(a.chunkSize,4*r)||4*r,i=String(a.suggestedName||e&&e.name||"document-updated.pdf"),o=t instanceof Uint8Array?t:new Uint8Array(t),l=a.showSaveFilePicker||("undefined"!=typeof window&&"function"==typeof window.showSaveFilePicker?window.showSaveFilePicker.bind(window):null),u=a.storage||("undefined"!=typeof navigator&&navigator.storage?navigator.storage:null);function c(t){var r=0,n=e.size;return function a(){if(r>=n)return Promise.resolve(t.write(o)).then((function(){return t.close()}));var i=Math.min(n,r+s),d=e.slice(r,i);return("function"==typeof d.arrayBuffer?d.arrayBuffer():Promise.resolve(d)).then((function(e){var n=e instanceof Uint8Array?e:new Uint8Array(e);return r=i,Promise.resolve(t.write(n)).then(a)}))}()}if(l&&!a.forceOpfs&&!a.forceBlob)return Promise.resolve(l({suggestedName:i,types:[{description:"PDF Document",accept:{"application/pdf":[".pdf"]}}]})).then((function(t){return t.createWritable().then((function(t){return c(t).then((function(){return{strategy:"file-system-access",suggestedName:i,originalBytes:e.size,deltaBytes:o.byteLength,bytesWritten:e.size+o.byteLength,peakChunkBytes:Math.min(s,e.size)}}))}))}));if(u&&"function"==typeof u.getDirectory&&!a.forceBlob)return Promise.resolve(u.getDirectory()).then((function(e){return e.getFileHandle(i,{create:!0})})).then((function(t){return t.createWritable().then((function(t){return c(t).then((function(){return{strategy:"opfs",suggestedName:i,originalBytes:e.size,deltaBytes:o.byteLength,bytesWritten:e.size+o.byteLength,peakChunkBytes:Math.min(s,e.size)}}))}))}));var f=a.BlobCtor||("undefined"!=typeof Blob?Blob:null),h=f?new f([e,o],{type:"application/pdf"}):{parts:[e,o],size:e.size+o.byteLength,type:"application/pdf"};return Promise.resolve({strategy:"blob-slice",suggestedName:i,originalBytes:e.size,deltaBytes:o.byteLength,bytesWritten:e.size+o.byteLength,blob:h})},probePdfBloat:M,optimizePdfLossless:U,createLosslessOptimizerWorker:E,sha256Hex:h,buildSampleTestPdf:X,runSelfTest:function(){var a=0,s=[];function i(e,t){t?a++:s.push(e)}var o=B(10*r,{profile:"desktop"}),d=B(120*r,{profile:"desktop"}),f=B(600*r,{profile:"desktop"});i("desktop-tier1-standard",1===o.tier&&"standard"===o.mode&&!0===o.capabilities.allowEagerArrayBuffer&&null===o.badge),i("desktop-tier2-large",2===d.tier&&"large-stream"===d.mode&&1===d.capabilities.maxUndoStatesInRam&&!0===d.capabilities.useRangeTransport),i("desktop-tier3-gb",3===f.tier&&"gb-safe-stream"===f.mode&&"GB Mode • Zero-Copy"===f.badge.text&&!0===f.capabilities.guardFullRewrite);var g=B(20*r,{profile:"ipad"}),p=B(40*r,{profile:"ipad"}),b=B(150*r,{profile:"ipad"});i("ipad-tier1-standard",1===g.tier&&"ipad"===g.profile),i("ipad-tier2-large-at-40mb",2===p.tier&&"large-stream"===p.mode),i("ipad-tier3-gb-at-150mb",3===b.tier&&"gb-safe-stream"===b.mode);var v=new O({profile:"desktop"}),m=0;v.onModeChange((function(){m++})),v.activateForFile({name:"huge.pdf",size:4*n}),i("controller-tier3-guard-blocks-rewrite",!1===v.guardOperation("full-rewrite").allowed&&!1===v.guardOperation("eager-arraybuffer").allowed);var y=v.pushUndoSnapshot({id:1}),R=v.pushUndoSnapshot({id:2});i("controller-undo-capped-to-1-with-spillover",1===y.ramCount&&1===R.ramCount&&!0===R.spilledToOpfs),v.activateForFile({name:"small.pdf",size:2*r}),i("controller-auto-resets-to-standard",1===v.getState().tier&&"standard"===v.getState().mode&&2===m);var P=new x(5e3,{windowRadius:2,evictRadius:3,maxActiveCanvases:5}),k=P.setCurrentPage(1);i("virtual-window-page1",3===k.activePages.length&&"1,2,3"===k.activePages.join(","));var L=P.setCurrentPage(2500);i("virtual-window-page2500-capped-5",5===L.activePages.length&&"2498,2499,2500,2501,2502"===L.activePages.join(",")&&3===L.evictedPages.length);for(var D=0,N=10;N<=4990;N+=333){P.setCurrentPage(N);var I=P.getMemoryStats();I.activeCanvasCount>D&&(D=I.activeCanvasCount)}var W=P.getMemoryStats();i("virtual-window-5000p-never-exceeds-5",D<=5&&W.activeCanvasCount<=5&&W.estimatedRamMB<60&&W.evictionCount>10),P.dispose(),i("virtual-window-dispose-zeros-canvases",0===P.getMemoryStats().activeCanvasCount);var q=l("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"),G={size:q.length,slice:function(e,t){var r=q.slice(e,t);return{arrayBuffer:function(){return Promise.resolve(r.buffer)}}}},H=new F(G);i("range-transport-es6-instance",H instanceof F&&H.length===q.length),H.addRangeListener((function(e,t){10===e&&t.length}));var Z=H.requestDataRange(10,16);i("range-transport-returns-promise",Z&&"function"==typeof Z.then);var J=X(),V=z(J,{infoPatch:{Title:"Incremental Safe Save",Producer:"SDS BigPDF Engine v9.75"}}),$=c([J,V.deltaBytes]),K=u($);i("incremental-preserves-original-prefix",$.byteLength===J.byteLength+V.deltaBytes.byteLength),i("incremental-has-prev-and-double-eof",-1!==K.indexOf("/Prev ")&&2===(K.match(/%%EOF/g)||[]).length),i("incremental-new-size-incremented",10===V.newSize&&1===V.objectCountWritten);var Q=M(J);i("bloat-probe-detects-dup-and-uncompressed",!0===Q.worthOptimizing&&1===Q.duplicateStreamCount&&2===Q.uncompressedStreams&&!0===Q.bannerState.visible);var Y=U(J,{useObjStm:!0});i("lossless-opt-merges-dup-and-strips-dead",1===Y.stats.duplicatesMerged&&1===Y.stats.deadObjectsStripped),i("lossless-opt-flate-and-objstm",Y.stats.streamsFlateCompressed>=1&&!0===Y.stats.usedCompressedXRef&&Y.stats.objStmPackedObjects>=1),i("lossless-opt-reduces-size-and-preserves-orig",Y.stats.optimizedBytes<Y.stats.originalBytes&&!1===Y.overwroteOriginal),i("sha256-fips-vector","ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"===h("abc")),i("skip-flate-for-jpeg-jpx-jbig2",A("<< /Filter /DCTDecode >>")&&A("<< /Filter /JPXDecode >>")&&A("<< /Filter /JBIG2Decode >>")&&!A("<< /Length 120 >>"));var ee=E({autoOptimizeOptIn:!1});i("worker-wrapper-optin-default-false",!1===ee.getConfig().autoOptimizeOptIn&&!0===ee.getConfig().neverOverwritesOriginal);class te{constructor(e){this.length=e,this.received=[]}onDataRange(e,t){this.received.push([e,t.length])}abort(){this.aborted=!0}}var re=C(G,{PDFDataRangeTransport:te});i("pdfjs-es6-subclass-instance",re instanceof te&&re.length===q.length);var ne=new x(100),ae=null;function se(e){ae=e,this.disconnected=!1}se.prototype.disconnect=function(){this.disconnected=!0};var ie=ne.attachIntersectionObserver({id:"viewer"},se);ae&&ae([{isIntersecting:!0,intersectionRatio:.8,target:{getAttribute:function(){return"42"}}}]),i("intersection-observer-updates-page",!0===ie&&42===ne.currentPage&&5===ne.getMemoryStats().activeCanvasCount),ne.dispose(),i("detect-ipad-ua","ipad"===_({userAgent:"Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)"})),i("detect-ipad-macintel-touch","ipad"===_({platform:"MacIntel",maxTouchPoints:5})),v.activateForFile({name:"gb.pdf",size:1*n}),v.resetToStandard(),i("controller-explicit-reset-standard",1===v.getState().tier&&"standard"===v.getState().mode);var oe=U(Y.bytes,{useObjStm:!0});i("r27-double-opt-idempotent-no-corruption",("no_size_gain"===oe.skippedReason||null===oe.skippedReason)&&oe.bytes.byteLength<=Y.bytes.byteLength&&oe.bytes.byteLength>300&&oe.stats.objStmUnpackedObjects>=1&&0===oe.stats.deadObjectsStripped);var de=l(u(J).replace("trailer\n<< /Size 9 /Root 1 0 R >>","trailer\n<< /Size 9 /Root 1 0 R /Encrypt 8 0 R >>")),le=U(de);i("r27-encrypted-fails-closed-untouched","encrypted"===le.skippedReason&&0===le.stats.savedBytes&&le.bytes===de);var ue=l(u(J).replace("/Root 1 0 R","/Root 999 0 R")),ce=U(ue);i("r27-unresolved-root-fails-closed","root_unresolved"===ce.skippedReason&&0===ce.stats.savedBytes&&ce.bytes===ue);var fe=l("%PDF-1.5\n1 0 obj\n<< /Type /ObjStm /N 1 /First 5 /Filter /FlateDecode /Length 4 >>\nstream\nXXXX\nendstream\nendobj\ntrailer\n<< /Size 2 /Root 9 0 R >>\nstartxref\n0\n%%EOF\n"),he=U(fe);i("r27-corrupt-objstm-fails-closed","objstm_unsupported"===he.skippedReason&&0===he.stats.savedBytes&&he.bytes===fe);var ge=l("SDS PDF Studio Round 27 Inflate/Deflate Parity Test! ".repeat(12));i("r27-purejs-zlib-roundtrip",u(j(S(ge)))===u(ge));var pe=w(l("1 0\n<< /Type /Catalog /Pages 2 0 R >>\n")),be=c([l("%PDF-1.5\n10 0 obj\n<< /Type /ObjStm /N 1 /First 4 /Extends 9 0 R /Filter /FlateDecode /Length "+pe.byteLength+" >>\nstream\n"),pe,l("\nendstream\nendobj\ntrailer\n<< /Size 11 /Root 1 0 R >>\nstartxref\n0\n%%EOF\n")]),ve=h(be),me=U(be);i("r28-objstm-extends-fails-closed","objstm_extends_unsupported"===me.skippedReason&&0===me.stats.savedBytes&&me.bytes===be&&h(me.bytes)===ve);var ye="BT /F1 12 Tf 72 720 Td (Interactive Survival Test "+"DATA1234 ".repeat(16)+") Tj ET",Se=U(l("%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R /AcroForm 6 0 R /Outlines 8 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> /Annots [7 0 R] >>\nendobj\n4 0 obj\n<< /Length "+ye.length+" >>\nstream\n"+ye+"\nendstream\nendobj\n5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n6 0 obj\n<< /Fields [9 0 R] >>\nendobj\n7 0 obj\n<< /Type /Annot /Subtype /Link /Rect [72 700 200 720] /A << /S /URI /URI (https://example.com) >> >>\nendobj\n8 0 obj\n<< /Type /Outlines /First 10 0 R /Last 10 0 R /Count 1 >>\nendobj\n9 0 obj\n<< /FT /Tx /T (Field_R28) /V (OK) >>\nendobj\n10 0 obj\n<< /Title (Bookmark_R28) /Parent 8 0 R /Dest [3 0 R /Fit] >>\nendobj\ntrailer\n<< /Size 11 /Root 1 0 R >>\nstartxref\n0\n%%EOF\n"),{useObjStm:!0}),we=U(Se.bytes,{useObjStm:!0}),Re=T(we.bytes),je=Re.order.map((function(e){return Re.objects[e].dictStr})).join("\n");i("r28-interactive-acroform-annots-outlines-survive",(null===we.skippedReason||"no_size_gain"===we.skippedReason)&&we.bytes.byteLength<=Se.bytes.byteLength&&-1!==je.indexOf("/AcroForm")&&-1!==je.indexOf("Field_R28")&&-1!==je.indexOf("/Annots")&&-1!==je.indexOf("https://example.com")&&-1!==je.indexOf("/Outlines")&&-1!==je.indexOf("Bookmark_R28"));var Pe=h(Y.bytes),_e=U(Y.bytes,{useObjStm:!0});i("r29-no-size-gain-guard","no_size_gain"===_e.skippedReason&&0===_e.stats.savedBytes&&_e.bytes===Y.bytes&&h(_e.bytes)===Pe);var Be=new Uint8Array(0),Oe=U(Be);i("r29-zero-byte-fails-closed","invalid_pdf"===Oe.skippedReason&&0===Oe.stats.savedBytes&&Oe.bytes===Be);var Fe=l("NOT A PDF FILE AT ALL 1234567890!@#$%^&*()"),Ce=U(Fe);return i("r29-garbage-fails-closed","invalid_pdf"===Ce.skippedReason&&0===Ce.stats.savedBytes&&Ce.bytes===Fe),{ok:0===s.length,moduleId:e,version:t,round:29,passed:a,total:a+s.length,failed:s}}})})),function(){if("undefined"==typeof window||"undefined"==typeof document)return;const e=e=>document.getElementById(e),t=(t,r)=>{let n=e("sdsGbModeBadge");if(t<2)n&&(n.style.display="none");else{if(!n){const e=document.querySelector("header > div");if(!e)return;n=document.createElement("span"),n.id="sdsGbModeBadge",n.className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-400 whitespace-nowrap",e.appendChild(n)}n.textContent=r||(t>=3?"GB Mode • Zero-Copy":"Large Stream"),n.style.display="inline-flex";const m=e("ramMeterText"),f=window.__sdsBigPdfFile;if(m&&f){const z=f.size||0;m.textContent=(z>=1073741824?(z/1073741824).toFixed(2)+" GB":(z/1048576).toFixed(1)+" MB")+" • Stream"}}};window.__sdsResetBigPdfMode=function(){setTimeout(function(){window.__sdsSyncStreamNotices&&window.__sdsSyncStreamNotices();},0);
  if(window.__sdsBigPdfObs){try{window.__sdsBigPdfObs.disconnect()}catch(_){}window.__sdsBigPdfObs=null}
  window.__sdsBigPdfCtrl&&window.__sdsBigPdfCtrl.resetToStandard&&window.__sdsBigPdfCtrl.resetToStandard();
  window.__sdsBigPdfVpm&&window.__sdsBigPdfVpm.dispose&&window.__sdsBigPdfVpm.dispose();
  window.__sdsBigPdfFile=null;
  window.__sdsBigPdfActive=!1;
  if(window.__sdsBigPdfTransport&&window.__sdsBigPdfTransport.abort){try{window.__sdsBigPdfTransport.abort()}catch(_){}}
  window.__sdsBigPdfTransport=null;
  t(1);
  const r=e("sdsBloatBanner");r&&(r.style.display="none");
  const m=e("ramMeterText");m&&(m.textContent="0 MB");
  const _oldDoc=window.__sdsBigPdfDoc;
  if(_oldDoc){try{_oldDoc.destroy()}catch(_){}window.__sdsBigPdfDoc=null}
  const st=window.__studioState;
  if(st&&_oldDoc&&st.pdfDoc===_oldDoc)st.pdfDoc=null;
  const hasStd=!!(st&&st.uploadedFiles&&st.uploadedFiles.some(x=>!x.archived));
  if(!hasStd){
    const fc=e("filesCountBadge");fc&&(fc.textContent="0");
    const tc=e("tabFilesCount");tc&&(tc.textContent="0");
    const pcs=e("pageCountSpan");pcs&&(pcs.textContent="0");
    const pji=e("pageJumpInput");if(pji){pji.max="0";pji.value="0"}
    const ds=e("docStatusText");ds&&(ds.textContent="No PDF loaded");
    if(st){st.pdfDoc=null;st.totalPages=0;st.currentPage=0}
    const pc=e("pagesStack")||e("pagesContainer");
    if(pc&&pc.querySelector("[data-bigpdf-page]")){pc.innerHTML=""}
  }
},window.__sdsHandleBigPdfFile=async function(r,n){
  const a=window.SDSBigPdfEngine;if(!a)return null;
  const s=(window.__sdsBigPdfCtrl||(window.__sdsBigPdfCtrl=new a.AdaptiveMemoryModeController({profile:n?"ipad":"desktop"}))).activateForFile(r);
  window.__sdsBigPdfFile=r;
  window.__sdsBigPdfActive=!0;
  try{
    if(window.__studioState){
      window.__studioState.bigPdfFile=r;
      window.__studioState.fileName=r.name||"document.pdf";
      window.__studioState.fileSize=r.size||0;
      if(!Array.isArray(window.__studioState.uploadedFiles))window.__studioState.uploadedFiles=[];
      var _exBp=window.__studioState.uploadedFiles.find(function(x){return x&&x.isBigPdf&&x.name===(r.name||"document.pdf")&&x.size===r.size});
      if(!_exBp){
        _exBp={id:"bigpdf_"+Date.now()+"_"+Math.random().toString(36).slice(2,6),name:r.name||"document.pdf",size:r.size||0,isBigPdf:true,file:r,bytes:null,selected:true,archived:false};
        window.__studioState.uploadedFiles.push(_exBp);
      }
      window.__studioState.activeFileId=_exBp.id;
    }
    var _dlEnable=document.getElementById("downloadPdfTopBtn");
    if(_dlEnable){_dlEnable.disabled=false;_dlEnable.removeAttribute("disabled");}
    ["filesCountBadge","filesActiveCount"].forEach(function(id){
      var el=document.getElementById(id);
      if(el&&(String(el.textContent||"").trim()==="0"||!el.textContent))el.textContent="1";
    });
    if(!window.__sdsBigPdfSaveWired){
      window.__sdsBigPdfSaveWired=true;
      var _dlBtn=document.getElementById("downloadPdfTopBtn");
      if(_dlBtn)_dlBtn.addEventListener("click",function(ev){
        if(!window.__sdsBigPdfActive||!window.__sdsBigPdfFile)return;
        if(window.__studioState&&window.__studioState.pdfBytes&&window.__studioState.pdfBytes.length)return;
        ev.preventDefault();ev.stopImmediatePropagation();
        try{
          var f=window.__sdsBigPdfFile;
          var url=URL.createObjectURL(f);
          var aEl=document.createElement("a");
          aEl.href=url;aEl.download=f.name||"document.pdf";
          document.body.appendChild(aEl);aEl.click();aEl.remove();
          setTimeout(function(){try{URL.revokeObjectURL(url)}catch(_){}},60000);
          var tt=document.getElementById("toast");
          if(tt){tt.textContent="Streaming download started: "+(f.name||"document.pdf");tt.classList.remove("hidden","opacity-0");tt.style.opacity="1";}
        }catch(err){console.warn("BigPDF download",err);}
      },true);
      var _gdBtn=document.getElementById("gdSaveActiveBtn");
      if(_gdBtn)_gdBtn.addEventListener("click",async function(ev){
        if(!window.__sdsBigPdfActive||!window.__sdsBigPdfFile)return;
        if(window.__studioState&&window.__studioState.pdfBytes&&window.__studioState.pdfBytes.length)return;
        ev.preventDefault();ev.stopImmediatePropagation();
        var f=window.__sdsBigPdfFile;
        var tok=(window.__sdsDriveToken||localStorage.getItem("sds_gd_token")||"").trim();
        var tt=document.getElementById("toast");
        if(!tok){
          if(tt){tt.textContent="Sign in to Google Drive first to upload "+(f.name||"BigPDF")+" via resumable stream.";tt.classList.remove("hidden","opacity-0");tt.style.opacity="1";}
          return;
        }
        try{
          var _gs=document.getElementById("gdStatusText");if(_gs)_gs.textContent="Starting resumable Drive upload for "+(f.name||"BigPDF")+"...";if(tt){tt.textContent="Starting resumable Drive upload for "+(f.name||"BigPDF")+"...";tt.classList.remove("hidden","opacity-0");tt.style.opacity="1";}
          var initRes=await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable",{
            method:"POST",
            headers:{"Authorization":"Bearer "+tok,"Content-Type":"application/json; charset=UTF-8","X-Upload-Content-Type":"application/pdf","X-Upload-Content-Length":String(f.size)},
            body:JSON.stringify({name:f.name||"document.pdf",mimeType:"application/pdf"})
          });
          if(!initRes.ok)throw new Error("Drive init HTTP "+initRes.status);
          var loc=initRes.headers.get("Location");
          if(!loc)throw new Error("Missing resumable upload URL");
          var chunk=8*1024*1024,off=0;
          while(off<f.size){
            var end=Math.min(f.size,off+chunk);
            var buf=await f.slice(off,end).arrayBuffer();
            var upRes=await fetch(loc,{method:"PUT",headers:{"Content-Range":"bytes "+off+"-"+(end-1)+"/"+f.size,"Content-Type":"application/pdf"},body:buf});
            if(upRes.status!==308&&!upRes.ok)throw new Error("Chunk HTTP "+upRes.status);
            off=end;
          }
          if(tt){tt.textContent="Uploaded "+(f.name||"BigPDF")+" to Google Drive!";tt.classList.remove("hidden","opacity-0");tt.style.opacity="1";}
        }catch(err){
          if(tt){tt.textContent="BigPDF Drive upload error: "+(err&&err.message||err);tt.classList.remove("hidden","opacity-0");tt.style.opacity="1";}
        }
      },true);
    }
  }catch(_){}
  t(s.tier);
  const i=window.__sdsBigPdfTransport=a.createPdfJsRangeTransport(r,window.pdfjsLib?{PDFDataRangeTransport:window.pdfjsLib.PDFDataRangeTransport}:{});
  let o=window.__sdsBigPdfVpm=new a.VirtualizedPageWindowManager(100);o.setCurrentPage(1);
  try{
    if(!window.__sdsBigPdfVpmScrollWired){
      window.__sdsBigPdfVpmScrollWired=true;
      var _vpmTimer=null;
      var _ws=document.getElementById("pdfMainWorkspace")||document.getElementById("pdfContainer")||window;
      _ws.addEventListener("scroll",function(){
        if(!window.__sdsBigPdfActive||!window.__sdsBigPdfVpm)return;
        clearTimeout(_vpmTimer);
        _vpmTimer=setTimeout(function(){
          try{
            var cur=(window.__studioState&&window.__studioState.currentPage)||1;
            var res=window.__sdsBigPdfVpm.setCurrentPage(cur);
            var _ev=res&&(res.evictedPages||res.evicted);if(Array.isArray(_ev)){
              _ev.forEach(function(pg){
                var cv=document.querySelector('[data-page="'+pg+'"] canvas, #pdfPageCanvas_'+pg);
                if(cv){cv.width=0;cv.height=0;}
              });
            }
          }catch(_){}
        },150);
      },{passive:true});
    }
  }catch(_){}
  if(window.pdfjsLib&&i){
    try{
      const _openOver4Gb=async(file)=>{
  const _unpredPng=(raw,cols,pred)=>{
    if(!pred||pred<10||!cols)return raw;
    const stride=cols+1,rows=Math.floor(raw.length/stride),out=new Uint8Array(rows*cols);
    for(let r=0;r<rows;r++){
      const ft=raw[r*stride],src=r*stride+1,dst=r*cols,prev=dst-cols;
      for(let c=0;c<cols;c++){
        const x=raw[src+c],a=c>0?out[dst+c-1]:0,b=r>0?out[prev+c]:0,d=r>0&&c>0?out[prev+c-1]:0;
        let v=x;
        if(ft===1)v=(x+a)&255;
        else if(ft===2)v=(x+b)&255;
        else if(ft===3)v=(x+((a+b)>>1))&255;
        else if(ft===4){const p=a+b-d,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-d);v=(x+(pa<=pb&&pa<=pc?a:pb<=pc?b:d))&255;}
        out[dst+c]=v;
      }
    }
    return out;
  };
  const _infBytes=async(u8)=>{
    if(typeof DecompressionStream==="function"){
      for(const mode of ["deflate","deflate-raw"]){
        try{
          const ds=new DecompressionStream(mode),w=ds.writable.getWriter();
          w.closed.catch(()=>{});
          const wp=w.write(u8).catch(()=>{}),cp=w.close().catch(()=>{});
          const ab=await new Response(ds.readable).arrayBuffer().catch(()=>null);
          await Promise.allSettled([wp,cp,w.closed]);
          if(ab&&ab.byteLength)return new Uint8Array(ab);
        }catch(_){}
      }
    }
    return null;
  };
  const _readXrefStreamAt=async(fileObj,tailU8,tailBase)=>{
    const td=new TextDecoder("latin1"),tStr=td.decode(tailU8);
    const sxM=tStr.match(/startxref\s+(\d+)\s+%%EOF/);
    const map=new Map();let rootRef=null;
    const parseBuf=async(bufU8)=>{
      const s=td.decode(bufU8),xm=s.match(/<<([^>]*\/Type\s*\/XRef(?![A-Za-z0-9_])[\s\S]*?)>>\s*stream\r?\n/);
      if(!xm)return;
      const hdr=xm[1],rm=hdr.match(/\/Root\s+(\d+\s+\d+\s+R)/);
      if(rm&&!rootRef)rootRef=rm[1];
      const wm=hdr.match(/\/W\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s*\]/);
      if(!wm)return;
      const w0=+wm[1],w1=+wm[2],w2=+wm[3],rowW=w0+w1+w2;
      if(!rowW||rowW>32)return;
      const st=xm.index+xm[0].length,en=s.indexOf("endstream",st);
      if(en<=st)return;
      let endIdx=en;while(endIdx>st&&(bufU8[endIdx-1]===10||bufU8[endIdx-1]===13))endIdx--;
      let data=bufU8.subarray(st,endIdx);
      if(/\/FlateDecode\b/.test(hdr)){const inf=await _infBytes(data);if(!inf)return;data=inf;}
      const pm=hdr.match(/\/Predictor\s+(\d+)/),cm=hdr.match(/\/Columns\s+(\d+)/);
      const pred=pm?+pm[1]:1,cols=cm?+cm[1]:rowW;
      if(pred>=10)data=_unpredPng(data,cols,pred);
      const idxM=hdr.match(/\/Index\s*\[([\d\s]+)\]/),szM=hdr.match(/\/Size\s+(\d+)/);
      const ranges=[];
      if(idxM){const nums=idxM[1].trim().split(/\s+/).map(Number);for(let k=0;k+1<nums.length;k+=2)ranges.push([nums[k],nums[k+1]]);}
      else if(szM){ranges.push([0,+szM[1]]);}
      else ranges.push([0,Math.floor(data.length/rowW)]);
      let pos=0;
      const rdInt=(b,o,l)=>{let v=0;for(let k=0;k<l;k++)v=v*256+b[o+k];return v;};
      for(const [startObj,cnt] of ranges){
        for(let j=0;j<cnt&&pos+rowW<=data.length;j++){
          const typ=w0?rdInt(data,pos,w0):1,f2=w1?rdInt(data,pos+w0,w1):0,f3=w2?rdInt(data,pos+w0+w1,w2):0;
          pos+=rowW;
          if(typ===1&&f2>0&&!map.has(startObj+j))map.set(startObj+j,f2);
        }
      }
      const prevM=hdr.match(/\/Prev\s+(\d+)/);
      if(prevM){
        const po=+prevM[1];
        if(po>0&&po<fileObj.size){
          const pb=new Uint8Array(await fileObj.slice(po,Math.min(fileObj.size,po+131072)).arrayBuffer());
          await parseBuf(pb);
        }
      }
    };
    if(sxM){
      const sxOff=+sxM[1];
      if(sxOff>=tailBase&&sxOff<fileObj.size){await parseBuf(tailU8.subarray(sxOff-tailBase));}
      else if(sxOff>0&&sxOff<fileObj.size){
        const sb=new Uint8Array(await fileObj.slice(sxOff,Math.min(fileObj.size,sxOff+262144)).arrayBuffer());
        await parseBuf(sb);
      }
    }
    return {map,rootRef};
  };
  const hLen=Math.min(file.size,2097152),tLen=Math.min(file.size-hLen,1048576);
  const hb=new Uint8Array(await file.slice(0,hLen).arrayBuffer());
  const tb=tLen>0?new Uint8Array(await file.slice(file.size-tLen,file.size).arrayBuffer()):new Uint8Array(0);
  const dec=new TextDecoder("latin1"),_stS=x=>x.replace(/stream\r?\n([\s\S]*?)endstream/g,(m,b)=>b.replace(/\r?\n$/,"").length>65536?"stream\nendstream":m),ht=_stS(dec.decode(hb)),tt=_stS(dec.decode(tb));
  const allTxt=ht+"\n"+tt;
  const objRe=/(?:^|[\r\n])(\d+)\s+(\d+)\s+obj\b([\s\S]*?)\bendobj\b/g;
  const objs=new Map();let m;
  for(const src of [ht,tt]){objRe.lastIndex=0;while((m=objRe.exec(src))!==null){const n=parseInt(m[1],10);objs.set(n,m[0].trim());}}
  const _sx=tt.lastIndexOf("startxref"),_tail=_sx>0?tt.slice(0,_sx):tt;
  const _trMs=_tail.match(/(?:trailer\s*<<|<<[^>]*\/Type\s*\/XRef(?![A-Za-z0-9_]))[\s\S]*?>>/g);
  const _lastTr=_trMs&&_trMs.length?_trMs[_trMs.length-1]:_tail;
  let _xrInfo={map:new Map(),rootRef:null};
  try{_xrInfo=await _readXrefStreamAt(file,tb,file.size-tLen);}catch(_){}
  const _fetchObjByNum=async(num)=>{
    if(objs.has(num))return objs.get(num);
    const off=_xrInfo.map.get(num);
    if(!off||off>=file.size)return null;
    try{
      const sb=new Uint8Array(await file.slice(off,Math.min(file.size,off+65536)).arrayBuffer());
      const st=_stS(dec.decode(sb));
      const om=st.match(/(?:^|[\r\n])(\d+)\s+(\d+)\s+obj\b([\s\S]*?)\bendobj\b/);
      if(om){objs.set(num,om[0].trim());return objs.get(num);}
    }catch(_){}
    return null;
  };
  let rootM=_xrInfo.rootRef?["/Root "+_xrInfo.rootRef,_xrInfo.rootRef]:(_lastTr.match(/\/Root\s+(\d+\s+\d+\s+R)/)||allTxt.match(/\/Root\s+(\d+\s+\d+\s+R)/));
  if(rootM&&_xrInfo.map.size){
    const rNum=parseInt(rootM[1],10);
    const rBody=await _fetchObjByNum(rNum);
    const pgM=rBody&&rBody.match(/\/Pages\s+(\d+)\s+\d+\s+R/);
    if(pgM){
      const pBody=await _fetchObjByNum(parseInt(pgM[1],10));
      const kidsM=pBody&&pBody.match(/\/Kids\s*\[([\s\S]*?)\]/);
      if(kidsM){
        const kRefs=Array.from(kidsM[1].matchAll(/(\d+)\s+\d+\s+R/g)).slice(0,12);
        for(const kr of kRefs){await _fetchObjByNum(parseInt(kr[1],10));}
      }
    }
  }
  let pgCount=0;
  for(const body of objs.values()){if(/\/Type\s*\/Pages(?![A-Za-z0-9_])/.test(body)&&!/\/Parent\b/.test(body)){const cm=body.match(/\/Count\s+(\d+)/);if(cm)pgCount=Math.max(pgCount,parseInt(cm[1],10));}}
  if(!pgCount){const cntM=allTxt.match(/\/Type\s*\/Pages(?![A-Za-z0-9_])[\s\S]{0,400}?\/Count\s+(\d+)/)||allTxt.match(/\/Count\s+(\d+)/);pgCount=cntM?Math.max(1,parseInt(cntM[1],10)):1;}
  if(objs.size>=3&&rootM){
    let out="%PDF-1.7\n%\xe2\xe3\xcf\xd3\n";const offs={},keys=Array.from(objs.keys()).sort((a,b)=>a-b);
    for(const k of keys){offs[k]=out.length;out+=objs.get(k)+"\n";}
    const xp=out.length,mx=keys[keys.length-1];
    out+="xref\n0 1\n0000000000 65535 f \n";
    for(let _ki=0;_ki<keys.length;){let _st=keys[_ki],_cn=1;while(_ki+_cn<keys.length&&keys[_ki+_cn]===_st+_cn)_cn++;out+=_st+" "+_cn+"\n";for(let _j=0;_j<_cn;_j++)out+=String(offs[keys[_ki+_j]]).padStart(10,"0")+" 00000 n \n";_ki+=_cn;}
    out+="trailer\n<< /Size "+(mx+1)+" /Root "+rootM[1]+" >>\nstartxref\n"+xp+"\n%%EOF\n";
    const u8=new Uint8Array(out.length);for(let q=0;q<out.length;q++)u8[q]=out.charCodeAt(q)&255;
    try{const _d=await window.pdfjsLib.getDocument({data:u8}).promise;if(_d&&_d.numPages>0)return _d;try{_d&&_d.destroy&&_d.destroy();}catch(_){}}catch(_){}
  }
  const ttEl=e("toast");if(ttEl){ttEl.textContent="BigPDF >4 GiB Stream: opened fallback viewer ("+pgCount+" pages).";ttEl.classList.remove("hidden","opacity-0");ttEl.style.opacity="1";}
  const _rotM=allTxt.match(/\/Rotate\s+(-?\d+)/),_defRot=_rotM?(parseInt(_rotM[1],10)%360):0;return {numPages:pgCount,getPage:async(pn)=>({rotate:_defRot,getViewport:({scale,rotation})=>{const _rr=((rotation!=null?rotation:_defRot)%360+360)%360,_sw=(_rr===90||_rr===270);return{width:Math.round((_sw?792:612)*(scale||1.1)),height:Math.round((_sw?612:792)*(scale||1.1))};},render:({canvasContext,viewport})=>{canvasContext.fillStyle="#fff";canvasContext.fillRect(0,0,viewport.width,viewport.height);canvasContext.fillStyle="#0f172a";canvasContext.font="bold 16px sans-serif";canvasContext.fillText((file.name||"Large PDF")+" — Page "+pn+" / "+pgCount+" (>4 GiB Stream Mode)",24,48);return{promise:Promise.resolve()};}}),getJavaScript:async()=>[],destroy:()=>{}};
};
const _o={range:i,length:r.size,disableAutoFetch:!0,disableStream:!0};
let pdf;
if(r.size>4294967295){const _gb=(r.size/1073741824).toFixed(2);const _msg="PDF exceeds 4 GiB browser limit ("+_gb+" GB) — split into <4 GB parts or use streamed head preview.";const _tst=document.getElementById("toast");if(_tst){_tst.textContent=_msg;_tst.classList.add("show");}let _bn=document.getElementById("sdsBigPdfLimitBanner");if(!_bn){_bn=document.createElement("div");_bn.id="sdsBigPdfLimitBanner";_bn.setAttribute("role","alert");_bn.className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-[100400] max-w-lg px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold shadow-lg flex items-center gap-2";document.body.appendChild(_bn);}_bn.innerHTML='<span>⚠️ '+_msg+'</span><button type="button" onclick="this.parentElement.remove()" class="pointer-events-auto ml-2 px-1.5 py-0.5 rounded bg-amber-200 text-amber-950 font-bold">&times;</button>';pdf=await _openOver4Gb(r);}else{try{if(r.size>52428800){let _fRej;const _fP=new Promise((_,rej)=>{_fRej=rej;});i._onSdsFatalErr=(e)=>_fRej(e);const _tId=setTimeout(()=>_fRej(new Error("BigPDF range open timeout")),15000);const _lt=window.__sdsOpenPdfDoc?null:window.pdfjsLib.getDocument(_o);const _dp=_lt?_lt.promise:window.__sdsOpenPdfDoc(_o);try{pdf=await Promise.race([_dp,_fP]);}catch(_e){try{_lt&&_lt.destroy&&_lt.destroy();}catch(_){}throw _e;}finally{clearTimeout(_tId);}}else{pdf=await (window.__sdsOpenPdfDoc?window.__sdsOpenPdfDoc(_o):window.pdfjsLib.getDocument(_o).promise);}}catch(err){if(r.size>2147483647){pdf=await _openOver4Gb(r);}else throw err;}if((!pdf||!pdf.numPages)&&r.size>52428800){pdf=await _openOver4Gb(r);}}
      if(window.__sdsBigPdfFile!==r){try{pdf.destroy()}catch(_){}return null}
      if(window.__sdsBigPdfDoc&&window.__sdsBigPdfDoc!==pdf){try{window.__sdsBigPdfDoc.destroy()}catch(_){}}
      window.__sdsBigPdfDoc=pdf;try{const _ds=e("docStatusText"),_pc=e("pageCountSpan");if(_ds)_ds.textContent=(r.name||"Large PDF")+" • "+pdf.numPages+"p • Stream";if(_pc)_pc.textContent=String(pdf.numPages||0);}catch(_){}
      window.__sdsBigPdfActive=!0;
      o=window.__sdsBigPdfVpm=new a.VirtualizedPageWindowManager(pdf.numPages);o.setCurrentPage(1);
      const fc=e("filesCountBadge");fc&&(fc.textContent="1");
      const tc=e("tabFilesCount");tc&&(tc.textContent="1");
      const pcs=e("pageCountSpan");pcs&&(pcs.textContent=String(pdf.numPages));
      const pji=e("pageJumpInput");if(pji){pji.max=String(pdf.numPages);pji.value="1"}
      const ds=e("docStatusText");ds&&(ds.textContent=(r.name||"Large PDF")+" • "+pdf.numPages+"p • Stream");
      const qs=e("s2EmptyQuickStrip");qs&&qs.classList.add("hidden");
      const st=window.__studioState;
      if(st){st.activeFileId=null;st.pdfBytes=null;st.pdfDoc=pdf;st.totalPages=pdf.numPages;st.currentPage=1;st.fileName=r.name||"Large PDF"}
      const _eb=e("s2EncryptedBanner");_eb&&_eb.classList.add("hidden");
      const _ob=e("sdsScannedOcrBanner");_ob&&_ob.classList.add("hidden");
      const _pb=e("prevPageBtn"),_nb=e("nextPageBtn");if(_pb)_pb.disabled=!0;if(_nb)_nb.disabled=pdf.numPages<=1;
      const _syncBigPdfUi=()=>{
        if(!window.__sdsBigPdfActive||!window.__sdsBigPdfFile)return;
        const st0=window.__studioState||{},pd=window.__sdsBigPdfDoc;
        const total=(pd&&pd.numPages)||st0.totalPages||0;
        const cur=Math.max(1,Math.min(total||1,st0.currentPage||1));
        const rm=e("ramMeterText");
        const sz=window.__sdsBigPdfFile.size||0;
        const szStr=(sz>=1073741824?(sz/1073741824).toFixed(2)+" GB":Math.max(1,Math.round(sz/1048576))+" MB")+" • Stream";
        if(rm){rm.classList.remove("hidden");rm.textContent=szStr+(total?" · "+total+"p":"")}
        const pcs=e("pageCountSpan");if(pcs&&total)pcs.textContent=String(total);
        const pji=e("pageJumpInput");if(pji&&total){pji.max=String(total);if(!pji.value||pji.value==="0")pji.value=String(cur)}
        const pb=e("prevPageBtn"),nb=e("nextPageBtn");
        if(pb)pb.disabled=cur<=1;
        if(nb)nb.disabled=cur>=total;
        const prd=e("psRamDetails");
        if(prd){
          const nm=String((window.__sdsBigPdfFile&&window.__sdsBigPdfFile.name)||st0.fileName||"Large PDF").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
          prd.innerHTML='<div>Active PDF: <strong>'+nm+'</strong> (BigPDF Stream Mode)</div><div>Open files: <strong>1</strong> · Pages: <strong>'+total+'</strong></div><div>Stream size: <strong>'+szStr+'</strong> (zero-copy)</div>';
        }
        const _hc=()=>{const cw=e("compressEmptyUploadWrap");if(cw&&window.__sdsBigPdfActive)cw.classList.add("hidden")};_hc();setTimeout(_hc,0);setTimeout(_hc,50);
      };
      window.__sdsSyncBigPdfUi=_syncBigPdfUi;
      if(!window.__sdsBigPdfHooksInstalled){
        window.__sdsBigPdfHooksInstalled=!0;
        const _origRam=window.__updateRamAndUndoUI;
        window.__updateRamAndUndoUI=function(){if(_origRam)_origRam();_syncBigPdfUi()};
        const _origOcr=window.__sdsCheckScannedPdfBanner;
        window.__sdsCheckScannedPdfBanner=function(n){if(window.__sdsBigPdfActive){const ob=e("sdsScannedOcrBanner");ob&&ob.classList.add("hidden");return!1}return _origOcr?_origOcr(n):!1};
        const _showToast=(msg)=>{const tt=e("toast");if(tt){tt.textContent=msg;tt.classList.remove("hidden","opacity-0");tt.style.opacity="1"}};
        const _tm=e("pdfToolsModal");if(_tm&&!window.__sdsBigPdfToolsGuardWired){window.__sdsBigPdfToolsGuardWired=!0;_tm.addEventListener("click",ev=>{if(!window.__sdsBigPdfActive||(window.__studioState&&window.__studioState.pdfBytes&&window.__studioState.pdfBytes.length))return;const b=ev.target&&ev.target.closest?ev.target.closest("button"):null;if(!b)return;if((/^tkSplit(Chunks|Extract|Run|Download)Btn$/i.test(b.id||""))&&window.__sdsBigPdfDoc&&!(window.__studioState&&window.__studioState.pdfBytes&&window.__studioState.pdfBytes.length)){
        ev.preventDefault();ev.stopImmediatePropagation();
        (async()=>{
          const te=e("toast"),_t=m=>{if(te){te.textContent=m;te.classList.remove("hidden","opacity-0");te.style.opacity="1"}};
          try{
            const doc=window.__sdsBigPdfDoc,PL=window.PDFLib;
            if(!PL||!PL.PDFDocument){_t("PDFLib unavailable for stream page-range export.");return;}
            const total=doc.numPages||1,lim=Math.min(total,5);
            _t("Stream Split: rendering pages 1-"+lim+" of "+total+"...");
            const out=await PL.PDFDocument.create();
            for(let p=1;p<=lim;p++){
              const pg=await doc.getPage(p),_vp0=pg.getViewport({scale:1}),_sc=Math.min(1.2,4096/Math.max(1,_vp0.width,_vp0.height),Math.sqrt(16777216/Math.max(1,_vp0.width*_vp0.height))),vp=pg.getViewport({scale:_sc}),cv=document.createElement("canvas");
              cv.width=Math.max(1,Math.min(4096,Math.floor(vp.width)));cv.height=Math.max(1,Math.min(4096,Math.floor(vp.height)));
              const ctx=cv.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,cv.width,cv.height);
              await pg.render({canvasContext:ctx,viewport:vp}).promise;
              const img=await out.embedPng(cv.toDataURL("image/png"));
              const np=out.addPage([vp.width,vp.height]);np.drawImage(img,{x:0,y:0,width:vp.width,height:vp.height});
            }
            const bytes=await out.save(),u=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"})),a2=document.createElement("a");
            a2.href=u;a2.download=((window.__sdsBigPdfFile&&window.__sdsBigPdfFile.name)||"document").replace(/\.pdf$/i,"")+"_split_p1-"+lim+".pdf";
            document.body.appendChild(a2);a2.click();a2.remove();setTimeout(()=>URL.revokeObjectURL(u),10000);
            _t("Stream Split exported pages 1-"+lim+" ("+(bytes.length/1024).toFixed(1)+" KB)");
          }catch(er){_t("Stream Split failed: "+(er&&er.message||er));}
        })();
        return;
      }
      if(b.id==="pdfToolsClose"||b.classList.contains("tk-tab")||b.hasAttribute("data-tk-tab")||/^tkTab/i.test(b.id||"")||/^tkConv/i.test(b.id||"")||/^tkSplit/i.test(b.id||"")||/^s2Split/i.test(b.id||"")||b.closest("#tkPanelSplit"))return;if(!b.closest(".tk-panel")&&!/^tk[A-Z]/.test(b.id||""))return;ev.preventDefault();ev.stopImmediatePropagation();const msg="BigPDF Stream Mode: in-RAM PDF Tools are disabled for streamed multi-GB files.";try{window.SDSBus&&window.SDSBus.emit&&window.SDSBus.emit("toast",{text:msg})}catch(_){}const te=e("toast");if(te){te.textContent=msg;te.classList.remove("hidden","opacity-0");te.style.opacity="1"}},true);}const _cm=e("compressPdfModal");
        if(_cm&&"undefined"!=typeof MutationObserver){
          new MutationObserver(()=>{
            if(window.__sdsBigPdfActive&&!_cm.classList.contains("hidden")){
              const fm=e("compressFileMeta");
              const st0=window.__studioState||{};
              const tot=(window.__sdsBigPdfDoc&&window.__sdsBigPdfDoc.numPages)||st0.totalPages||0;
              if(fm)fm.textContent=(st0.fileName||"Large PDF")+" • "+tot+" pages • BigPDF Stream Mode (in-RAM compression disabled)";
              const _hc=()=>{const cw=e("compressEmptyUploadWrap");if(cw&&window.__sdsBigPdfActive)cw.classList.add("hidden")};_hc();setTimeout(_hc,0);setTimeout(_hc,50);
            }
          }).observe(_cm,{attributes:!0,attributeFilter:["class"]});
        }
        const _pm=e("powerStudioModal");
        if(_pm&&"undefined"!=typeof MutationObserver){
          new MutationObserver(()=>{if(window.__sdsBigPdfActive&&!_pm.classList.contains("hidden")){_syncBigPdfUi();setTimeout(_syncBigPdfUi,0)}}).observe(_pm,{attributes:!0,attributeFilter:["class"]});
        }
        ["powerStudioTopBtn","ramMeterBtn"].forEach(id=>{
          const el=e(id);
          el&&el.addEventListener("click",()=>{if(window.__sdsBigPdfActive){setTimeout(_syncBigPdfUi,0);setTimeout(_syncBigPdfUi,60)}});
        });
        const _guardPs=(ev,kind)=>{
          if(window.__sdsBigPdfActive&&!(window.__studioState&&window.__studioState.pdfBytes)){
            ev.preventDefault();ev.stopImmediatePropagation();
            const msg="BigPDF Stream Mode: in-RAM "+kind+" disabled for multi-GB files — split a smaller page range first.";
            _showToast(msg);
            if(kind==="Redact"){const rs=e("psRedactStatus");if(rs){rs.classList.remove("hidden");rs.textContent=msg}}
            if(kind==="Forms"){const fl=e("psFormsList");if(fl)fl.innerHTML='<div class="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">'+msg+'</div>'}
            _syncBigPdfUi();
          }
        };
        const _sf=e("psScanFormsBtn");_sf&&_sf.addEventListener("click",ev=>_guardPs(ev,"Forms"),!0);
        const _rr=e("psRunRedactBtn");_rr&&_rr.addEventListener("click",ev=>_guardPs(ev,"Redact"),!0);
        const _te=e("toggleEditModeBtn");_te&&_te.addEventListener("click",ev=>_guardPs(ev,"Direct Edit"),!0);
        const _dlTop=e("downloadPdfTopBtn");if(_dlTop&&window.__sdsBigPdfActive){_dlTop.disabled=false;_dlTop.removeAttribute("disabled");}
        const _nb=e("nextPageBtn");_nb&&_nb.addEventListener("click",ev=>{
          if(window.__sdsBigPdfActive&&"function"==typeof window.__sdsBigPdfJump){
            ev.preventDefault();ev.stopImmediatePropagation();
            window.__sdsBigPdfJump(((window.__studioState&&window.__studioState.currentPage)||1)+1);
          }
        },!0);
        const _pb=e("prevPageBtn");_pb&&_pb.addEventListener("click",ev=>{
          if(window.__sdsBigPdfActive&&"function"==typeof window.__sdsBigPdfJump){
            ev.preventDefault();ev.stopImmediatePropagation();
            window.__sdsBigPdfJump(((window.__studioState&&window.__studioState.currentPage)||1)-1);
          }
        },!0);
        const _pj=e("pageJumpInput");
        if(_pj){
          const _onJump=ev=>{
            if(window.__sdsBigPdfActive&&"function"==typeof window.__sdsBigPdfJump){
              if(ev.type==="keydown"&&ev.key!=="Enter")return;
              ev.preventDefault();ev.stopImmediatePropagation();
              window.__sdsBigPdfJump(parseInt(_pj.value,10)||1);
            }
          };
          _pj.addEventListener("change",_onJump,!0);
          _pj.addEventListener("keydown",_onJump,!0);
        }
        const _zi=e("zoomInBtn");_zi&&_zi.addEventListener("click",ev=>{
          if(window.__sdsBigPdfActive&&"function"==typeof window.__sdsBigPdfZoom){
            ev.preventDefault();ev.stopImmediatePropagation();
            window.__sdsBigPdfZoom(Math.round(((window.__sdsBigPdfScale||1.05)+0.15)*100)/100);
          }
        },!0);
        const _zo=e("zoomOutBtn");_zo&&_zo.addEventListener("click",ev=>{
          if(window.__sdsBigPdfActive&&"function"==typeof window.__sdsBigPdfZoom){
            ev.preventDefault();ev.stopImmediatePropagation();
            window.__sdsBigPdfZoom(Math.round(((window.__sdsBigPdfScale||1.05)-0.15)*100)/100);
          }
        },!0);
      }
      if("function"==typeof window.__updateRamAndUndoUI)try{window.__updateRamAndUndoUI()}catch(_){}
      const pc=e("pagesStack")||e("pagesContainer");
      if(pc){
        pc.innerHTML="";
        window.__sdsBigPdfScale=1.1;
        const renderPage=async(pnum,wrap,force)=>{
          if(window.__sdsBigPdfDoc!==pdf)return;
          if(!force&&wrap.dataset.rendered==="1")return;
          if(!force&&wrap._sdsRenderPromise)return wrap._sdsRenderPromise;
          wrap.dataset.rendered="pending";
          const _run=(async()=>{
            try{
              const sc=window.__sdsBigPdfScale||1.1;
              const pg=await pdf.getPage(pnum),rot=(((pg.rotate||0)%360)+360)%360,_uu=(pg._pageInfo&&Number(pg._pageInfo.userUnit))||1,_vp0=pg.getViewport({scale:sc*_uu,rotation:rot}),_lim=Math.min(1,4096/Math.max(1,_vp0.width,_vp0.height),Math.sqrt(4500000/Math.max(1,_vp0.width*_vp0.height))),vp=pg.getViewport({scale:sc*_uu*_lim,rotation:rot}),cv=document.createElement("canvas");
              cv.width=Math.max(1,Math.min(4096,Math.floor(vp.width)));cv.height=Math.max(1,Math.min(4096,Math.floor(vp.height)));cv.style.width=cv.width+"px";cv.style.height=cv.height+"px";
              cv.className="mx-auto shadow-md bg-white block";
              wrap.innerHTML="";wrap.appendChild(cv);
              const _ctx=cv.getContext("2d");if(_ctx){_ctx.fillStyle="#ffffff";_ctx.fillRect(0,0,cv.width,cv.height);}
              let _done=!1;
              await Promise.race([pg.render({canvasContext:_ctx,viewport:vp}).promise.then(()=>{_done=!0}),new Promise(res=>setTimeout(res,12000))]);
              wrap.dataset.rendered=_done?"1":"0";
            }catch(err){
              wrap.dataset.rendered="0";
              throw err;
            }finally{wrap._sdsRenderPromise=null;}
          })();
          wrap._sdsRenderPromise=_run;
          return _run;
        };
        const firstW=document.createElement("div");
        firstW.className="page-wrapper relative mx-auto my-3";
        firstW.dataset.page="1";firstW.dataset.bigpdfPage="1";
        pc.appendChild(firstW);
        if(pdf.numPages>1){
          if(window.__sdsBigPdfObs){try{window.__sdsBigPdfObs.disconnect()}catch(_){}}
          const obs=("undefined"!=typeof IntersectionObserver)?new IntersectionObserver(entries=>{
            entries.forEach(en=>{if(en.isIntersecting){const w=en.target,pn=Number(w.dataset.page||0);if(pn>1)renderPage(pn,w).catch(()=>{})}})
          },{rootMargin:"300px 0px"}):null;
          window.__sdsBigPdfObs=obs;
          const cap=Math.min(pdf.numPages,200);
          for(let p=2;p<=cap;p++){
            const w=document.createElement("div");
            w.className="page-wrapper relative mx-auto my-3 min-h-[200px] flex items-center justify-center bg-white/80 shadow-sm";
            w.dataset.page=String(p);w.dataset.bigpdfPage=String(p);
            pc.appendChild(w);
            if(obs)obs.observe(w);
          }
        }
        window.__sdsBigPdfJump=async(target)=>{
          if(!window.__sdsBigPdfActive||window.__sdsBigPdfDoc!==pdf)return;
          const p=Math.max(1,Math.min(pdf.numPages,parseInt(target,10)||1));
          const st0=window.__studioState;if(st0)st0.currentPage=p;
          const pji=e("pageJumpInput");if(pji)pji.value=String(p);
          const pb=e("prevPageBtn"),nb=e("nextPageBtn");
          if(pb)pb.disabled=p<=1;
          if(nb)nb.disabled=p>=pdf.numPages;
          let wrap=pc.querySelector('[data-bigpdf-page="'+p+'"]');
          if(!wrap){
            wrap=document.createElement("div");
            wrap.className="page-wrapper relative mx-auto my-3 min-h-[200px] flex items-center justify-center bg-white/80 shadow-sm";
            wrap.dataset.page=String(p);wrap.dataset.bigpdfPage=String(p);
            pc.appendChild(wrap);
          }
          await renderPage(p,wrap,!1);
          try{wrap.scrollIntoView({block:"start",behavior:"instant"})}catch(_){try{wrap.scrollIntoView({block:"start"})}catch(__){}}
          _syncBigPdfUi();
        };
        window.__sdsBigPdfZoom=async(nextScale)=>{
          if(!window.__sdsBigPdfActive||window.__sdsBigPdfDoc!==pdf)return;
          const sc=Math.max(0.55,Math.min(3.0,+(Number(nextScale)||1.1).toFixed(2)));
          window.__sdsBigPdfScale=sc;
          const st0=window.__studioState;if(st0)st0.zoom=sc;
          const zl=e("zoomLabel");if(zl)zl.textContent=Math.round(sc*100)+"%";
          const cur=(st0&&st0.currentPage)||1;
          const wraps=Array.from(pc.querySelectorAll("[data-bigpdf-page]"));
          wraps.forEach(w=>{w.dataset.rendered="0"});
          const targetWrap=pc.querySelector('[data-bigpdf-page="'+cur+'"]')||wraps[0];
          if(targetWrap)await renderPage(Number(targetWrap.dataset.page||cur),targetWrap,!0);
          _syncBigPdfUi();
        };
        await renderPage(1,firstW).catch(()=>{});
        setTimeout(_syncBigPdfUi,250);
      }
    }catch(err){console.warn("[BigPDF]",err)}
  }
  return Promise.resolve().then((async()=>{try{if(r&&"function"==typeof r.slice){const n=await a.probePdfBloat(r);if(n&&n.worthOptimizing||s.tier>=2){let t=e("sdsBloatBanner");t||(t=document.createElement("div"),t.id="sdsBloatBanner",t.className="fixed bottom-28 left-3 z-[99985] bg-slate-900 text-white px-2.5 py-1.5 rounded-lg text-[11px] flex items-center gap-2 shadow-lg",t.innerHTML='<button id="sdsLosslessShrinkBtn" type="button" class="px-2 py-0.5 rounded bg-indigo-600 font-bold">Lossless Shrink in Background</button><label class="inline-flex items-center gap-1"><input id="sdsAutoLosslessToggle" type="checkbox"/>Auto Lossless Optimize</label>',document.body.appendChild(t),(function(bn){
      var sb=bn.querySelector("#sdsLosslessShrinkBtn"),tg=bn.querySelector("#sdsAutoLosslessToggle");
      if(tg){try{tg.checked=localStorage.getItem("sds_auto_lossless")==="1";}catch(_){}tg.addEventListener("change",function(){try{localStorage.setItem("sds_auto_lossless",tg.checked?"1":"0");}catch(_){}var tt=document.getElementById("toast");if(tt){tt.textContent="Auto Lossless Optimize "+(tg.checked?"enabled":"disabled");tt.classList.remove("hidden","opacity-0");tt.style.opacity="1";}});}
      if(sb)sb.addEventListener("click",async function(){
        var f=window.__sdsBigPdfFile,tt=document.getElementById("toast");
        var show=function(m){if(tt){tt.textContent=m;tt.classList.remove("hidden","opacity-0");tt.style.opacity="1";}};
        if(!f){show("No active PDF for lossless optimization.");return;}
        sb.disabled=!0;sb.textContent="Analyzing…";
        try{
          var pr=await a.probePdfBloat(f);
          if(f.size<=268435456&&typeof a.optimizePdfLossless==="function"){
            var buf=new Uint8Array(await f.arrayBuffer()),opt=await a.optimizePdfLossless(buf);
            if(opt&&opt.bytes&&opt.bytes.byteLength<buf.byteLength){
              var saved=((1-opt.bytes.byteLength/buf.byteLength)*100).toFixed(1),u=URL.createObjectURL(new Blob([opt.bytes],{type:"application/pdf"})),lk=document.createElement("a");
              lk.href=u;lk.download=(f.name||"document").replace(/\.pdf$/i,"")+"_lossless.pdf";document.body.appendChild(lk);lk.click();lk.remove();setTimeout(function(){URL.revokeObjectURL(u)},10000);
              sb.textContent="Shrunk -"+saved+"% ✓";show("Lossless optimization saved "+saved+"% ("+(opt.bytes.byteLength/1048576).toFixed(2)+" MB)");
            }else{sb.textContent="Already Optimal";show("Lossless check complete: no additional lossless savings ("+(opt&&opt.skippedReason||"compact")+").");}
          }else{
            var rsn=(pr&&pr.reasons&&pr.reasons.length)?pr.reasons.join(", "):"stream-compact";
            sb.textContent="Stream Audited ✓";show("BigPDF (>256 MB) stream audit: "+rsn+" — use Split for <256 MB lossless re-pack.");
          }
        }catch(er){sb.textContent="Audit Failed";show("Lossless audit error: "+(er&&er.message||er));}finally{sb.disabled=!1;}
      });
    })(t)),t.style.display="flex"}}}catch(e){}})),{state:s,transport:i,vpm:o}}}();
;
/* SDS PDF Studio — Offline ISO 32000-1 RC4-128 PDF Password Locker (v9.76.11)
 * 100% client-side, zero external dependencies, auto-mounts "🔒 Lock PDF" tab in #pdfToolsModal.
 */
(function (root) {
  "use strict";
  if (root.SDSPdfLock && root.SDSPdfLock.__v === "9.76.11") return;

  // --- RFC 1321 MD5 (Uint8Array -> Uint8Array[16]) ---
  var MD5_K = new Uint32Array([
    0xd76aa478,0xe8c7b756,0x242070db,0xc1bdceee,0xf57c0faf,0x4787c62a,0xa8304613,0xfd469501,
    0x698098d8,0x8b44f7af,0xffff5bb1,0x895cd7be,0x6b901122,0xfd987193,0xa679438e,0x49b40821,
    0xf61e2562,0xc040b340,0x265e5a51,0xe9b6c7aa,0xd62f105d,0x02441453,0xd8a1e681,0xe7d3fbc8,
    0x21e1cde6,0xc33707d6,0xf4d50d87,0x455a14ed,0xa9e3e905,0xfcefa3f8,0x676f02d9,0x8d2a4c8a,
    0xfffa3942,0x8771f681,0x6d9d6122,0xfde5380c,0xa4beea44,0x4bdecfa9,0xf6bb4b60,0xbebfbc70,
    0x289b7ec6,0xeaa127fa,0xd4ef3085,0x04881d05,0xd9d4d039,0xe6db99e5,0x1fa27cf8,0xc4ac5665,
    0xf4292244,0x432aff97,0xab9423a7,0xfc93a039,0x655b59c3,0x8f0ccc92,0xffeff47d,0x85845dd1,
    0x6fa87e4f,0xfe2ce6e0,0xa3014314,0x4e0811a1,0xf7537e82,0xbd3af235,0x2ad7d2bb,0xeb86d391
  ]);
  var MD5_S = [
    7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,
    5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
    4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,
    6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21
  ];
  function md5(bytes) {
    var len = bytes.length;
    var bitLen = len * 8;
    var padLen = ((len + 8) >> 6) + 1;
    var buf = new Uint8Array(padLen * 64);
    buf.set(bytes);
    buf[len] = 0x80;
    var dv = new DataView(buf.buffer);
    dv.setUint32(buf.length - 8, bitLen >>> 0, true);
    dv.setUint32(buf.length - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);
    var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (var o = 0; o < buf.length; o += 64) {
      var M = new Uint32Array(16);
      for (var j = 0; j < 16; j++) M[j] = dv.getUint32(o + j * 4, true);
      var A = a0, B = b0, C = c0, D = d0;
      for (var i = 0; i < 64; i++) {
        var F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) & 15; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) & 15; }
        else { F = C ^ (B | ~D); g = (7 * i) & 15; }
        var tmp = (A + F + MD5_K[i] + M[g]) >>> 0;
        var s = MD5_S[i];
        A = D; D = C; C = B;
        B = (B + ((tmp << s) | (tmp >>> (32 - s)))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0;
      c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    var out = new Uint8Array(16);
    var odv = new DataView(out.buffer);
    odv.setUint32(0, a0, true); odv.setUint32(4, b0, true);
    odv.setUint32(8, c0, true); odv.setUint32(12, d0, true);
    return out;
  }

  // --- RC4 ---
  function rc4(key, data) {
    var S = new Uint8Array(256);
    var i, j = 0, tmp, klen = key.length;
    for (i = 0; i < 256; i++) S[i] = i;
    for (i = 0; i < 256; i++) {
      j = (j + S[i] + key[i % klen]) & 255;
      tmp = S[i]; S[i] = S[j]; S[j] = tmp;
    }
    var out = new Uint8Array(data.length);
    i = 0; j = 0;
    for (var k = 0; k < data.length; k++) {
      i = (i + 1) & 255;
      j = (j + S[i]) & 255;
      tmp = S[i]; S[i] = S[j]; S[j] = tmp;
      out[k] = data[k] ^ S[(S[i] + S[j]) & 255];
    }
    return out;
  }

  var PDF_PAD = new Uint8Array([
    0x28,0xBF,0x4E,0x5E,0x4E,0x75,0x8A,0x41,0x64,0x00,0x4E,0x56,0xFF,0xFA,0x01,0x08,
    0x2E,0x2E,0x00,0xB6,0xD0,0x68,0x3E,0x80,0x2F,0x0C,0xA9,0xFE,0x64,0x53,0x69,0x7A
  ]);

  function padPass(str) {
    var out = new Uint8Array(32);
    var s = String(str || "");
    var n = Math.min(s.length, 32);
    for (var i = 0; i < n; i++) out[i] = s.charCodeAt(i) & 0xff;
    for (var j = n; j < 32; j++) out[j] = PDF_PAD[j - n];
    return out;
  }

  function toHex(u8) {
    var h = "";
    for (var i = 0; i < u8.length; i++) h += (u8[i] < 16 ? "0" : "") + u8[i].toString(16).toUpperCase();
    return h;
  }

  function concatU8(arrs) {
    var total = 0, i;
    for (i = 0; i < arrs.length; i++) total += arrs[i].length;
    var out = new Uint8Array(total), off = 0;
    for (i = 0; i < arrs.length; i++) { out.set(arrs[i], off); off += arrs[i].length; }
    return out;
  }

  function strToU8(s) {
    var u = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 0xff;
    return u;
  }

  function u8ToStr(u) {
    var chunks = [], CH = 0x8000;
    for (var i = 0; i < u.length; i += CH) {
      chunks.push(String.fromCharCode.apply(null, u.subarray(i, Math.min(i + CH, u.length))));
    }
    return chunks.join("");
  }

  function computePerms(opts) {
    // ISO 32000-1 Table 22: base -3904 (0xFFFFF0C0)
    var p = -3904;
    if (!opts || opts.allowPrint !== false) p |= (4 | 2048);
    if (opts && opts.allowModify) p |= (8 | 32 | 256 | 1024);
    if (!opts || opts.allowCopy !== false) p |= (16 | 512);
    return p | 0;
  }

  function deriveKeys(userPass, ownerPass, permInt, fileId) {
    var uPad = padPass(userPass);
    var oPad = padPass(ownerPass || userPass);
    // Algorithm 3: Owner /O
    var oh = md5(oPad);
    for (var i = 0; i < 50; i++) oh = md5(oh);
    var oKey = oh.subarray(0, 16);
    var O = rc4(oKey, uPad);
    var kTmp = new Uint8Array(16);
    for (var r = 1; r <= 19; r++) {
      for (var b = 0; b < 16; b++) kTmp[b] = oKey[b] ^ r;
      O = rc4(kTmp, O);
    }
    // Algorithm 2: File Encryption Key (16 bytes, R=3)
    var pBytes = new Uint8Array(4);
    new DataView(pBytes.buffer).setInt32(0, permInt, true);
    var fk = md5(concatU8([uPad, O, pBytes, fileId]));
    for (var j = 0; j < 50; j++) fk = md5(fk.subarray(0, 16));
    var fileKey = fk.subarray(0, 16);
    // Algorithm 5: User /U
    var uh = md5(concatU8([PDF_PAD, fileId]));
    var U16 = rc4(fileKey, uh);
    for (var r2 = 1; r2 <= 19; r2++) {
      for (var b2 = 0; b2 < 16; b2++) kTmp[b2] = fileKey[b2] ^ r2;
      U16 = rc4(kTmp, U16);
    }
    var U = new Uint8Array(32);
    U.set(U16, 0);
    return { O: O, U: U, fileKey: fileKey };
  }

  function objectKey(fileKey, objNum, genNum) {
    var buf = new Uint8Array(fileKey.length + 5);
    buf.set(fileKey, 0);
    var o = fileKey.length;
    buf[o] = objNum & 0xff;
    buf[o + 1] = (objNum >> 8) & 0xff;
    buf[o + 2] = (objNum >> 16) & 0xff;
    buf[o + 3] = genNum & 0xff;
    buf[o + 4] = (genNum >> 8) & 0xff;
    return md5(buf).subarray(0, Math.min(fileKey.length + 5, 16));
  }

  // Decode PDF literal string body (between '(' and ')') into raw bytes
  function decodePdfLiteral(str, startIdx) {
    var out = [], i = startIdx, depth = 1, len = str.length;
    while (i < len && depth > 0) {
      var ch = str.charCodeAt(i);
      if (ch === 92) { // '\'
        i++;
        if (i >= len) break;
        var nx = str.charCodeAt(i);
        if (nx === 110) out.push(10);      // \n
        else if (nx === 114) out.push(13); // \r
        else if (nx === 116) out.push(9);  // \t
        else if (nx === 98) out.push(8);   // \b
        else if (nx === 102) out.push(12); // \f
        else if (nx === 13) { if (str.charCodeAt(i + 1) === 10) i++; } // line continuation
        else if (nx === 10) { /* line continuation */ }
        else if (nx >= 48 && nx <= 55) { // octal \ddd
          var oct = String.fromCharCode(nx);
          if (i + 1 < len && str.charCodeAt(i + 1) >= 48 && str.charCodeAt(i + 1) <= 55) {
            oct += str.charAt(++i);
            if (i + 1 < len && str.charCodeAt(i + 1) >= 48 && str.charCodeAt(i + 1) <= 55) {
              oct += str.charAt(++i);
            }
          }
          out.push(parseInt(oct, 8) & 0xff);
        } else {
          out.push(nx & 0xff);
        }
        i++;
      } else if (ch === 40) { // '('
        depth++; out.push(40); i++;
      } else if (ch === 41) { // ')'
        depth--;
        if (depth > 0) out.push(41);
        i++;
      } else {
        out.push(ch & 0xff); i++;
      }
    }
    return { bytes: new Uint8Array(out), nextIdx: i };
  }

  function decodePdfHex(str, startIdx) {
    var hex = "", i = startIdx, len = str.length;
    while (i < len && str.charCodeAt(i) !== 62) { // '>'
      var c = str.charAt(i);
      if (/[0-9a-fA-F]/.test(c)) hex += c;
      i++;
    }
    if (hex.length % 2 === 1) hex += "0";
    var bytes = new Uint8Array(hex.length / 2);
    for (var k = 0; k < bytes.length; k++) bytes[k] = parseInt(hex.substr(k * 2, 2), 16);
    return { bytes: bytes, nextIdx: i + 1 };
  }

  // Encrypt all strings inside a PDF object body (before stream)
  function encryptStringsInText(text, key) {
    var out = "", i = 0, len = text.length;
    while (i < len) {
      var ch = text.charCodeAt(i);
      if (ch === 37) { // '%' comment
        var nl = text.indexOf("\n", i);
        if (nl === -1) { out += text.slice(i); break; }
        out += text.slice(i, nl + 1); i = nl + 1;
      } else if (ch === 40) { // '(' literal string
        var lit = decodePdfLiteral(text, i + 1);
        out += "<" + toHex(rc4(key, lit.bytes)) + ">";
        i = lit.nextIdx;
      } else if (ch === 60 && text.charCodeAt(i + 1) === 60) { // '<<'
        out += "<<"; i += 2;
      } else if (ch === 62 && text.charCodeAt(i + 1) === 62) { // '>>'
        out += ">>"; i += 2;
      } else if (ch === 60) { // '<' hex string
        var hx = decodePdfHex(text, i + 1);
        out += "<" + toHex(rc4(key, hx.bytes)) + ">";
        i = hx.nextIdx;
      } else {
        out += text.charAt(i); i++;
      }
    }
    return out;
  }

  // Parse classic indirect objects & encrypt every object + rebuild xref/trailer
  function encryptClassicPdfBytes(rawBytes, userPass, ownerPass, perms) {
    var src = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
    if (src.byteLength > 134217728) throw new Error("PDF exceeds 128 MB in-RAM encryption limit.");
    var txt = u8ToStr(src);
    if (!txt.startsWith("%PDF-")) throw new Error("Not a valid PDF file.");
    if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(txt) || /\/Filter\s*\/Standard/.test(txt)) {
      throw new Error("This PDF is already encrypted.");
    }
    // Extract Root & Info refs from last trailer
    var trailerMatches = txt.match(/trailer\s*<<[\s\S]*?>>/g);
    if (!trailerMatches || !trailerMatches.length) {
      trailerMatches = txt.match(/<<[^>]*\/Type\s*\/XRef[\s\S]*?>>/g);
    }
    if (!trailerMatches || !trailerMatches.length) {
      throw new Error("Could not locate PDF trailer or XRef dictionary.");
    }
    var lastTrailer = trailerMatches[trailerMatches.length - 1];
    var rootM = lastTrailer.match(/\/Root\s+(\d+\s+\d+\s+R)/);
    if (!rootM) throw new Error("Could not locate PDF /Root catalog.");
    var infoM = lastTrailer.match(/\/Info\s+(\d+\s+\d+\s+R)/);

    // Parse all indirect objects (N G obj ... endobj) cleanly, respecting stream lengths
    var objs = new Map(); // objNum -> { num, gen, bodyU8 }
    var objRe = /(?:^|[\r\n])(\d+)\s+(\d+)\s+obj(?:\s|(?=[<\[\/(]))/g;
    var m;
    while ((m = objRe.exec(txt)) !== null) {
      var objNum = parseInt(m[1], 10);
      var genNum = parseInt(m[2], 10);
      var bodyStart = m.index + m[0].length;
      // Check if this object contains a stream before endobj
      var endObjIdx = txt.indexOf("endobj", bodyStart);
      if (endObjIdx === -1) break;
      var seg = txt.slice(bodyStart, endObjIdx);
      var stMatch = seg.match(/\bstream(\r\n|\n|\r)/);
      var actualEndObj = endObjIdx;
      var headerPart, streamPart = null, streamEol = "\n";
      if (stMatch) {
        var stPos = bodyStart + stMatch.index;
        streamEol = stMatch[1];
        var stDataStart = stPos + stMatch[0].length;
        headerPart = txt.slice(bodyStart, stPos);
        // Check numeric /Length in headerPart
        var lenM = headerPart.match(/\/Length\s+(\d+)(?!\s+\d+\s+R)/);
        var stDataEnd;
        if (lenM) {
          var declaredLen = parseInt(lenM[1], 10);
          stDataEnd = stDataStart + declaredLen;
          var afterEndStream = txt.indexOf("endstream", stDataEnd);
          actualEndObj = txt.indexOf("endobj", afterEndStream !== -1 ? afterEndStream + 9 : stDataEnd);
        } else {
          var esIdx = txt.indexOf("endstream", stDataStart);
          if (esIdx === -1) break;
          stDataEnd = esIdx;
          if (stDataEnd > stDataStart && txt.charCodeAt(stDataEnd - 1) === 10) stDataEnd--;
          if (stDataEnd > stDataStart && txt.charCodeAt(stDataEnd - 1) === 13) stDataEnd--;
          actualEndObj = txt.indexOf("endobj", esIdx + 9);
        }
        streamPart = src.subarray(stDataStart, stDataEnd);
      } else {
        headerPart = seg;
      }
      if (actualEndObj === -1) break;
      objs.set(objNum, { num: objNum, gen: genNum, headerPart: headerPart, streamPart: streamPart, streamEol: streamEol });
      objRe.lastIndex = actualEndObj + 6;
    }

    if (objs.size === 0) throw new Error("No PDF objects found to encrypt.");

    // Generate deterministic-safe random 16-byte File ID
    var fileId = new Uint8Array(16);
    if (root.crypto && root.crypto.getRandomValues) {
      root.crypto.getRandomValues(fileId);
    } else {
      var seed = md5(strToU8(String(Date.now()) + ":" + src.length + ":" + userPass));
      fileId.set(seed);
    }
    var permInt = computePerms(perms);
    var keys = deriveKeys(userPass, ownerPass, permInt, fileId);

    // Build encrypted PDF output
    var parts = [strToU8("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n")];
    var offset = parts[0].length;
    var maxObj = 0;
    objs.forEach(function (_, k) { if (k > maxObj) maxObj = k; });
    var encObjNum = maxObj + 1;
    var offsets = new Array(encObjNum + 1).fill(-1);

    var sortedNums = Array.from(objs.keys()).sort(function (a, b) { return a - b; });
    for (var idx = 0; idx < sortedNums.length; idx++) {
      var num = sortedNums[idx];
      var obj = objs.get(num);
      var oKey = objectKey(keys.fileKey, obj.num, obj.gen);
      offsets[num] = offset;
      var encHeader = encryptStringsInText(obj.headerPart, oKey);
      var openTag = strToU8(obj.num + " " + obj.gen + " obj\n");
      parts.push(openTag); offset += openTag.length;
      var hdrU8 = strToU8(encHeader);
      parts.push(hdrU8); offset += hdrU8.length;
      if (obj.streamPart !== null) {
        var encStream = rc4(oKey, obj.streamPart);
        var stOpen = strToU8("stream\n");
        var stClose = strToU8("\nendstream\nendobj\n");
        parts.push(stOpen, encStream, stClose);
        offset += stOpen.length + encStream.length + stClose.length;
      } else {
        var endTag = strToU8("\nendobj\n");
        parts.push(endTag); offset += endTag.length;
      }
    }

    // Write /Encrypt object (MUST NOT be encrypted!)
    offsets[encObjNum] = offset;
    var encDict =
      encObjNum + " 0 obj\n" +
      "<< /Filter /Standard /V 2 /R 3 /Length 128 /P " + permInt +
      " /O <" + toHex(keys.O) + "> /U <" + toHex(keys.U) + "> >>\nendobj\n";
    var encDictU8 = strToU8(encDict);
    parts.push(encDictU8); offset += encDictU8.length;

    // Write exact xref table
    var xrefOffset = offset;
    var xrefLines = ["xref\n0 " + (encObjNum + 1) + "\n0000000000 65535 f \n"];
    for (var n = 1; n <= encObjNum; n++) {
      if (offsets[n] >= 0) {
        var padOff = String(offsets[n]).padStart(10, "0");
        xrefLines.push(padOff + " 00000 n \n");
      } else {
        xrefLines.push("0000000000 65535 f \n");
      }
    }
    var idHex = toHex(fileId);
    var trStr =
      "trailer\n<< /Size " + (encObjNum + 1) +
      " /Root " + rootM[1] +
      (infoM ? " /Info " + infoM[1] : "") +
      " /Encrypt " + encObjNum + " 0 R" +
      " /ID [<" + idHex + "> <" + idHex + ">] >>\n" +
      "startxref\n" + xrefOffset + "\n%%EOF\n";
    parts.push(strToU8(xrefLines.join("") + trStr));
    return concatU8(parts);
  }

  async function encryptPdfBytes(rawBytes, options) {
    var opts = options || {};
    var userPass = String(opts.userPassword || "");
    var ownerPass = String(opts.ownerPassword || "");
    if (!userPass && !ownerPass) throw new Error("Enter at least a User Password or Owner Password.");
    var bytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes);
    if (bytes.byteLength > 134217728) throw new Error("PDF exceeds 128 MB in-RAM encryption limit.");
    // Normalize modern XRef-stream PDFs via PDFLib when available so all objects are classic N G obj
    var headStr = u8ToStr(bytes.subarray(0, Math.min(bytes.length, 65536)));
    var tailStr = u8ToStr(bytes.subarray(Math.max(0, bytes.length - 262144)));
    var needsNorm = !/trailer\s*<</.test(tailStr) || /\/ObjStm\b/.test(headStr) || /\/Type\s*\/XRef\b/.test(tailStr);
    if (needsNorm && root.PDFLib && root.PDFLib.PDFDocument) {
      var doc = await root.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: false });
      bytes = await doc.save({ useObjectStreams: false });
    }
    return encryptClassicPdfBytes(bytes, userPass, ownerPass, {
      allowPrint: opts.allowPrint !== false,
      allowCopy: opts.allowCopy !== false,
      allowModify: Boolean(opts.allowModify)
    });
  }

  function runSelfTest() {
    var checks = [];
    // 1. RFC 1321 MD5("") == d41d8cd98f00b204e9800998ecf8427e
    var m1 = toHex(md5(new Uint8Array(0))).toLowerCase();
    checks.push({ id: "md5_empty", ok: m1 === "d41d8cd98f00b204e9800998ecf8427e" });
    var m2 = toHex(md5(strToU8("abc"))).toLowerCase();
    checks.push({ id: "md5_abc", ok: m2 === "900150983cd24fb0d6963f7d28e17f72" });
    // 2. RC4 roundtrip
    var rk = strToU8("Key"), rp = strToU8("Plaintext");
    var rc = rc4(rk, rp);
    var rd = u8ToStr(rc4(rk, rc));
    checks.push({ id: "rc4_roundtrip", ok: rd === "Plaintext" && toHex(rc) === "BBF316E8D940AF0AD3" });
    // 3. Minimal PDF encrypt check
    var minPdf = strToU8(
      "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n" +
      "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n" +
      "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>\nendobj\n" +
      "xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n" +
      "trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n190\n%%EOF\n"
    );
    var enc = encryptClassicPdfBytes(minPdf, "test123", "owner456", { allowPrint: true, allowCopy: false, allowModify: false });
    var encTxt = u8ToStr(enc);
    checks.push({ id: "pdf_encrypt_dict", ok: /\/Filter \/Standard \/V 2 \/R 3 \/Length 128/.test(encTxt) && /\/Encrypt 4 0 R/.test(encTxt) && /\/ID \[/.test(encTxt) && encTxt.trim().endsWith("%%EOF") });
    var passed = checks.filter(function (c) { return c.ok; }).length;
    return { ok: passed === checks.length, moduleId: "sds-pdf-lock", version: "v9.76.11", passed: passed, total: checks.length, failed: checks.filter(function (c) { return !c.ok; }).map(function (c) { return c.id; }) };
  }

  // --- Mount "🔒 Lock PDF" tab directly inside #pdfToolsModal ---
  function mountToolkitTab() {
    if (typeof document === "undefined") return false;
    var modal = document.getElementById("pdfToolsModal");
    if (!modal || document.getElementById("tkPanelLock")) return !!document.getElementById("tkPanelLock");
    var tabBar = modal.querySelector(".tk-tab") && modal.querySelector(".tk-tab").parentElement;
    var existingPanel = document.getElementById("tkPanelConvert") || document.getElementById("tkPanelOrganize");
    var panelHost = existingPanel && existingPanel.parentElement;
    if (!tabBar || !panelHost) return false;

    // 1. Create Tab Button
    var btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("data-tk-tab", "lock");
    btn.id = "tkTabLockBtn";
    btn.className = "tk-tab px-2.5 py-1.5 rounded-t-lg border-b-2 border-transparent text-rose-700 hover:text-rose-900 font-bold";
    btn.textContent = "🔒 Lock PDF";
    tabBar.appendChild(btn);

    // 2. Create Panel
    var panel = document.createElement("div");
    panel.id = "tkPanelLock";
    panel.className = "tk-panel hidden space-y-3 p-1";
    panel.innerHTML =
      '<div class="rounded-lg border border-rose-200 bg-rose-50/70 p-3 flex items-start gap-2.5">' +
        '<div class="text-lg leading-none">🔒</div>' +
        '<div class="text-xs text-slate-700">' +
          '<div class="font-bold text-slate-900">Lock PDF with Password (100% Offline • RC4-128)</div>' +
          '<p class="mt-0.5 text-[11px] text-slate-600">Encrypts your PDF locally in-browser using the ISO 32000-1 Standard Security Handler. Passwords never leave your device.</p>' +
        '</div>' +
      '</div>' +
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">' +
        '<div>' +
          '<label class="block text-[11px] font-semibold text-slate-700 mb-1">Open Password (User Password) *</label>' +
          '<input id="tkLockUserPass" type="password" autocomplete="new-password" placeholder="Required to open PDF" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-rose-400" />' +
        '</div>' +
        '<div>' +
          '<label class="block text-[11px] font-semibold text-slate-700 mb-1">Confirm Open Password *</label>' +
          '<input id="tkLockUserPassConfirm" type="password" autocomplete="new-password" placeholder="Re-enter open password" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-rose-400" />' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<label class="block text-[11px] font-semibold text-slate-700 mb-1">Owner Password (Optional — controls editing/printing permissions)</label>' +
        '<input id="tkLockOwnerPass" type="password" autocomplete="new-password" placeholder="Leave blank to derive from open password" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-rose-400" />' +
      '</div>' +
      '<div class="flex flex-wrap items-center gap-4 text-xs text-slate-700 pt-1">' +
        '<label class="inline-flex items-center gap-1.5 cursor-pointer"><input id="tkLockAllowPrint" type="checkbox" checked class="rounded border-slate-300 text-rose-600" /> Allow Printing</label>' +
        '<label class="inline-flex items-center gap-1.5 cursor-pointer"><input id="tkLockAllowCopy" type="checkbox" class="rounded border-slate-300 text-rose-600" /> Allow Copying Text</label>' +
        '<label class="inline-flex items-center gap-1.5 cursor-pointer"><input id="tkLockAllowModify" type="checkbox" class="rounded border-slate-300 text-rose-600" /> Allow Editing</label>' +
        '<label class="inline-flex items-center gap-1.5 cursor-pointer ml-auto text-[11px] text-slate-500"><input id="tkLockShowPass" type="checkbox" class="rounded border-slate-300" /> Show passwords</label>' +
      '</div>' +
      '<div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">' +
        '<div id="tkLockStatus" class="text-[11px] text-slate-600">Ready — uses your currently loaded PDF.</div>' +
        '<button id="tkLockDownloadBtn" type="button" class="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition">🔒 Lock &amp; Download PDF</button>' +
      '</div>';
    panelHost.appendChild(panel);

    // 3. Wire tab switching cleanly with existing tabs
    function activateLockTab() {
      var allTabs = modal.querySelectorAll(".tk-tab");
      for (var i = 0; i < allTabs.length; i++) {
        allTabs[i].classList.remove("border-sky-600", "text-sky-700", "bg-white", "border-rose-600");
        allTabs[i].classList.add("border-transparent");
      }
      btn.classList.remove("border-transparent");
      btn.classList.add("border-rose-600", "bg-white");
      var allPanels = panelHost.children;
      for (var j = 0; j < allPanels.length; j++) {
        if (allPanels[j].id && allPanels[j].id.indexOf("tkPanel") === 0) {
          allPanels[j].classList.add("hidden");
        }
      }
      panel.classList.remove("hidden");
      var st = document.getElementById("tkLockStatus");
      var act = root.__sdsGetActivePdfState && root.__sdsGetActivePdfState();
      if (st) st.textContent = act ? ("Loaded: " + act.name + " (" + (act.bytes.length / 1024).toFixed(1) + " KB)") : "Upload or open a PDF first, then set a password.";
    }
    btn.addEventListener("click", activateLockTab);
    tabBar.addEventListener("click", function (ev) {
      var t = ev.target && ev.target.closest && ev.target.closest(".tk-tab");
      if (t && t !== btn) {
        btn.classList.remove("border-rose-600", "bg-white");
        btn.classList.add("border-transparent");
        panel.classList.add("hidden");
      }
    });

    // 4. Show/hide passwords toggle
    var showCb = document.getElementById("tkLockShowPass");
    if (showCb) {
      showCb.addEventListener("change", function () {
        var tp = showCb.checked ? "text" : "password";
        ["tkLockUserPass", "tkLockUserPassConfirm", "tkLockOwnerPass"].forEach(function (id) {
          var el = document.getElementById(id);
          if (el) el.type = tp;
        });
      });
    }

    // 5. Lock & Download button handler
    var dlBtn = document.getElementById("tkLockDownloadBtn");
    if (dlBtn) {
      dlBtn.addEventListener("click", async function () {
        var st = document.getElementById("tkLockStatus");
        try {
          var act = root.__sdsGetActivePdfState && root.__sdsGetActivePdfState();
          if (!act || !act.bytes || !act.bytes.length) {
            if (st) st.textContent = "No PDF loaded. Upload a PDF first.";
            return;
          }
          var u1 = (document.getElementById("tkLockUserPass") || {}).value || "";
          var u2 = (document.getElementById("tkLockUserPassConfirm") || {}).value || "";
          var own = (document.getElementById("tkLockOwnerPass") || {}).value || "";
          if (!u1) { if (st) st.textContent = "Please enter an Open Password."; return; }
          if (u1 !== u2) { if (st) st.textContent = "Passwords do not match."; return; }
          if (st) st.textContent = "Encrypting PDF locally (RC4-128)...";
          dlBtn.disabled = true;
          var lockedBytes = await encryptPdfBytes(act.bytes, {
            userPassword: u1,
            ownerPassword: own || (u1 + "_owner"),
            allowPrint: !!(document.getElementById("tkLockAllowPrint") || {}).checked,
            allowCopy: !!(document.getElementById("tkLockAllowCopy") || {}).checked,
            allowModify: !!(document.getElementById("tkLockAllowModify") || {}).checked
          });
          var baseName = String(act.name || "document.pdf").replace(/\.pdf$/i, "");
          var outName = baseName + "_locked.pdf";
          var blob = new Blob([lockedBytes], { type: "application/pdf" });
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url; a.download = outName;
          if (typeof root.__sdsClickAnchor === "function") root.__sdsClickAnchor(a);
          else { document.body.appendChild(a); a.click(); document.body.removeChild(a); }
          setTimeout(function () { try { URL.revokeObjectURL(url); } catch (_) {} }, 45000);
          if (st) st.textContent = "Locked & downloaded " + outName + " (" + (lockedBytes.length / 1024).toFixed(1) + " KB • RC4-128).";
        } catch (err) {
          if (st) st.textContent = "Lock failed: " + (err && err.message ? err.message : String(err));
        } finally {
          dlBtn.disabled = false;
        }
      });
    }

    // 6. Register Command Palette shortcut if SDSCmd exists
    if (root.SDSCmd && typeof root.SDSCmd.register === "function") {
      try {
        root.SDSCmd.register("sds-lock-pdf", function () {
          var topBtn = document.getElementById("pdfToolsTopBtn");
          if (topBtn) topBtn.click();
          setTimeout(activateLockTab, 40);
        });
      } catch (_) {}
    }
    return true;
  }

  root.SDSPdfLock = {
    __v: "9.76.11",
    encryptPdfBytes: encryptPdfBytes,
    mountToolkitTab: mountToolkitTab,
    open: function () {
      mountToolkitTab();
      var topBtn = document.getElementById("pdfToolsTopBtn");
      if (topBtn) topBtn.click();
      setTimeout(function () {
        var b = document.getElementById("tkTabLockBtn");
        if (b) b.click();
      }, 40);
    },
    runSelfTest: runSelfTest
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () { setTimeout(mountToolkitTab, 120); });
    } else {
      setTimeout(mountToolkitTab, 120);
    }
  }
})(typeof window !== "undefined" ? window : globalThis);


;if(typeof window!=="undefined"){window.__sdsRedMatch=async function(a,o,N,fid,t){const terms=String(a||"").split(/[\n,]+/).map(x=>x.trim()).filter(Boolean),s=new RegExp(terms.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|"),"i"),c=window.__sdsRedCache||(window.__sdsRedCache={}),k=fid||"_";c[k]=c[k]||{};for(const e of o){let r=await N(e);if(r&&r.length)c[k][e]=r;else if(c[k][e])r=c[k][e];(r||[]).forEach(n=>{s.test(n.origText)&&t.push({page:e,xPct:n.xPct,yPct:n.yPct,wPct:n.wPct,hPct:n.hPct})})}};window.__sdsSplitZip=async function(tot,sz,Et,gt){const ps=[];let t=1;for(let a=1;a<=tot;a+=sz){const o=Math.min(tot,a+sz-1),q=[];for(let j=a;j<=o;j++)q.push({srcPage:j,rotation:0});ps.push({b:await Et(q),n:"part"+t+"_p"+a+"-"+o+".pdf"});t++}if(ps.length>1&&window.JSZip){const z=new window.JSZip;ps.forEach(p=>z.file(p.n,p.b));const zb=await z.generateAsync({type:"blob"}),u=URL.createObjectURL(zb),el=document.createElement("a");el.href=u,el.download="split_parts.zip",window.__sdsClickAnchor?window.__sdsClickAnchor(el):el.click(),setTimeout(()=>URL.revokeObjectURL(u),45e3)}else ps.forEach(p=>gt(p.b,"_"+p.n.replace(".pdf","")));return ps.length};}
;(function(root){
"use strict";
if(root.SDSHeaderFooter&&root.SDSHeaderFooter.__v==="9.76.15")return;
function mountHfTab(){
  if(typeof document==="undefined")return false;
  var modal=document.getElementById("pdfToolsModal");
  if(!modal||document.getElementById("tkPanelHeaderFooter"))return !!document.getElementById("tkPanelHeaderFooter");
  var tabBar=modal.querySelector(".tk-tab")&&modal.querySelector(".tk-tab").parentElement;
  var existingPanel=document.getElementById("tkPanelConvert")||document.getElementById("tkPanelOrganize");
  var panelHost=existingPanel&&existingPanel.parentElement;
  if(!tabBar||!panelHost)return false;
  var btn=document.createElement("button");
  btn.type="button";btn.setAttribute("data-tk-tab","headerfooter");btn.id="tkTabHeaderFooterBtn";
  btn.className="tk-tab px-2.5 py-1.5 rounded-t-lg border-b-2 border-transparent text-indigo-700 hover:text-indigo-900 font-bold";
  btn.textContent="📝 Header / Footer";
  tabBar.appendChild(btn);
  var panel=document.createElement("div");
  panel.id="tkPanelHeaderFooter";panel.className="tk-panel hidden space-y-3 p-1";
  panel.innerHTML=
    '<div class="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-slate-700">' +
      '<div class="font-bold text-slate-900">📝 Header, Footer &amp; Page Numbers (100% Offline)</div>' +
      '<p class="mt-0.5 text-[11px] text-slate-600">Supports <code>{page}</code> and <code>{total}</code> tokens across all pages.</p>' +
    '</div>' +
    '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">' +
      '<div><label class="block font-semibold text-slate-700 mb-1">Header Text</label><input id="tkHfHeader" type="text" placeholder="e.g. Confidential Draft" class="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg" /></div>' +
      '<div><label class="block font-semibold text-slate-700 mb-1">Footer Text</label><input id="tkHfFooter" type="text" value="Page {page} of {total}" class="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg" /></div>' +
      '<div><label class="block font-semibold text-slate-700 mb-1">Font Size (pt)</label><input id="tkHfSize" type="number" value="10" min="6" max="36" class="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg" /></div>' +
      '<div><label class="block font-semibold text-slate-700 mb-1">Margin (pt)</label><input id="tkHfMargin" type="number" value="24" min="8" max="72" class="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg" /></div>' +
    '</div>' +
    '<div class="flex items-center gap-2">' +
      '<button type="button" id="tkHfApplyBtn" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow">Apply Header / Footer</button>' +
      '<span id="tkHfStatus" class="text-xs text-slate-600"></span>' +
    '</div>';
  panelHost.appendChild(panel);
  function activateHf(){
    modal.querySelectorAll(".tk-tab").forEach(function(t){
      var on=t===btn;
      t.classList.toggle("border-indigo-600",on);t.classList.toggle("border-transparent",!on);
    });
    panelHost.querySelectorAll(".tk-panel").forEach(function(p){p.classList.toggle("hidden",p!==panel)});
  }
  btn.addEventListener("click",activateHf);
  modal.querySelectorAll(".tk-tab").forEach(function(t){
    if(t!==btn)t.addEventListener("click",function(){panel.classList.add("hidden");btn.classList.remove("border-indigo-600");btn.classList.add("border-transparent")});
  });
  panel.querySelector("#tkHfApplyBtn").addEventListener("click",async function(){
    var st=root.__studioState||{};
    var stat=panel.querySelector("#tkHfStatus");
    if(!st.pdfBytes||!st.pdfBytes.length){stat.textContent="Load a PDF first.";return}
    var PL=root.PDFLib;
    if(!PL||!PL.PDFDocument){stat.textContent="PDFLib not loaded.";return}
    var hTxt=(panel.querySelector("#tkHfHeader").value||"").trim();
    var fTxt=(panel.querySelector("#tkHfFooter").value||"").trim();
    var sz=Math.max(6,Math.min(36,Number(panel.querySelector("#tkHfSize").value)||10));
    var mg=Math.max(8,Math.min(72,Number(panel.querySelector("#tkHfMargin").value)||24));
    if(!hTxt&&!fTxt){stat.textContent="Enter header or footer text.";return}
    stat.textContent="Applying…";
    try{
      var doc=await PL.PDFDocument.load(st.pdfBytes,{ignoreEncryption:!0});
      var font=await doc.embedFont(PL.StandardFonts.Helvetica);
      var pages=doc.getPages(),tot=pages.length;
      for(var i=0;i<tot;i++){
        var pg=pages[i],w=pg.getWidth(),h=pg.getHeight();
        if(hTxt){
          var ht=hTxt.replace(/\{page\}/g,String(i+1)).replace(/\{total\}/g,String(tot));
          var hw=font.widthOfTextAtSize(ht,sz);
          pg.drawText(ht,{x:Math.max(mg,(w-hw)/2),y:h-mg-sz,size:sz,font:font,color:PL.rgb(0.2,0.2,0.2)});
        }
        if(fTxt){
          var ft=fTxt.replace(/\{page\}/g,String(i+1)).replace(/\{total\}/g,String(tot));
          var fw=font.widthOfTextAtSize(ft,sz);
          pg.drawText(ft,{x:Math.max(mg,(w-fw)/2),y:mg,size:sz,font:font,color:PL.rgb(0.2,0.2,0.2)});
        }
      }
      var out=await doc.save();
      st.pdfBytes=out;
      var _fl=st.uploadedFiles||st.files;if(Array.isArray(_fl)&&st.activeFileId){
        for(var fi=0;fi<_fl.length;fi++){if(_fl[fi]&&_fl[fi].id===st.activeFileId){_fl[fi].bytes=out;break}}
      }
      stat.textContent="Applied to "+tot+" page(s)!";
    }catch(err){stat.textContent="Error: "+String(err&&err.message||err)}
  });
  return true;
}
root.SDSHeaderFooter={
  __v:"9.76.15",
  mountToolkitTab:mountHfTab,
  open:function(){
    mountHfTab();
    var topBtn=document.getElementById("pdfToolsTopBtn");
    if(topBtn)topBtn.click();
    setTimeout(function(){var b=document.getElementById("tkTabHeaderFooterBtn");if(b)b.click()},40);
  }
};
if(typeof document!=="undefined"){
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(mountHfTab,140)});
  else setTimeout(mountHfTab,40);
}
})(typeof window!=="undefined"?window:globalThis);
