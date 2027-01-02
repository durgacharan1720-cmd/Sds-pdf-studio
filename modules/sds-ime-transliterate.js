;(function(){if(typeof document==="undefined"||document.getElementById("sdsV979ImeCss"))return;var s=document.createElement("style");s.id="sdsV979ImeCss";s.textContent="#sdsImePanel{max-width:calc(100vw - 16px)!important;box-sizing:border-box!important}#sdsImePanel .flex{flex-wrap:wrap!important;max-width:100%!important}#sdsImeConvFrom,#sdsImeConvTo{max-width:100%!important;flex:1 1 110px!important}";document.head.appendChild(s);})();
/*!
 * SDS PDF Studio — Universal Multi-Language Typing Mode (modules/sds-ime-transliterate.js)
 * License: MIT
 * 100% Offline, Pure-JS Phonetic Transliteration & Anu/Keymap Unicode Engine
 * Languages: 100 Offline Languages & Scripts + Universal Inter-Language / Cross-Script Converter
 */
!function(){"use strict";if(window.__sdsIme&&"4.0.0"===window.__sdsIme.version)return;const e="sds_ime_v1",t=new Set(["password","number","date","datetime-local","time","month","week","email","url","tel","color","range","file","checkbox","radio","submit","reset","button","hidden","image"]),n=[{"code":"te","name":"Telugu (తెలుగు)","short":"తె","dir":"ltr","badge":"అ","grp":"South Asian"},{"code":"hi","name":"Hindi (हिन्दी)","short":"हि","dir":"ltr","badge":"अ","grp":"South Asian"},{"code":"ta","name":"Tamil (தமிழ்)","short":"த","dir":"ltr","badge":"அ","grp":"South Asian"},{"code":"kn","name":"Kannada (ಕನ್ನಡ)","short":"ಕ","dir":"ltr","badge":"ಅ","grp":"South Asian"},{"code":"ml","name":"Malayalam (മലയാളം)","short":"മ","dir":"ltr","badge":"അ","grp":"South Asian"},{"code":"bn","name":"Bengali (বাংলা)","short":"বা","dir":"ltr","badge":"অ","grp":"South Asian"},{"code":"gu","name":"Gujarati (ગુજરાતી)","short":"ગુ","dir":"ltr","badge":"અ","grp":"South Asian"},{"code":"mr","name":"Marathi (मराठी)","short":"म","dir":"ltr","badge":"अ","grp":"South Asian"},{"code":"or","name":"Odia (ଓଡ଼ିଆ)","short":"ଓ","dir":"ltr","badge":"ଅ","grp":"South Asian"},{"code":"pa","name":"Punjabi (ਪੰਜਾਬੀ)","short":"ਪੰ","dir":"ltr","badge":"ਅ","grp":"South Asian"},{"code":"sa","name":"Sanskrit (संस्कृतम्)","short":"सं","dir":"ltr","badge":"अ","grp":"South Asian"},{"code":"ne","name":"Nepali (नेपाली)","short":"ने","dir":"ltr","badge":"अ","grp":"South Asian"},{"code":"as","name":"Assamese (অসমীয়া)","short":"অস","dir":"ltr","badge":"অ","grp":"South Asian"},{"code":"kok","name":"Konkani (कोंकणी)","short":"कों","dir":"ltr","badge":"अ","grp":"South Asian"},{"code":"mai","name":"Maithili (मैथिली)","short":"मै","dir":"ltr","badge":"अ","grp":"South Asian"},{"code":"doi","name":"Dogri (डोगरी)","short":"डो","dir":"ltr","badge":"अ","grp":"South Asian"},{"code":"brx","name":"Bodo (बड़ो)","short":"ब","dir":"ltr","badge":"अ","grp":"South Asian"},{"code":"bho","name":"Bhojpuri (भोजपुरी)","short":"भो","dir":"ltr","badge":"अ","grp":"South Asian"},{"code":"raj","name":"Rajasthani (राजस्थानी)","short":"रा","dir":"ltr","badge":"अ","grp":"South Asian"},{"code":"mni","name":"Manipuri / Meitei (মৈতৈলোন্)","short":"মৈ","dir":"ltr","badge":"অ","grp":"South Asian"},{"code":"tcy","name":"Tulu (ತುಳು)","short":"ತು","dir":"ltr","badge":"ಅ","grp":"South Asian"},{"code":"si","name":"Sinhala (සිංහල)","short":"සි","dir":"ltr","badge":"අ","grp":"South Asian"},{"code":"dv","name":"Dhivehi / Thaana (ދިވެހި — RTL)","short":"ދި","dir":"rtl","badge":"ދ","grp":"South Asian"},{"code":"bo","name":"Tibetan (བོད་སྐད)","short":"བོ","dir":"ltr","badge":"ཀ","grp":"South Asian"},{"code":"ur","name":"Urdu (اردو — RTL)","short":"اردو","dir":"rtl","badge":"ا","grp":"Middle East (RTL)"},{"code":"ar","name":"Arabic (العربية — RTL)","short":"ع","dir":"rtl","badge":"ع","grp":"Middle East (RTL)"},{"code":"fa","name":"Persian / Farsi (فارسی — RTL)","short":"فا","dir":"rtl","badge":"ف","grp":"Middle East (RTL)"},{"code":"ps","name":"Pashto (پښتو — RTL)","short":"پښ","dir":"rtl","badge":"پ","grp":"Middle East (RTL)"},{"code":"sd","name":"Sindhi (سنڌي — RTL)","short":"سن","dir":"rtl","badge":"س","grp":"Middle East (RTL)"},{"code":"ku","name":"Kurdish Sorani (کوردی — RTL)","short":"کو","dir":"rtl","badge":"ک","grp":"Middle East (RTL)"},{"code":"ks","name":"Kashmiri (کٲشُر — RTL)","short":"کٲ","dir":"rtl","badge":"ک","grp":"Middle East (RTL)"},{"code":"ug","name":"Uyghur (ئۇيغۇرچە — RTL)","short":"ئۇ","dir":"rtl","badge":"ئ","grp":"Middle East (RTL)"},{"code":"he","name":"Hebrew (עברית — RTL)","short":"עב","dir":"rtl","badge":"א","grp":"Middle East (RTL)"},{"code":"yi","name":"Yiddish (ייִדיש — RTL)","short":"יי","dir":"rtl","badge":"א","grp":"Middle East (RTL)"},{"code":"az_ar","name":"South Azerbaijani (تۆرکجه — RTL)","short":"تۆ","dir":"rtl","badge":"ت","grp":"Middle East (RTL)"},{"code":"ru","name":"Russian (Русский)","short":"RU","dir":"ltr","badge":"Я","grp":"Cyrillic"},{"code":"uk","name":"Ukrainian (Українська)","short":"UK","dir":"ltr","badge":"Ї","grp":"Cyrillic"},{"code":"sr","name":"Serbian (Српски)","short":"SR","dir":"ltr","badge":"Ћ","grp":"Cyrillic"},{"code":"bg","name":"Bulgarian (Български)","short":"BG","dir":"ltr","badge":"Б","grp":"Cyrillic"},{"code":"be","name":"Belarusian (Беларуская)","short":"BE","dir":"ltr","badge":"Ў","grp":"Cyrillic"},{"code":"mk","name":"Macedonian (Македонски)","short":"MK","dir":"ltr","badge":"Ѓ","grp":"Cyrillic"},{"code":"kk","name":"Kazakh (Қазақша)","short":"KK","dir":"ltr","badge":"Қ","grp":"Cyrillic"},{"code":"ky","name":"Kyrgyz (Кыргызча)","short":"KY","dir":"ltr","badge":"Ң","grp":"Cyrillic"},{"code":"tg","name":"Tajik (Тоҷикӣ)","short":"TG","dir":"ltr","badge":"Ҷ","grp":"Cyrillic"},{"code":"mn","name":"Mongolian (Монгол)","short":"MN","dir":"ltr","badge":"Ө","grp":"Cyrillic"},{"code":"uz_cyrl","name":"Uzbek Cyrillic (Ўзбекча)","short":"UZ","dir":"ltr","badge":"Ў","grp":"Cyrillic"},{"code":"tt","name":"Tatar (Татарча)","short":"TT","dir":"ltr","badge":"Ә","grp":"Cyrillic"},{"code":"ba","name":"Bashkir (Башҡортса)","short":"BA","dir":"ltr","badge":"Ҡ","grp":"Cyrillic"},{"code":"cv","name":"Chuvash (Чӑвашла)","short":"CV","dir":"ltr","badge":"Ӑ","grp":"Cyrillic"},{"code":"ce","name":"Chechen (Нохчийн)","short":"CE","dir":"ltr","badge":"Ӏ","grp":"Cyrillic"},{"code":"os","name":"Ossetian (Ирон)","short":"OS","dir":"ltr","badge":"Ӕ","grp":"Cyrillic"},{"code":"ja","name":"Japanese Hiragana (ひらがな)","short":"あ","dir":"ltr","badge":"あ","grp":"East & SE Asian"},{"code":"ja_kata","name":"Japanese Katakana (カタカナ)","short":"ア","dir":"ltr","badge":"ア","grp":"East & SE Asian"},{"code":"ko","name":"Korean Hangul (한국어)","short":"한","dir":"ltr","badge":"한","grp":"East & SE Asian"},{"code":"th","name":"Thai (ไทย)","short":"ไท","dir":"ltr","badge":"ก","grp":"East & SE Asian"},{"code":"lo","name":"Lao (ລາວ)","short":"ລາ","dir":"ltr","badge":"ກ","grp":"East & SE Asian"},{"code":"my","name":"Burmese / Myanmar (မြန်မာ)","short":"မြ","dir":"ltr","badge":"က","grp":"East & SE Asian"},{"code":"km","name":"Khmer (ភាសាខ្មែរ)","short":"ខ្ម","dir":"ltr","badge":"ក","grp":"East & SE Asian"},{"code":"zh_py","name":"Chinese Pinyin (拼音)","short":"拼","dir":"ltr","badge":"拼","grp":"East & SE Asian"},{"code":"vi","name":"Vietnamese Telex (Tiếng Việt)","short":"VI","dir":"ltr","badge":"Đ","grp":"East & SE Asian"},{"code":"tl","name":"Tagalog Baybayin (ᜊᜌ᜔ᜊᜌᜒᜈ᜔)","short":"ᜊ","dir":"ltr","badge":"ᜀ","grp":"East & SE Asian"},{"code":"el","name":"Greek (Ελληνικά)","short":"EL","dir":"ltr","badge":"Ω","grp":"World Scripts"},{"code":"ka","name":"Georgian (ქართული)","short":"KA","dir":"ltr","badge":"ქ","grp":"World Scripts"},{"code":"hy","name":"Armenian (Հայերեն)","short":"HY","dir":"ltr","badge":"Ա","grp":"World Scripts"},{"code":"am","name":"Amharic / Ethiopic (አማርኛ)","short":"AM","dir":"ltr","badge":"አ","grp":"World Scripts"},{"code":"ti","name":"Tigrinya (ትግርኛ)","short":"TI","dir":"ltr","badge":"ት","grp":"World Scripts"},{"code":"chr","name":"Cherokee (ᏣᎳᎩ)","short":"CHR","dir":"ltr","badge":"Ꮳ","grp":"World Scripts"},{"code":"es","name":"Spanish (Español)","short":"ES","dir":"ltr","badge":"Ñ","grp":"European & Global"},{"code":"fr","name":"French (Français)","short":"FR","dir":"ltr","badge":"Ç","grp":"European & Global"},{"code":"de","name":"German (Deutsch)","short":"DE","dir":"ltr","badge":"ß","grp":"European & Global"},{"code":"pt","name":"Portuguese (Português)","short":"PT","dir":"ltr","badge":"Ã","grp":"European & Global"},{"code":"it","name":"Italian (Italiano)","short":"IT","dir":"ltr","badge":"À","grp":"European & Global"},{"code":"nl","name":"Dutch (Nederlands)","short":"NL","dir":"ltr","badge":"Ë","grp":"European & Global"},{"code":"pl","name":"Polish (Polski)","short":"PL","dir":"ltr","badge":"Ł","grp":"European & Global"},{"code":"cs","name":"Czech (Čeština)","short":"CS","dir":"ltr","badge":"Č","grp":"European & Global"},{"code":"sk","name":"Slovak (Slovenčina)","short":"SK","dir":"ltr","badge":"Ľ","grp":"European & Global"},{"code":"ro","name":"Romanian (Română)","short":"RO","dir":"ltr","badge":"Ă","grp":"European & Global"},{"code":"hu","name":"Hungarian (Magyar)","short":"HU","dir":"ltr","badge":"Ő","grp":"European & Global"},{"code":"tr","name":"Turkish (Türkçe)","short":"TR","dir":"ltr","badge":"Ğ","grp":"European & Global"},{"code":"az","name":"Azerbaijani (Azərbaycan)","short":"AZ","dir":"ltr","badge":"Ə","grp":"European & Global"},{"code":"uz","name":"Uzbek Latin (Oʻzbek)","short":"UZ","dir":"ltr","badge":"Oʻ","grp":"European & Global"},{"code":"sv","name":"Swedish (Svenska)","short":"SV","dir":"ltr","badge":"Å","grp":"European & Global"},{"code":"no","name":"Norwegian (Norsk)","short":"NO","dir":"ltr","badge":"Ø","grp":"European & Global"},{"code":"da","name":"Danish (Dansk)","short":"DA","dir":"ltr","badge":"Æ","grp":"European & Global"},{"code":"fi","name":"Finnish (Suomi)","short":"FI","dir":"ltr","badge":"Ä","grp":"European & Global"},{"code":"is","name":"Icelandic (Íslenska)","short":"IS","dir":"ltr","badge":"Þ","grp":"European & Global"},{"code":"hr","name":"Croatian (Hrvatski)","short":"HR","dir":"ltr","badge":"Đ","grp":"European & Global"},{"code":"sl","name":"Slovenian (Slovenščina)","short":"SL","dir":"ltr","badge":"Ž","grp":"European & Global"},{"code":"lt","name":"Lithuanian (Lietuvių)","short":"LT","dir":"ltr","badge":"Ė","grp":"European & Global"},{"code":"lv","name":"Latvian (Latviešu)","short":"LV","dir":"ltr","badge":"Ā","grp":"European & Global"},{"code":"et","name":"Estonian (Eesti)","short":"ET","dir":"ltr","badge":"Õ","grp":"European & Global"},{"code":"ca","name":"Catalan (Català)","short":"CA","dir":"ltr","badge":"Ç","grp":"European & Global"},{"code":"gl","name":"Galician (Galego)","short":"GL","dir":"ltr","badge":"Ñ","grp":"European & Global"},{"code":"eu","name":"Basque (Euskara)","short":"EU","dir":"ltr","badge":"Ñ","grp":"European & Global"},{"code":"ga","name":"Irish (Gaeilge)","short":"GA","dir":"ltr","badge":"Á","grp":"European & Global"},{"code":"cy","name":"Welsh (Cymraeg)","short":"CY","dir":"ltr","badge":"Ŵ","grp":"European & Global"},{"code":"sq","name":"Albanian (Shqip)","short":"SQ","dir":"ltr","badge":"Ë","grp":"European & Global"},{"code":"mt","name":"Maltese (Malti)","short":"MT","dir":"ltr","badge":"Ħ","grp":"European & Global"},{"code":"id","name":"Indonesian (Bahasa Indonesia)","short":"ID","dir":"ltr","badge":"ID","grp":"European & Global"},{"code":"sw","name":"Swahili (Kiswahili)","short":"SW","dir":"ltr","badge":"SW","grp":"European & Global"}],a=Object.fromEntries(n.map((e=>[e.code,e]))),o={hi:2304,mr:2304,sa:2304,ne:2304,kok:2304,mai:2304,doi:2304,brx:2304,bho:2304,raj:2304,bn:2432,as:2432,mni:2432,pa:2560,gu:2688,or:2816,ta:2944,te:3072,kn:3200,tcy:3200,ml:3328},s={a:5,aa:6,A:6,i:7,ii:8,ee:8,I:8,u:9,uu:10,oo:10,U:10,ru:11,R:11,e:14,E:15,ae:14,ai:16,o:18,O:19,oa:19,au:20,ou:20},i={a:-1,aa:62,A:62,i:63,ii:64,ee:64,I:64,u:65,uu:66,oo:66,U:66,ru:67,R:67,e:70,E:71,ae:70,ai:72,o:74,O:75,oa:75,au:76,ou:76},r={k:21,kh:22,K:22,g:23,gh:24,G:24,ng:25,ch:26,c:26,chh:27,C:27,j:28,jh:29,J:29,T:31,Th:32,D:33,Dh:34,N:35,t:36,th:37,d:38,dh:39,n:40,p:42,ph:43,f:43,b:44,bh:45,B:45,m:46,y:47,r:48,rr:49,l:50,L:51,zh:52,v:53,w:53,sh:54,Sh:55,shh:55,S:55,s:56,h:57,z:28,q:21,x:21},d=new Set(["hi","mr","sa","ne","kok","mai","doi","brx","bho","raj","bn","as","mni","gu","or","pa"]),l={kh:21,K:21,g:21,gh:21,G:21,chh:26,C:26,jh:28,J:28,Th:31,D:31,Dh:31,th:36,d:36,dh:36,ph:42,f:42,b:42,bh:42,B:42,sh:54,Sh:55,shh:55,S:55},u={te:{namaskaram:"నమస్కారం",amrutham:"అమృతం",amrutam:"అమృతం",shri:"శ్రీ",sri:"శ్రీ",gnanam:"జ్ఞానం",jnanam:"జ్ఞానం",telugu:"తెలుగు",bharat:"భారత్",bharatham:"భారతం",hyderabad:"హైదరాబాద్",vijayawada:"విజయవాడ",guntur:"గుంటూరు",andhra:"ఆంధ్ర",dhanyavadalu:"ధన్యవాదాలు",svagatam:"స్వాగతం",swagatam:"స్వాగతం"},hi:{namaste:"नमस्ते",namaskaram:"नमस्कारम",hindi:"हिन्दी",bharat:"भारत",kshama:"क्षमा",gyan:"ज्ञान",shri:"श्री",sri:"श्री",dhanyavad:"धन्यवाद"},ta:{vanakkam:"வணக்கம்",tamil:"தமிழ்",tamizh:"தமிழ்"},kn:{namaskara:"ನಮಸ್ಕಾರ",kannada:"ಕನ್ನಡ"},ml:{namaskaram:"നമസ്കാരം",malayalam:"മലയാളം"},bn:{namaskar:"নমস্কার",bangla:"বাংলা"},ur:{pakistan:"پاکستان",salam:"سلام",assalam:"السلام",shukriya:"شکریہ",urdu:"اردو"},sa:{namaste:"नमस्ते",sanskrit:"संस्कृतम्",samskrutam:"संस्कृतम्",bharat:"भारतम्",shri:"श्री"},ne:{namaste:"नमस्ते",nepali:"नेपाली",nepal:"नेपाल"},as:{nomoskar:"নমস্কাৰ",assam:"অসম",axom:"অসম",asomiya:"অসমীয়া"},kok:{konkani:"कोंकणी",namaskar:"नमस्कार"},mai:{pranam:"प्रणाम",maithili:"मैथिली"},doi:{namaste:"नमस्ते",dogri:"डोगरी"},brx:{bodo:"बड़ो",khulumbai:"खुलुमबाय"},bho:{bhojpuri:"भोजपुरी",pranam:"प्रणाम"},raj:{rajasthani:"राजस्थानी",khamma:"खम्मा"},mni:{manipuri:"মৈতৈলোন্",khurumjari:"খুরুমজরি"},tcy:{tulu:"ತುಳು",namaskara:"ನಮಸ್ಕಾರ"},ar:{salam:"سلام",marhaba:"مرحبا",shukran:"شكرا",arabi:"عربي"}},c={kh:"خ",gh:"غ",sh:"ش",ch:"چ",th:"ث",dh:"ذ",ph:"ف",zh:"ژ",a:"ا",aa:"آ",A:"آ",i:"ی",e:"ے",u:"و",o:"و",b:"ب",p:"پ",t:"ت",T:"ٹ",j:"ج",h:"ح",H:"ہ",d:"د",D:"ڈ",r:"ر",R:"ڑ",z:"ز",s:"س",S:"ص",f:"ف",q:"ق",k:"ک",g:"گ",l:"ل",m:"م",n:"ن",N:"ں",w:"و",v:"و",y:"ی"},m={kh:"خ",gh:"غ",sh:"ش",th:"ث",dh:"ذ",a:"ا",aa:"آ",A:"آ",i:"ي",e:"ي",u:"و",o:"و",b:"ب",p:"ب",t:"ت",T:"ط",j:"ج",h:"ح",H:"ه",d:"د",D:"ض",r:"ر",R:"ر",z:"ز",s:"س",S:"ص",f:"ف",q:"ق",k:"ك",g:"غ",l:"ل",m:"م",n:"ن",w:"و",v:"و",y:"ي"},f={a:"అ",A:"ఆ",i:"ఇ",I:"ఈ",u:"ఉ",U:"ఊ",e:"ఎ",E:"ఏ",o:"ఒ",O:"ఓ",R:"ఋ",k:"క",K:"ఖ",g:"గ",G:"ఘ",c:"చ",C:"ఛ",j:"జ",J:"ఝ",T:"ట",D:"డ",N:"ణ",t:"త",d:"ద",n:"న",p:"ప",P:"ఫ",b:"బ",B:"భ",m:"మ",y:"య",r:"ర",l:"ల",L:"ళ",v:"వ",w:"వ",s:"స",S:"శ",h:"హ",x:"ష",z:"జ",f:"్",q:"ా",Q:"ి",W:"ీ",F:"ు",V:"ూ",M:"ం",H:"ః",Y:"ై",X:"ౌ",Z:"ె"},p={};function h(e,t){return String.fromCodePoint(e+t)}function g(e,t){const n=o[e];let a=s[t];if(null==a)return"";if(11===a&&("ta"===e||"pa"===e))return h(n,48)+h(n,63);return d.has(e)&&(14===a&&(a=15),18===a&&(a=19)),h(n,a)}function b(e,t){const n=o[e];let a=i[t];if(void 0===a)return null;if(-1===a)return"";if(67===a&&("ta"===e||"pa"===e))return h(n,77)+h(n,48)+h(n,63);return d.has(e)&&(70===a&&(a=71),74===a&&(a=75)),h(n,a)}Object.keys(f).forEach((e=>{const t=f[e];p[t]||(p[t]=e)}));Object.assign(p,{"థ":"th","ధ":"dh","ఠ":"Th","ఢ":"Dh","ఞ":"ny","ఙ":"ng","ఱ":"rr","ఐ":"ai","ఔ":"au","ౠ":"RU","ౄ":"RU","ృ":"R","ొ":"o","ో":"O","ే":"E"});const y={ksh:[21,77,55],kSh:[21,77,55],jnv:[28,77,30],jnh:[28,77,30],jny:[28,77,30],jna:null,gya:null,gy:[28,77,30],gn:[28,77,30],jn:[28,77,30],shr:[54,77,48],tr:[36,77,48]};function v(e,t){const n=o[e],a=y[t];if(a){if("ta"===e&&"shr"===t)return h(n,54)+h(n,77)+h(n,48);if("pa"===e&&("ksh"===t||"kSh"===t))return h(n,21)+h(n,77)+h(n,54);if("as"===e)return a.map((e=>h(n,48===e?112:e))).join("");return a.map((e=>h(n,e))).join("")}let s=r[t];if(null==s)return null;if("zh"===t&&"ta"!==e&&"ml"!==e)s=51;if("rr"===t&&d.has(e))s=48;if("ta"===e&&void 0!==l[t])s=l[t];if(("bn"===e||"mni"===e)&&(53===s&&(s=44),51===s&&(s=50)));if("as"===e&&(48===s&&(s=112),53===s&&(s=113),51===s&&(s=50)));if("pa"===e&&(55===s&&(s=54)));return h(n,s)}const x=Object.keys(s).sort(((e,t)=>t.length-e.length)),k=[...Object.keys(r),"ksh","kSh","jnv","jnh","jny","shr","tr","gy","gn","jn"].filter(((e,t,n)=>n.indexOf(e)===t)).sort(((e,t)=>t.length-e.length));function w(e,t,n){for(let a=0;a<n.length;a++){const o=n[a];if(e.startsWith(o,t))return o}return null}const S={te:{ratna:"రత్న",krishna:"కృష్ణ",amrutamu:"అమృతము",amrutam:"అమృతం",kanya:"కన్య",vidyarthi:"విద్యార్థి",shri:"శ్రీ",sri:"శ్రీ",stree:"స్త్రీ",stri:"స్త్రీ",rashtram:"రాష్ట్రం",swatantryam:"స్వాతంత్ర్యం",srikrishna:"శ్రీకృష్ణ",lakshmi:"లక్ష్మి",prastutam:"ప్రస్తుతం",gnanam:"జ్ఞానం",jnanam:"జ్ఞానం"},hi:{ratna:"रत्न",krishna:"कृष्ण",shri:"श्री",vidyarthi:"विद्यार्थी",rashtram:"राष्ट्रं"},ta:{ratna:"ரத்ன",shri:"ஸ்ரீ",sri:"ஸ்ரீ",krishna:"கிருஷ்ண"},kn:{ratna:"ರತ್ನ",krishna:"ಕೃಷ್ಣ",shri:"ಶ್ರೀ"},ml:{ratna:"രത്ന",krishna:"കൃഷ്ണ",shri:"ശ്രീ"},bn:{ratna:"রত্ন",krishna:"কৃষ্ণ",shri:"শ্রী"},gu:{ratna:"રત્ન",krishna:"કૃષ્ણ",shri:"શ્રી",gujarat:"ગુજરાત",namaste:"નમસ્તે"},mr:{namaskar:"नमस्कार",marathi:"मराठी"},or:{namaskar:"ନମସ୍କାର",odia:"ଓଡ଼ିଆ"},pa:{sat:"ਸਤ",sri:"ਸ੍ਰੀ",akal:"ਅਕਾਲ",punjab:"ਪੰਜਾਬ"}},T={ratna:"రత్న",amma:"అమ్మ",anna:"అన్న",krishna:"కృష్ణ",krishnamurthy:"కృష్ణమూర్తి",amrutham:"అమృతం",amrutamu:"అమృతము",amrutam:"అమృతం",vidyarthi:"విద్యార్థి",lakshmi:"లక్ష్మి",shri:"శ్రీ",sri:"శ్రీ",swatantryam:"స్వాతంత్ర్యం",srimanthudu:"శ్రీమంతుడు",samskrutham:"సంస్కృతం",samskrutam:"సంస్కృతం",gnanam:"జ్ఞానం",jnanam:"జ్ఞానం",telugu:"తెలుగు",namaskaram:"నమస్కారం",kanya:"కన్య",rashtram:"రాష్ట్రం",stree:"స్త్రీ"},A={aa:"ఆ",ba:"బ",ca:"చ",da:"ద",ea:"ఏ",fa:"ఫ",ga:"గ",ha:"హ",ia:"ఇ",ja:"జ",ka:"క",la:"ల",ma:"మ",na:"న",oa:"ఓ",pa:"ప",qa:"క",ra:"ర",sa:"స",ta:"త",ua:"ఉ",va:"వ",wa:"వ",xa:"క్ష",ya:"య",za:"జ"},I=/^(?:PDF|HTML|CSS|JS|URL|HTTP|HTTPS|API|JSON|CSV|DOCX|XLSX|PPTX|OK|ID|AI|PWA|ZIP|PNG|JPG|SVG|OTP|PAN|GST|GSTIN|UPI|KYC|ATS|INR|USD|RAM|CPU|GPU)$/;function E(e,t){const _dk=String(e||"").toLowerCase();if(S[t]&&S[t][_dk])return S[t][_dk];if(!e)return"";if(I.test(e))return e;if("te"===t){if("RR"===e)return"ౠ";if("kRR"===e)return"కౄ"}const n=function(e){return/^[A-Z][a-z]+$/.test(e)?e[0].toLowerCase()+e.slice(1):e}(e).replace(/[FPQVWXYZ]/g,(e=>e.toLowerCase())),a=n.toLowerCase();if("te"===t){if(Object.prototype.hasOwnProperty.call(T,a))return T[a];if(Object.prototype.hasOwnProperty.call(A,a))return A[a]}const s=S[t];if(s&&Object.prototype.hasOwnProperty.call(s,a))return s[a];e=n;const i=u[t]&&u[t][e.toLowerCase()];if(i)return i;const r=o[t];if(!r)return e;const d=h(r,77),l=h(r,2),c=h(r,3);let m="",f=0,p=!1;for(;f<e.length;){const n=e[f];if("M"===n){m+=l,p=!1,f++;continue}if("H"===n){m+=c,p=!1,f++;continue}if(!("a"!==n&&"A"!==n||p||"M"!==e[f+1]&&"m"!==e[f+1])){const t=e[f+2];if(!("m"===e[f+1]&&(e.startsWith("ru",f+2)||e.startsWith("ri",f+2))||t&&"aeiouAEIOU".includes(t))){m+=h(r,5)+l,f+=2,p=!1;continue}}if(("a"===n||"A"===n)&&p&&"M"===e[f+1]){m+=l,f+=2,p=!1;continue}if(("a"===n||"A"===n)&&"H"===e[f+1]){m+=(p?"":h(r,5))+c,f+=2,p=!1;continue}if(("m"===n||"M"===n)&&f>0){const n=e[f+1],a=f===e.length-1,o=n&&"aeiouAEIOU".includes(n);if(a&&!p){m+=l,f++;continue}if(!(a||o||p||e.startsWith("mru",f)||e.startsWith("mri",f)||"te"!==t&&"kn"!==t&&"ml"!==t)){m+=l,f++;continue}}if("h"===n&&f===e.length-1&&!p&&("a"===e[f-1]||"A"===e[f-1])){m+=c,f++;continue}if((e.startsWith("ri",f)||p&&e.startsWith("ru",f)&&("te"===t||"kn"===t||"tcy"===t))&&e[f+2]&&!"aeiouAEIOU".includes(e[f+2])){m+="ta"===t||"pa"===t?(p?h(r,77):"")+h(r,48)+h(r,63):h(r,p?67:11),p=!1,f+=2;continue}if(e.startsWith("shn",f)){p&&(m+=d),m+=h(r,55)+d+h(r,35),p=!0,f+=3;continue}const a=w(e,f,x),o=w(e,f,k);o&&(!a||o.length>=a.length)?(p&&(m+=d),m+=v(t,o),p=!0,f+=o.length):a?(p?(m+=b(t,a),p=!1):(m+=g(t,a),p=!1),f+=a.length):(m+=n,p=!1,f++)}return m}const O={ai:"ఐ",au:"ఔ",ou:"ఔ",RU:"ౠ"},R={a:"అ",A:"ఆ",i:"ఇ",I:"ఈ",u:"ఉ",U:"ఊ",R:"ఋ",e:"ఎ",E:"ఏ",o:"ఒ",O:"ఓ"},P={Th:"ఠ",Dh:"ఢ",th:"థ",dh:"ధ",ny:"ఞ",ng:"ఙ",rr:"ఱ"},L={k:"క",K:"ఖ",g:"గ",G:"ఘ",c:"చ",C:"ఛ",j:"జ",J:"ఝ",T:"ట",D:"డ",N:"ణ",t:"త",d:"ద",n:"న",p:"ప",P:"ఫ",b:"బ",B:"భ",m:"మ",y:"య",r:"ర",l:"ల",L:"ళ",v:"వ",w:"వ",s:"స",S:"శ",h:"హ",x:"ష",z:"జ"},j={RU:"ౄ"},C={q:"ా",Q:"ి",W:"ీ",F:"ు",V:"ూ",R:"ృ",Z:"ె",E:"ే",Y:"ై",o:"ొ",O:"ో",X:"ౌ"},_={M:"ం",H:"ః"},M={kfx:"క్ష",tfr:"త్ర",Sfr:"శ్ర",jfN:"జ్ఞ",jfny:"జ్ఞ","jf~":"జ్ఞ"},U=/[ా-ౌ]$/,N=/[క-హౘ-ౚ]$/;function G(e,t){const n=e.slice(t,t+2);if(2===n.length&&Object.prototype.hasOwnProperty.call(P,n))return{glyph:P[n],len:2};const a=e[t];return a&&Object.prototype.hasOwnProperty.call(L,a)?{glyph:L[a],len:1}:null}function B(e,t){if(U.test(e)){const n=e.slice(-1),a=e.slice(0,-1);if(N.test(a))return a+"్"+t+n}return e+"్"+t}function V(e,t){if(!e)return"";if(t&&"te"!==t)return Q(e,t,"phonetic");const n=String(e).toLowerCase();if(/^[A-Z]?[a-z]{3,}$/.test(e)&&S.te[n])return S.te[n];let a="",o=0,s=!1;for(;o<e.length;){const t=e.slice(o,o+4);if(4===t.length&&Object.prototype.hasOwnProperty.call(M,t)){a+=M[t],o+=4,s=!0;continue}const n=e.slice(o,o+3);if(3===n.length&&Object.prototype.hasOwnProperty.call(M,n)){a+=M[n],o+=3,s=!0;continue}const i=e[o];if("f"===i){const t=G(e,o+1);if(t){a=B(a,t.glyph),o+=1+t.len,s=!0;continue}a+="్",o+=1,s=!1;continue}if(Object.prototype.hasOwnProperty.call(_,i)){a+=_[i],o+=1,s=!1;continue}const r=e.slice(o,o+2);if(s&&2===r.length&&Object.prototype.hasOwnProperty.call(j,r)){a+=j[r],o+=2,s=!1;continue}const d="qQWFVZYX".includes(i);if((s||d)&&Object.prototype.hasOwnProperty.call(C,i)){a.endsWith("్")&&(a=a.slice(0,-1)),a+=C[i],o+=1,s=!1;continue}if(2===r.length&&Object.prototype.hasOwnProperty.call(O,r)){a+=O[r],o+=2,s=!1;continue}if(Object.prototype.hasOwnProperty.call(R,i)){a+=R[i],o+=1,s=!1;continue}const l=G(e,o);l?(a+=l.glyph,o+=l.len,s=!0):(a+=i,o+=1,s=!1)}return a}const W={"!":"క","@":"గ","#":"చ",$:"జ","%":"ట","^":"డ","&":"ణ","*":"త","(":"ద",")":"న",_:"ప","+":"బ","{":"మ","}":"య","|":"ర",":":"ల",'"':"వ","<":"స",">":"ష"};const _AP_C={j:"క",J:"ఖ",x:"గ",X:"ఘ",R:"ఙ",m:"చ",M:"ఛ","/":"జ","?":"ఝ",T:"ఞ",z:"ట",Z:"ఠ",c:"డ",C:"ఢ",L:"ణ",s:"త",S:"థ",d:"ద",D:"ధ",l:"న",";":"ప",":":"ఫ",v:"బ",V:"భ",b:"మ",n:"య",k:"ర",a:"ల",f:"వ",F:"శ",'"':"ష","'":"స",B:"హ",A:"ళ",Y:"క్ష",K:"ఱ"},_AP_V={q:["అ",""],e:["ఆ","ా"],r:["ఇ","ి"],w:["ఈ","ీ"],i:["ఉ","ు"],p:["ఊ","ూ"],W:["ఋ","ృ"],E:["ౠ","ౄ"],u:["ఎ","ె"],o:["ఏ","ే"],"[":["ఐ","ై"],"{":["ఐ","ై"],t:["ఒ","ొ"],y:["ఓ","ో"],"]":["ఔ","ౌ"],"}":["ఔ","ౌ"]},_RM_C={k:"క",K:"ఖ",g:"గ",G:"ఘ",c:"చ",C:"ఛ",j:"జ",J:"ఝ",q:"ట",Q:"ఠ",w:"డ",W:"ఢ",N:"ణ",t:"త",T:"థ",d:"ద",D:"ధ",n:"న",p:"ప",P:"ఫ",b:"బ",B:"భ",m:"మ",y:"య",r:"ర",l:"ల",v:"వ",S:"శ",x:"ష",s:"స",h:"హ",L:"ళ"},_RM_V={A:["అ",""],a:["ఆ","ా"],i:["ఇ","ి"],I:["ఈ","ీ"],u:["ఉ","ు"],U:["ఊ","ూ"],"~":["ఋ","ృ"],"@":["ౠ","ౄ"],e:["ఎ","ె"],E:["ఏ","ే"],"`":["ఐ","ై"],o:["ఒ","ొ"],O:["ఓ","ో"],V:["ఔ","ౌ"]};function _runAnuMap(e,C,V,ottu,hal,sun,vis){let o="",lastC=!1,pendO=!1;for(let i=0;i<e.length;i++){const ch=e[i];if(ch===ottu){pendO=!0;continue}if(ch===hal){o+="్",lastC=!1,pendO=!1;continue}if(ch===sun){o+="ం",lastC=!1,pendO=!1;continue}if(vis.includes(ch)){o+="ః",lastC=!1,pendO=!1;continue}if(Object.prototype.hasOwnProperty.call(C,ch)){const cv=C[ch];if(pendO){pendO=!1;const mm=o.match(/([\u0C3E-\u0C4C])$/);o=mm?o.slice(0,-1)+"్"+cv+mm[1]:o+"్"+cv;lastC=!mm;}else{o+=cv,lastC=!0}continue}if(Object.prototype.hasOwnProperty.call(V,ch)){pendO=!1;const vv=V[ch];o+=lastC?vv[1]:vv[0],lastC=!1;continue}pendO=!1,o+=ch,lastC=!1}return pendO?o+"్":o}function q(e,t){return e?t&&"te"!==t?Q(e,t,"phonetic"):_runAnuMap(String(e),_AP_C,_AP_V,"h","H","g","G\\"):""}function z(e,t){return e?t&&"te"!==t?Q(e,t,"phonetic"):_runAnuMap(String(e),_RM_C,_RM_V,"f","F","M","H"):""}function D(e){return"phonetic"===e||"phonetic1"===e||"phonetic2"===e||"anu"===e||"anu_apple"===e||"anu_roma"===e}function F(e){return"anu"===e?"Anu 7.0 Phonetic":"anu_apple"===e?"Anu 7.0 Apple":"anu_roma"===e?"Anu 7.0 Roma":"phonetic"===e||"phonetic1"===e?"Phonetic Type 1":"phonetic2"===e?"Phonetic Type 2":"Off"}function H(e){if(!e)return"";let t="";for(let n=0;n<e.length;n++){const a=e[n];t+=Object.prototype.hasOwnProperty.call(p,a)?p[a]:a}return t}
const _IB=o;
const _WD={
  si:{ayubowan:"ආයුබෝවන්",sinhala:"සිංහල",lanka:"ලංකා",sri:"ශ්‍රී"},
  dv:{dhivehi:"ދިވެހި",salam:"ސަލާމް",maldives:"މޯލްޑިވްސް"},
  bo:{tashi:"བཀྲ་ཤིས",delek:"བདེ་ལེགས",bod:"བོད"},
  fa:{salam:"سلام",farsi:"فارسی",persian:"فارسی",khoda:"خدا",shoma:"شما",iran:"ایران"},
  ps:{salam:"سلام",pashto:"پښتو",manana:"مننه"},
  sd:{salam:"سلام",sindhi:"سنڌي"},
  ku:{silav:"سڵاو",kurdi:"کوردی",spas:"سپاس"},
  ks:{salam:"سلام",kashmiri:"کٲشُر"},
  ug:{salam:"سالام",uyghur:"ئۇيغۇرچە"},
  az_ar:{salam:"سلام",turkce:"تۆرکجه"},
  he:{shalom:"שלום",toda:"תודה",ivrit:"עברית"},
  yi:{sholem:"שלום",yiddish:"ייִדיש",dank:"דאַנק"},
  ru:{privet:"привет",spasibo:"спасибо",rossiya:"россия",mir:"мир"},
  uk:{pryvit:"привіт",dyakuyu:"дякую",ukraina:"україна"},
  sr:{zdravo:"здраво",hvala:"хвала",srbija:"србија"},
  bg:{zdravei:"здравей",blagodarya:"благодаря",bulgaria:"българия"},
  be:{pryvit:"прывіт",dzyakui:"дзякуй",belarus:"беларусь"},
  mk:{zdravo:"здраво",blagodaram:"благодарам"},
  kk:{salem:"сәлем",rahmet:"рахмет",qazaq:"қазақ"},
  ky:{salam:"салам",rahmat:"рахмат",kyrgyz:"кыргыз"},
  tg:{salom:"салом",rahmat:"раҳмат",tojik:"тоҷик"},
  mn:{sain:"сайн",baina:"байна",mongol:"монгол"},
  uz_cyrl:{salom:"салом",rahmat:"раҳмат",uzbek:"ўзбек"},
  tt:{salam:"сәлам",rahmat:"рәхмәт",tatar:"татар"},
  ba:{salam:"сәләм",rahmat:"рәхмәт"},
  cv:{salam:"салам",chavash:"чӑваш"},
  ce:{marsha:"марша",nokhchi:"нохчийн"},
  os:{salam:"салам",iron:"ирон"},
  el:{kalimera:"καλημέρα",efcharisto:"ευχαριστώ",ellada:"ελλάδα"},
  ka:{gamarjoba:"გამარჯობა",madloba:"მადლობა",sakartvelo:"საქართველო"},
  hy:{barev:"բարև",hayastan:"հայաստան"},
  am:{selam:"ሰላም",amharic:"አማርኛ",ethiopia:"ኢትዮጵያ"},
  ti:{selam:"ሰላም",tigrinya:"ትግርኛ"},
  chr:{osiyo:"ᎣᏏᏲ",wado:"ᏩᏙ",tsalagi:"ᏣᎳᎩ"},
  ja:{konnichiwa:"こんにちは",arigatou:"ありがとう",arigato:"ありがとう",nihongo:"にほんご",sayonara:"さようなら",sakura:"さくら"},
  ja_kata:{konnichiwa:"コンニチワ",arigatou:"アリガトウ",nihongo:"ニホンゴ",tokyo:"トウキョウ"},
  ko:{annyeong:"안녕",annyeonghaseyo:"안녕하세요",hangul:"한글",hangeul:"한글",gamsahamnida:"감사합니다",seoul:"서울"},
  th:{sawasdee:"สวัสดี",sawadee:"สวัสดี",thai:"ไทย",khopkhun:"ขอบคุณ"},
  lo:{sabaidee:"ສະບາຍດີ",lao:"ລາວ",khopchai:"ຂອບໃຈ"},
  my:{mingalaba:"မင်္ဂလာပါ",myanmar:"မြန်မာ"},
  km:{suostei:"សួស្តី",khmer:"ខ្មែរ"},
  zh_py:{nihao:"nǐhǎo",xiexie:"xièxie",zhongwen:"zhōngwén",beijing:"běijīng"},
  vi:{xinchao:"xin chào",camon:"cảm ơn",vietnam:"Việt Nam"},
  tl:{kumusta:"ᜃᜓᜋᜓᜐ᜔ᜆ",mabuhay:"ᜋᜊᜓᜑᜌ᜔",tagalog:"ᜆᜄᜎᜓᜄ᜔"},
  es:{espanol:"español",manana:"mañana",nino:"niño",gracias:"gracias",hola:"hola"},
  fr:{francais:"français",bonjour:"bonjour",merci:"merci",cafe:"café",garcon:"garçon"},
  de:{strasse:"Straße",uber:"über",fur:"für",schon:"schön",danke:"danke"},
  pt:{portugues:"português",nao:"não",coracao:"coração",obrigado:"obrigado"},
  it:{citta:"città",perche:"perché",ciao:"ciao",grazie:"grazie"},
  nl:{belgie:"België",idee:"idee",hallo:"hallo"},
  pl:{polski:"polski",dziekuje:"dziękuję",czesc:"cześć",lodz:"Łódź"},
  cs:{cestina:"čeština",dekuji:"děkuji",ahoj:"ahoj"},
  sk:{slovencina:"slovenčina",dakujem:"ďakujem"},
  ro:{romana:"română",multumesc:"mulțumesc",buna:"bună"},
  hu:{magyar:"magyar",koszonom:"köszönöm",szia:"szia"},
  tr:{turkce:"Türkçe",tesekkur:"teşekkür",merhaba:"merhaba",istanbul:"İstanbul"},
  az:{azerbaycan:"Azərbaycan",tesekkur:"təşəkkür",salam:"salam"},
  uz:{ozbek:"Oʻzbek",salom:"salom",rahmat:"rahmat"},
  sv:{svenska:"svenska",hej:"hej",tack:"tack",malmo:"Malmö"},
  no:{norsk:"norsk",hei:"hei",takk:"takk",tromso:"Tromsø"},
  da:{dansk:"dansk",hej:"hej",tak:"tak",kobenhavn:"København"},
  fi:{suomi:"suomi",kiitos:"kiitos",hyvaa:"hyvää"},
  is:{islenska:"íslenska",takk:"takk",hall:"halló"},
  hr:{hrvatski:"hrvatski",hvala:"hvala",bok:"bok"},
  sl:{slovenscina:"slovenščina",hvala:"hvala",zivjo:"živjo"},
  lt:{lietuviu:"lietuvių",aciu:"ačiū",labas:"labas"},
  lv:{latviesu:"latviešu",paldies:"paldies",sveiki:"sveiki"},
  et:{eesti:"eesti",aitah:"aitäh",tere:"tere"},
  ca:{catala:"català",gracies:"gràcies",hola:"hola"},
  gl:{galego:"galego",grazas:"grazas",ola:"ola"},
  eu:{euskara:"euskara",eskerrik:"eskerrik",kaixo:"kaixo"},
  ga:{gaeilge:"Gaeilge",failte:"fáilte",slainte:"sláinte"},
  cy:{cymraeg:"Cymraeg",diolch:"diolch",croeso:"croeso"},
  sq:{shqip:"shqip",faleminderit:"faleminderit",pershendetje:"përshëndetje"},
  mt:{malti:"Malti",grazzi:"grazzi",bonju:"bonġu"},
  id:{terima:"terima",kasih:"kasih",halo:"halo",indonesia:"Indonesia"},
  sw:{jambo:"jambo",asante:"asante",habari:"habari",kiswahili:"Kiswahili"}
};
const _FA_BASE={kh:"خ",gh:"غ",sh:"ش",ch:"چ",zh:"ژ",ph:"ف",th:"ث",aa:"آ",A:"آ",a:"ا",i:"ی",e:"ه",u:"و",o:"و",b:"ب",p:"پ",t:"ت",j:"ج",h:"ح",H:"ه",d:"د",r:"ر",z:"ز",s:"س",S:"ص",f:"ف",q:"ق",k:"ک",g:"گ",l:"ل",m:"م",n:"ن",w:"و",v:"و",y:"ی"};
const _RU_BASE={shch:"щ",zh:"ж",ch:"ч",sh:"ш",kh:"х",ts:"ц",yu:"ю",ya:"я",yo:"ё",ye:"е",a:"а",b:"б",v:"в",w:"в",g:"г",d:"д",e:"е",z:"з",i:"и",j:"й",y:"ы",k:"к",l:"л",m:"м",n:"н",o:"о",p:"п",r:"р",s:"с",t:"т",u:"у",f:"ф",h:"х",c:"ц",q:"к",x:"кс"};
const _WM={
  fa:_FA_BASE,
  ps:Object.assign({},_FA_BASE,{x:"ښ",T:"ټ",D:"ډ",R:"ړ",N:"ڼ",g:"ګ"}),
  sd:Object.assign({},_FA_BASE,{bh:"ڀ",th:"ٿ",dh:"ڌ",gh:"ڳ",ph:"ڦ",j:"ڄ"}),
  ku:Object.assign({},_FA_BASE,{e:"ە",o:"ۆ",u:"و",v:"ڤ",r:"ر",R:"ڕ",l:"ل",L:"ڵ"}),
  ks:Object.assign({},_FA_BASE,{T:"ٹ",D:"ڈ",R:"ڑ",e:"ے"}),
  ug:Object.assign({},_FA_BASE,{a:"ا",e:"ە",o:"و",u:"ۇ",i:"ى",ng:"ڭ"}),
  az_ar:Object.assign({},_FA_BASE,{o:"ۆ",u:"ۇ",e:"ە"}),
  he:{sh:"ש",ch:"ח",kh:"כ",ts:"צ",tz:"צ",th:"ת",ph:"פ",aa:"א",a:"א",b:"ב",v:"ו",g:"ג",d:"ד",h:"ה",w:"ו",u:"ו",o:"ו",z:"ז",t:"ט",T:"ת",y:"י",i:"י",e:"ע",k:"כ",l:"ל",m:"מ",n:"נ",s:"ס",p:"פ",f:"פ",q:"ק",r:"ר"},
  yi:{sh:"ש",kh:"כ",ts:"צ",ey:"יי",oy:"וי",a:"אַ",o:"אָ",e:"ע",i:"י",u:"ו",b:"ב",v:"וו",g:"ג",d:"ד",h:"ה",z:"ז",t:"ט",y:"י",k:"ק",l:"ל",m:"מ",n:"נ",s:"ס",p:"פּ",f:"פֿ",r:"ר"},
  dv:{sh:"ޝ",ch:"ޗ",th:"ތ",dh:"ދ",gn:"ޱ",aa:"ާ",ee:"ީ",oo:"ޫ",a:"ަ",i:"ި",u:"ު",e:"ެ",o:"ޮ",h:"ހ",n:"ނ",r:"ރ",b:"ބ",l:"ލ",k:"ކ",v:"ވ",m:"މ",f:"ފ",t:"ޓ",g:"ގ",s:"ސ",d:"ޑ",z:"ޒ",p:"ޕ",j:"ޖ",y:"ޔ"},
  bo:{kh:"ཁ",gh:"ག",ng:"ང",ch:"ཆ",jh:"ཇ",ny:"ཉ",th:"ཐ",dh:"ད",ph:"ཕ",bh:"བ",ts:"ཙ",dz:"ཛ",sh:"ཤ",zh:"ཞ",k:"ཀ",g:"ག",c:"ཅ",j:"ཇ",t:"ཏ",d:"ད",n:"ན",p:"པ",b:"བ",m:"མ",w:"ཝ",z:"ཟ",y:"ཡ",r:"ར",l:"ལ",s:"ས",h:"ཧ",a:"ཨ",i:"ི",u:"ུ",e:"ེ",o:"ོ"},
  ru:_RU_BASE,
  uk:Object.assign({},_RU_BASE,{ye:"є",yi:"ї",h:"г",g:"ґ",y:"и",i:"і"}),
  sr:Object.assign({},_RU_BASE,{lj:"љ",nj:"њ",dz:"џ",dj:"ђ",j:"ј",y:"ј"}),
  bg:Object.assign({},_RU_BASE,{sht:"щ",y:"ъ"}),
  be:Object.assign({},_RU_BASE,{w:"ў",i:"і",y:"ы"}),
  mk:Object.assign({},_RU_BASE,{lj:"љ",nj:"њ",dz:"џ",kj:"ќ",gj:"ѓ",j:"ј"}),
  kk:Object.assign({},_RU_BASE,{q:"қ",ng:"ң",gh:"ғ",ae:"ә",oe:"ө",ue:"ү"}),
  ky:Object.assign({},_RU_BASE,{ng:"ң",oe:"ө",ue:"ү"}),
  tg:Object.assign({},_RU_BASE,{q:"қ",gh:"ғ",h:"ҳ",j:"ҷ"}),
  mn:Object.assign({},_RU_BASE,{oe:"ө",ue:"ү"}),
  uz_cyrl:Object.assign({},_RU_BASE,{q:"қ",gh:"ғ",h:"ҳ",o:"ў"}),
  tt:Object.assign({},_RU_BASE,{ae:"ә",oe:"ө",ue:"ү",ng:"ң",j:"җ",h:"һ"}),
  ba:Object.assign({},_RU_BASE,{ae:"ә",oe:"ө",ue:"ү",q:"ҡ",gh:"ғ",ng:"ң"}),
  cv:Object.assign({},_RU_BASE,{ae:"ӑ",ye:"ӗ",s:"ҫ",u:"ӳ"}),
  ce:Object.assign({},_RU_BASE,{gh:"гӀ",kh:"кх",q:"къ"}),
  os:Object.assign({},_RU_BASE,{ae:"ӕ",gh:"гъ",kh:"хъ"}),
  el:{th:"θ",ch:"χ",kh:"χ",ps:"ψ",ks:"ξ",ou:"ου",ai:"αι",ei:"ει",oi:"οι",a:"α",b:"β",v:"β",g:"γ",d:"δ",e:"ε",z:"ζ",i:"ι",k:"κ",l:"λ",m:"μ",n:"ν",x:"ξ",o:"ο",p:"π",r:"ρ",s:"σ",t:"τ",u:"υ",y:"υ",f:"φ",h:"η",w:"ω",c:"κ",q:"κ"},
  ka:{gh:"ღ",sh:"შ",ch:"ჩ",ts:"ც",dz:"ძ",kh:"ხ",zh:"ჟ",ph:"ფ",th:"თ",a:"ა",b:"ბ",g:"გ",d:"დ",e:"ე",v:"ვ",w:"ვ",z:"ზ",t:"ტ",i:"ი",k:"კ",l:"ლ",m:"მ",n:"ნ",o:"ო",p:"პ",r:"რ",s:"ს",u:"უ",f:"ფ",q:"ქ",y:"ყ",h:"ჰ",j:"ჯ",c:"ც",x:"ხ"},
  hy:{gh:"ղ",sh:"շ",ch:"չ",ts:"ց",dz:"ձ",kh:"խ",zh:"ժ",ev:"և",ph:"փ",th:"թ",a:"ա",b:"բ",g:"գ",d:"դ",e:"ե",z:"զ",i:"ի",l:"լ",k:"կ",h:"հ",m:"մ",y:"յ",n:"ն",o:"ո",p:"պ",j:"ջ",r:"ր",s:"ս",v:"վ",w:"վ",t:"տ",u:"ու",f:"ֆ",q:"ք",c:"ծ",x:"խ"},
  th:{kh:"ข",ch:"ช",ph:"พ",th:"ท",ng:"ง",ai:"ไ",ao:"เา",aa:"า",ee:"ี",ii:"ี",uu:"ู",oo:"ู",a:"ะ",i:"ิ",u:"ุ",e:"เ",o:"โ",k:"ก",g:"ก",c:"จ",j:"จ",d:"ด",t:"ต",b:"บ",p:"ป",f:"ฟ",m:"ม",y:"ย",r:"ร",l:"ล",w:"ว",v:"ว",s:"ส",h:"ห",n:"น",q:"ก",x:"ซ",z:"ซ"},
  lo:{kh:"ຂ",ch:"ຊ",ph:"ພ",th:"ທ",ng:"ງ",ai:"ໄ",aa:"າ",ee:"ີ",ii:"ີ",uu:"ູ",oo:"ູ",a:"ະ",i:"ິ",u:"ຸ",e:"ເ",o:"ໂ",k:"ກ",g:"ກ",c:"ຈ",j:"ຈ",d:"ດ",t:"ຕ",b:"ບ",p:"ປ",f:"ຟ",m:"ມ",y:"ຍ",r:"ຣ",l:"ລ",w:"ວ",v:"ວ",s:"ສ",h:"ຫ",n:"ນ",q:"ກ",x:"ຊ",z:"ຊ"},
  my:{kh:"ခ",gh:"ဃ",ng:"င",ch:"ဆ",ny:"ည",th:"ထ",dh:"ဓ",ph:"ဖ",bh:"ဘ",sh:"ရှ",aa:"ာ",ee:"ီ",ii:"ီ",uu:"ူ",oo:"ူ",a:"အ",i:"ိ",u:"ု",e:"ေ",o:"ော",k:"က",g:"ဂ",c:"စ",j:"ဇ",t:"တ",d:"ဒ",n:"န",p:"ပ",b:"ဗ",m:"မ",y:"ယ",r:"ရ",l:"လ",w:"ဝ",v:"ဝ",s:"သ",h:"ဟ",q:"က",f:"ဖ",x:"ဇ",z:"ဇ"},
  km:{kh:"ខ",gh:"ឃ",ng:"ង",ch:"ឆ",ny:"ញ",th:"ថ",dh:"ធ",ph:"ផ",bh:"ភ",aa:"ា",ee:"ី",ii:"ី",uu:"ូ",oo:"ូ",a:"អ",i:"ិ",u:"ុ",e:"េ",o:"ោ",k:"ក",g:"គ",c:"ច",j:"ជ",t:"ត",d:"ទ",n:"ន",p:"ប",b:"ព",m:"ម",y:"យ",r:"រ",l:"ល",w:"វ",v:"វ",s:"ស",h:"ហ",q:"ក",f:"ផ",x:"ស",z:"ស"},
  tl:{ng:"ᜅ",ka:"ᜃ",ki:"ᜃᜒ",ku:"ᜃᜓ",ga:"ᜄ",gi:"ᜄᜒ",gu:"ᜄᜓ",ta:"ᜆ",ti:"ᜆᜒ",tu:"ᜆᜓ",da:"ᜇ",di:"ᜇᜒ",du:"ᜇᜓ",na:"ᜈ",ni:"ᜈᜒ",nu:"ᜈᜓ",pa:"ᜉ",pi:"ᜉᜒ",pu:"ᜉᜓ",ba:"ᜊ",bi:"ᜊᜒ",bu:"ᜊᜓ",ma:"ᜋ",mi:"ᜋᜒ",mu:"ᜋᜓ",ya:"ᜌ",ra:"ᜇ",la:"ᜎ",li:"ᜎᜒ",lu:"ᜎᜓ",wa:"ᜏ",sa:"ᜐ",si:"ᜐᜒ",su:"ᜐᜓ",ha:"ᜑ",a:"ᜀ",i:"ᜁ",e:"ᜁ",u:"ᜂ",o:"ᜂ",k:"ᜃ᜔",g:"ᜄ᜔",t:"ᜆ᜔",d:"ᜇ᜔",n:"ᜈ᜔",p:"ᜉ᜔",b:"ᜊ᜔",m:"ᜋ᜔",y:"ᜌ᜔",r:"ᜇ᜔",l:"ᜎ᜔",w:"ᜏ᜔",s:"ᜐ᜔",h:"ᜑ᜔"},
  am:{ha:"ሀ",hu:"ሁ",hi:"ሂ",he:"ሄ",ho:"ሆ",la:"ለ",lu:"ሉ",li:"ሊ",le:"ሌ",lo:"ሎ",ma:"መ",mu:"ሙ",mi:"ሚ",me:"ሜ",mo:"ሞ",sa:"ሰ",su:"ሱ",si:"ሲ",se:"ሴ",so:"ሶ",ra:"ረ",ru:"ሩ",ri:"ሪ",re:"ሬ",ro:"ሮ",ba:"በ",bu:"ቡ",bi:"ቢ",be:"ቤ",bo:"ቦ",ta:"ተ",tu:"ቱ",ti:"ቲ",te:"ቴ",to:"ቶ",na:"ነ",nu:"ኑ",ni:"ኒ",ne:"ኔ",no:"ኖ",ka:"ከ",ku:"ኩ",ki:"ኪ",ke:"ኬ",ko:"ኮ",wa:"ወ",za:"ዘ",ya:"የ",da:"ደ",ga:"ገ",pa:"ፐ",a:"አ",u:"ኡ",i:"ኢ",e:"ኤ",o:"ኦ",h:"ህ",l:"ል",m:"ም",s:"ስ",r:"ር",b:"ብ",t:"ት",n:"ን",k:"ክ",d:"ድ",g:"ግ",w:"ው",z:"ዝ",y:"ይ",p:"ፕ",f:"ፍ"},
  chr:{ga:"Ꭶ",ka:"Ꭷ",ge:"Ꭸ",gi:"Ꭹ",go:"Ꭺ",gu:"Ꭻ",ha:"Ꭽ",he:"Ꭾ",hi:"Ꭿ",ho:"Ꮀ",hu:"Ꮁ",la:"Ꮃ",le:"Ꮄ",li:"Ꮅ",lo:"Ꮆ",lu:"Ꮇ",ma:"Ꮉ",me:"Ꮊ",mi:"Ꮋ",mo:"Ꮌ",mu:"Ꮍ",na:"Ꮎ",ne:"Ꮑ",ni:"Ꮒ",no:"Ꮓ",nu:"Ꮔ",sa:"Ꮜ",se:"Ꮞ",si:"Ꮟ",so:"Ꮠ",su:"Ꮡ",da:"Ꮣ",ta:"Ꮤ",de:"Ꮥ",te:"Ꮦ",di:"Ꮧ",ti:"Ꮨ",do:"Ꮩ",du:"Ꮪ",wa:"Ꮹ",we:"Ꮺ",wi:"Ꮻ",wo:"Ꮼ",wu:"Ꮽ",ya:"Ꮿ",ye:"Ᏸ",yi:"Ᏹ",yo:"Ᏺ",yu:"Ᏻ",a:"Ꭰ",e:"Ꭱ",i:"Ꭲ",o:"Ꭳ",u:"Ꭴ",s:"Ꮝ"},
  zh_py:{a1:"ā",a2:"á",a3:"ǎ",a4:"à",e1:"ē",e2:"é",e3:"ě",e4:"è",i1:"ī",i2:"í",i3:"ǐ",i4:"ì",o1:"ō",o2:"ó",o3:"ǒ",o4:"ò",u1:"ū",u2:"ú",u3:"ǔ",u4:"ù",v1:"ǖ",v2:"ǘ",v3:"ǚ",v4:"ǜ"},
  vi:{aw:"ă",aa:"â",dd:"đ",ee:"ê",oo:"ô",ow:"ơ",uw:"ư",af:"à",as:"á",ar:"ả",ax:"ã",aj:"ạ",ef:"è",es:"é",er:"ẻ",ex:"ẽ",ej:"ẹ",if:"ì",is:"í",ir:"ỉ",ix:"ĩ",ij:"ị",of:"ò",os:"ó",or:"ỏ",ox:"õ",oj:"ọ",uf:"ù",us:"ú",ur:"ủ",ux:"ũ",uj:"ụ"}
};
_WM.ti=_WM.am;
// Latin-extended diacritic phonetic rules (compact, covers all 33 Latin-extended languages)
const _LATIN_EXT={
  es:{ny:"ñ",a1:"á",e1:"é",i1:"í",o1:"ó",u1:"ú",u2:"ü"},
  fr:{c1:"ç",e1:"é",e2:"è",e3:"ê",a2:"à",a3:"â",u2:"ù",u3:"û",o3:"ô",i3:"î",oe:"œ"},
  de:{ae:"ä",oe:"ö",ue:"ü",ss:"ß"},
  pt:{a1:"á",a2:"à",a3:"â",a4:"ã",e1:"é",e3:"ê",i1:"í",o1:"ó",o3:"ô",o4:"õ",u1:"ú",c1:"ç"},
  it:{a2:"à",e2:"è",e1:"é",i2:"ì",o2:"ò",u2:"ù"},
  nl:{e2:"ë",i2:"ï",o2:"ö",u2:"ü"},
  pl:{a1:"ą",c1:"ć",e1:"ę",l1:"ł",n1:"ń",o1:"ó",s1:"ś",z1:"ź",z2:"ż"},
  cs:{a1:"á",c1:"č",d1:"ď",e1:"é",e2:"ě",i1:"í",n1:"ň",o1:"ó",r1:"ř",s1:"š",t1:"ť",u1:"ú",u2:"ů",y1:"ý",z1:"ž"},
  sk:{a1:"á",a2:"ä",c1:"č",d1:"ď",e1:"é",i1:"í",l1:"ĺ",l2:"ľ",n1:"ň",o1:"ó",o2:"ô",r1:"ŕ",s1:"š",t1:"ť",u1:"ú",y1:"ý",z1:"ž"},
  ro:{a1:"ă",a2:"â",i2:"î",s1:"ș",t1:"ț"},
  hu:{a1:"á",e1:"é",i1:"í",o1:"ó",o2:"ö",o3:"ő",u1:"ú",u2:"ü",u3:"ű"},
  tr:{c1:"ç",g1:"ğ",i1:"ı",o2:"ö",s1:"ş",u2:"ü"},
  az:{c1:"ç",e2:"ə",g1:"ğ",i1:"ı",o2:"ö",s1:"ş",u2:"ü"},
  uz:{o1:"oʻ",g1:"gʻ"},
  sv:{aa:"å",ae:"ä",oe:"ö"},
  no:{ae:"æ",oe:"ø",aa:"å"},
  da:{ae:"æ",oe:"ø",aa:"å"},
  fi:{ae:"ä",oe:"ö",aa:"å"},
  is:{th:"þ",dh:"ð",ae:"æ",oe:"ö",a1:"á",e1:"é",i1:"í",o1:"ó",u1:"ú",y1:"ý"},
  hr:{c1:"č",c2:"ć",dj:"đ",s1:"š",z1:"ž"},
  sl:{c1:"č",s1:"š",z1:"ž"},
  lt:{a1:"ą",c1:"č",e1:"ę",e2:"ė",i1:"į",s1:"š",u1:"ų",u2:"ū",z1:"ž"},
  lv:{a1:"ā",c1:"č",e1:"ē",g1:"ģ",i1:"ī",k1:"ķ",l1:"ļ",n1:"ņ",s1:"š",u1:"ū",z1:"ž"},
  et:{ae:"ä",oe:"ö",o2:"õ",ue:"ü",s1:"š",z1:"ž"},
  ca:{a2:"à",c1:"ç",e2:"è",e1:"é",i1:"í",i2:"ï",o2:"ò",o1:"ó",u1:"ú",u2:"ü"},
  gl:{ny:"ñ",a1:"á",e1:"é",i1:"í",o1:"ó",u1:"ú"},
  eu:{ny:"ñ"},
  ga:{a1:"á",e1:"é",i1:"í",o1:"ó",u1:"ú"},
  cy:{a3:"â",e3:"ê",i3:"î",o3:"ô",u3:"û",w3:"ŵ",y3:"ŷ"},
  sq:{c1:"ç",e2:"ë"},
  mt:{c1:"ċ",g1:"ġ",h1:"ħ",z1:"ż"},
  id:{},
  sw:{}
};
const _SI_V={aa:"ආ",A:"ආ",a:"අ",ii:"ඊ",ee:"ඊ",I:"ඊ",i:"ඉ",uu:"ඌ",oo:"ඌ",U:"ඌ",u:"උ",ru:"ඍ",R:"ඍ",E:"ඒ",e:"එ",ai:"ඓ",O:"ඕ",o:"ඔ",au:"ඖ",ou:"ඖ"};
const _SI_M={aa:"ා",A:"ා",a:"",ii:"ී",ee:"ී",I:"ී",i:"ි",uu:"ූ",oo:"ූ",U:"ූ",u:"ු",ru:"ෘ",R:"ෘ",E:"ේ",e:"ෙ",ai:"ෛ",O:"ෝ",o:"ො",au:"ෞ",ou:"ෞ"};
const _SI_C={kh:"ඛ",gh:"ඝ",ng:"ඞ",chh:"ඡ",ch:"ච",jh:"ඣ",Th:"ඨ",Dh:"ඪ",th:"ථ",dh:"ධ",ph:"ඵ",bh:"භ",sh:"ශ",Sh:"ෂ",k:"ක",g:"ග",c:"ච",j:"ජ",T:"ට",D:"ඩ",N:"ණ",t:"ත",d:"ද",n:"න",p:"ප",f:"ෆ",b:"බ",m:"ම",y:"ය",r:"ර",l:"ල",L:"ළ",v:"ව",w:"ව",s:"ස",h:"හ",z:"ජ",q:"ක",x:"ක"};
const _SI_VK=Object.keys(_SI_V).sort((a,b)=>b.length-a.length),_SI_CK=Object.keys(_SI_C).sort((a,b)=>b.length-a.length);
function _trSinhala(word){
  const lw=String(word||"").toLowerCase();
  if(_WD.si&&Object.prototype.hasOwnProperty.call(_WD.si,lw))return _WD.si[lw];
  let out="",i=0,lastC=!1;
  while(i<word.length){
    if(word[i]==="M"){out+="ං";lastC=!1;i++;continue}
    if(word[i]==="H"){out+="ඃ";lastC=!1;i++;continue}
    const ck=w(word,i,_SI_CK),vk=w(word,i,_SI_VK);
    if(ck&&(!vk||ck.length>=vk.length)){if(lastC)out+="\u0DCA";out+=_SI_C[ck];lastC=!0;i+=ck.length}
    else if(vk){out+=lastC?_SI_M[vk]:_SI_V[vk];lastC=!1;i+=vk.length}
    else{out+=word[i];lastC=!1;i++}
  }
  return out;
}
const _JA_MAP={
  kya:"きゃ",kyu:"きゅ",kyo:"きょ",sha:"しゃ",shu:"しゅ",sho:"しょ",cha:"ちゃ",chu:"ちゅ",cho:"ちょ",
  nya:"にゃ",nyu:"にゅ",nyo:"にょ",hya:"ひゃ",hyu:"ひゅ",hyo:"ひょ",mya:"みゃ",myu:"みゅ",myo:"みょ",
  rya:"りゃ",ryu:"りゅ",ryo:"りょ",gya:"ぎゃ",gyu:"ぎゅ",gyo:"ぎょ",ja:"じゃ",ju:"じゅ",jo:"じょ",
  bya:"びゃ",byu:"びゅ",byo:"びょ",pya:"ぴゃ",pyu:"ぴゅ",pyo:"ぴょ",
  shi:"し",chi:"ち",tsu:"つ",fu:"ふ",
  ka:"か",ki:"き",ku:"く",ke:"け",ko:"こ",sa:"さ",su:"す",se:"せ",so:"そ",
  ta:"た",ti:"ち",tu:"つ",te:"て",to:"と",na:"な",ni:"に",nu:"ぬ",ne:"ね",no:"の",
  ha:"は",hi:"ひ",hu:"ふ",he:"へ",ho:"ほ",ma:"ま",mi:"み",mu:"む",me:"め",mo:"も",
  ya:"や",yu:"ゆ",yo:"よ",ra:"ら",ri:"り",ru:"る",re:"れ",ro:"ろ",wa:"わ",wo:"を",
  ga:"が",gi:"ぎ",gu:"ぐ",ge:"げ",go:"ご",za:"ざ",zi:"じ",ji:"じ",zu:"ず",ze:"ぜ",zo:"ぞ",
  da:"だ",di:"ぢ",du:"づ",de:"で",do:"ど",ba:"ば",bi:"び",bu:"ぶ",be:"べ",bo:"ぼ",
  pa:"ぱ",pi:"ぴ",pu:"ぷ",pe:"ぺ",po:"ぽ",a:"あ",i:"い",u:"う",e:"え",o:"お",nn:"ん",
  aa:"ああ",ee:"ええ",ii:"いい",oo:"おお",uu:"うう"
};
const _JA_K=Object.keys(_JA_MAP).sort((a,b)=>b.length-a.length);
function _hiraToKata(s){return String(s).replace(/[\u3041-\u3096]/g,ch=>String.fromCharCode(ch.charCodeAt(0)+0x60))}
function _kataToHira(s){return String(s).replace(/[\u30A1-\u30F6]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0x60))}
function _trJapanese(word,isKata){
  let lw=String(word||"").toLowerCase();
  const dict=isKata?_WD.ja_kata:_WD.ja;
  if(dict&&Object.prototype.hasOwnProperty.call(dict,lw))return dict[lw];
  lw=lw.replace(/l/g,"r").replace(/v/g,"b").replace(/q/g,"k").replace(/c(?!h)/g,"k");
  let out="",i=0;
  while(i<lw.length){
    if(lw[i]==="n"&&(i===lw.length-1||!"aeiouy".includes(lw[i+1]))){out+="ん";i++;continue}
    if(i+1<lw.length&&lw[i]===lw[i+1]&&"bcdfghjklmpqrstvwxz".includes(lw[i])){out+="っ";i++;continue}
    const k=w(lw,i,_JA_K);
    if(k){out+=_JA_MAP[k];i+=k.length}else{out+=lw[i];i++}
  }
  return isKata?_hiraToKata(out):out;
}
const _KO_L=["g","kk","n","d","tt","r","m","b","pp","s","ss","","j","jj","ch","k","t","p","h"];
const _KO_V=["a","ae","ya","yae","eo","e","yeo","ye","o","wa","wae","oe","yo","u","wo","we","wi","yu","eu","ui","i"];
const _KO_T=["","k","kk","ks","n","nj","nh","d","l","lg","lm","lb","ls","lt","lp","lh","m","p","ps","s","ss","ng","j","ch","k","t","p","h"];
const _KO_LM={kk:1,tt:4,pp:8,ss:10,jj:13,ch:14,g:0,n:2,d:3,r:5,l:5,m:6,b:7,s:9,j:12,k:15,t:16,p:17,h:18};
const _KO_VM={yae:3,yeo:6,wae:10,ae:1,ya:2,eo:4,ye:7,wa:9,oe:11,yo:12,wo:14,we:15,wi:16,yu:17,eu:18,ui:19,a:0,e:5,o:8,u:13,i:20};
const _KO_TM={ng:21,kk:2,ss:20,ch:23,k:1,g:1,n:4,d:7,t:25,l:8,r:8,m:16,p:17,b:17,s:19,j:22,h:27};
const _KO_LK=Object.keys(_KO_LM).sort((a,b)=>b.length-a.length),_KO_VK=Object.keys(_KO_VM).sort((a,b)=>b.length-a.length),_KO_TK=Object.keys(_KO_TM).sort((a,b)=>b.length-a.length);
function _trKorean(word){
  const lw=String(word||"").toLowerCase();
  if(Object.prototype.hasOwnProperty.call(_WD.ko,lw))return _WD.ko[lw];
  let out="",i=0;
  while(i<lw.length){
    let L=11,lk=w(lw,i,_KO_LK),vk=w(lw,i,_KO_VK);
    if(vk){L=11}else if(lk){L=_KO_LM[lk];i+=lk.length;vk=w(lw,i,_KO_VK)}
    if(!vk){out+=lk||lw[i];if(!lk)i++;continue}
    const V=_KO_VM[vk];i+=vk.length;
    let T=0;const tk=w(lw,i,_KO_TK);
    if(tk){
      const after=i+tk.length;
      if(after>=lw.length||!w(lw,after,_KO_VK)){
        if("ng"===tk||after>=lw.length||!w(lw,i,_KO_LK)||!w(lw,i+tk.length,_KO_VK)){
          T=_KO_TM[tk];i+=tk.length;
        }
      }
    }
    out+=String.fromCharCode(0xAC00+(L*21+V)*28+T);
  }
  return out;
}
function _trWorld(word,lang){
  if(!word)return"";
  if("si"===lang)return _trSinhala(word);
  if("ja"===lang)return _trJapanese(word,!1);
  if("ja_kata"===lang)return _trJapanese(word,!0);
  if("ko"===lang)return _trKorean(word);
  const lw=String(word).toLowerCase();
  if(_WD[lang]&&Object.prototype.hasOwnProperty.call(_WD[lang],lw))return _WD[lang][lw];
  const mp=_WM[lang]||_LATIN_EXT[lang];
  if(!mp)return word;
  const ks=Object.keys(mp).sort((a,b)=>b.length-a.length);
  if(!ks.length)return word;
  let out="",i=0;
  while(i<word.length){
    const k=w(word,i,ks)||w(lw,i,ks);
    if(k){out+=mp[k];i+=k.length}else{out+=word[i];i++}
  }
  return out;
}

// === UNIVERSAL INTER-LANGUAGE / CROSS-SCRIPT CONVERSION ENGINE (100 LANGUAGES) ===
const _TA_FOLD={22:21,23:21,24:21,27:26,29:28,32:31,33:31,34:31,37:36,38:36,39:36,43:42,44:42,45:42};
const _OFF_V={5:"a",6:"aa",7:"i",8:"ee",9:"u",10:"oo",11:"ru",12:"l",14:"e",15:"E",16:"ai",18:"o",19:"O",20:"au",96:"RR"};
const _OFF_M={62:"aa",63:"i",64:"ee",65:"u",66:"oo",67:"ru",68:"RR",70:"e",71:"E",72:"ai",74:"o",75:"O",76:"au"};
const _OFF_C={21:"k",22:"kh",23:"g",24:"gh",25:"ng",26:"ch",27:"chh",28:"j",29:"jh",30:"ny",31:"T",32:"Th",33:"D",34:"Dh",35:"N",36:"t",37:"th",38:"d",39:"dh",40:"n",41:"n",42:"p",43:"ph",44:"b",45:"bh",46:"m",47:"y",48:"r",49:"rr",50:"l",51:"L",52:"zh",53:"v",54:"sh",55:"Sh",56:"s",57:"h",112:"r",113:"v"};
function _detectScript(text){
  if(!text)return"en";
  const c={};
  for(const ch of String(text)){
    const cp=ch.codePointAt(0);
    if(cp>=0x0C00&&cp<=0x0C7F)c.te=(c.te||0)+1;
    else if(cp>=0x0900&&cp<=0x097F)c.hi=(c.hi||0)+1;
    else if(cp>=0x0B80&&cp<=0x0BFF)c.ta=(c.ta||0)+1;
    else if(cp>=0x0C80&&cp<=0x0CFF)c.kn=(c.kn||0)+1;
    else if(cp>=0x0D00&&cp<=0x0D7F)c.ml=(c.ml||0)+1;
    else if(cp>=0x0980&&cp<=0x09FF){if(cp===0x09F0||cp===0x09F1)c.as=(c.as||0)+2;else c.bn=(c.bn||0)+1}
    else if(cp>=0x0A80&&cp<=0x0AFF)c.gu=(c.gu||0)+1;
    else if(cp>=0x0B00&&cp<=0x0B7F)c.or=(c.or||0)+1;
    else if(cp>=0x0A00&&cp<=0x0A7F)c.pa=(c.pa||0)+1;
    else if(cp>=0x0D80&&cp<=0x0DFF)c.si=(c.si||0)+1;
    else if(cp>=0x0780&&cp<=0x07BF)c.dv=(c.dv||0)+1;
    else if(cp>=0x0F00&&cp<=0x0FFF)c.bo=(c.bo||0)+1;
    else if(cp>=0x0600&&cp<=0x06FF){if("ٹڈڑںےھ".includes(ch))c.ur=(c.ur||0)+2;else if("ښټډړڼ".includes(ch))c.ps=(c.ps||0)+2;else if("پچژگ".includes(ch))c.fa=(c.fa||0)+2;else c.ar=(c.ar||0)+1}
    else if(cp>=0x0590&&cp<=0x05FF)c.he=(c.he||0)+1;
    else if(cp>=0x0400&&cp<=0x04FF){if("іїєґІЇЄҐ".includes(ch))c.uk=(c.uk||0)+2;else if("ђјљњћџЂЈЉЊЋЏ".includes(ch))c.sr=(c.sr||0)+2;else if("қңғәөү".includes(ch))c.kk=(c.kk||0)+2;else c.ru=(c.ru||0)+1}
    else if(cp>=0x0370&&cp<=0x03FF)c.el=(c.el||0)+1;
    else if(cp>=0x10A0&&cp<=0x10FF)c.ka=(c.ka||0)+1;
    else if(cp>=0x0530&&cp<=0x058F)c.hy=(c.hy||0)+1;
    else if(cp>=0x1200&&cp<=0x137F)c.am=(c.am||0)+1;
    else if(cp>=0x13A0&&cp<=0x13FF)c.chr=(c.chr||0)+1;
    else if(cp>=0x3040&&cp<=0x309F)c.ja=(c.ja||0)+1;
    else if(cp>=0x30A0&&cp<=0x30FF)c.ja_kata=(c.ja_kata||0)+1;
    else if((cp>=0xAC00&&cp<=0xD7A3)||(cp>=0x1100&&cp<=0x11FF))c.ko=(c.ko||0)+1;
    else if(cp>=0x0E00&&cp<=0x0E7F)c.th=(c.th||0)+1;
    else if(cp>=0x0E80&&cp<=0x0EFF)c.lo=(c.lo||0)+1;
    else if(cp>=0x1000&&cp<=0x109F)c.my=(c.my||0)+1;
    else if(cp>=0x1780&&cp<=0x17FF)c.km=(c.km||0)+1;
    else if(cp>=0x1700&&cp<=0x171F)c.tl=(c.tl||0)+1;
    else if((cp>=65&&cp<=90)||(cp>=97&&cp<=122))c.en=(c.en||0)+1;
  }
  let best="en",mx=0;
  for(const k of Object.keys(c))if(c[k]>mx){mx=c[k];best=k}
  return best;
}
function _indicToIndic(text,fromCode,toCode){
  const fb=_IB[fromCode],tb=_IB[toCode];
  if(!fb||!tb)return text;
  if(fb===tb&&fromCode===toCode)return text;
  const toNorth=d.has(toCode),chars=Array.from(String(text));
  let out="";
  for(let idx=0;idx<chars.length;idx++){
    const ch=chars[idx],cp=ch.codePointAt(0);
    if(cp<fb||cp>fb+0x7F){out+=ch;continue}
    let off=cp-fb;
    if(fb===0x0980&&off===112)off=48;
    if(fb===0x0980&&off===113)off=53;
    if(off>=102&&off<=111){out+=String.fromCodePoint(tb+off);continue}
    if(off===100||off===101){out+=String.fromCodePoint(0x0900+off);continue}
    if(toNorth){if(off===14)off=15;else if(off===18)off=19;else if(off===70)off=71;else if(off===74)off=75}
    if("ta"===toCode){
      if(off===2){out+=h(tb,46)+h(tb,77);continue}
      if(off===11){out+=h(tb,48)+h(tb,63);continue}
      if(off===67){out+=h(tb,77)+h(tb,48)+h(tb,63);continue}
      if(off===96){out+=h(tb,48)+h(tb,64);continue}
      if(off===68){out+=h(tb,77)+h(tb,48)+h(tb,64);continue}
      if(Object.prototype.hasOwnProperty.call(_TA_FOLD,off))off=_TA_FOLD[off];
    }
    if("pa"===toCode){
      if(off===11){out+=h(tb,48)+h(tb,63);continue}
      if(off===67){out+=h(tb,77)+h(tb,48)+h(tb,63);continue}
      if(off===96){out+=h(tb,48)+h(tb,64);continue}
      if(off===68){out+=h(tb,77)+h(tb,48)+h(tb,64);continue}
      if(off===55)off=54;
      if(off===52)off=51;
      if(off===49)off=48;
      if(off===41)off=40;
    }
    if("bn"===toCode||"mni"===toCode){
      if(off===53)off=44;
      if(off===51||off===52)off=50;
      if(off===49)off=48;
      if(off===41)off=40;
    }
    if("as"===toCode){
      if(off===48||off===49)off=112;
      else if(off===53)off=113;
      else if(off===51||off===52)off=50;
      else if(off===41)off=40;
    }
    if(toNorth&&off===52)off=50;
    if(toNorth&&off===49&&"as"!==toCode)off=48;
    if(toNorth&&off===41)off=40;
    if("gu"===toCode&&off===52)off=51;
    if("or"===toCode&&off===52)off=51;
    if("te"===toCode||"kn"===toCode||"tcy"===toCode){if(off===52)off=51;if(off===41)off=40}
    out+=String.fromCodePoint(tb+off);
  }
  return out;
}
function _buildRevMap(mp){
  const r={};
  Object.keys(mp).forEach(k=>{const v=mp[k];if(v&&!r[v])r[v]=k});
  return r;
}
const _REV_WM={};
Object.keys(_WM).forEach(k=>{_REV_WM[k]=_buildRevMap(_WM[k])});
_REV_WM.ur=_buildRevMap(c);_REV_WM.ar=_buildRevMap(m);
const _REV_JA=_buildRevMap(_JA_MAP);_REV_JA["ん"]="n";_REV_JA["っ"]="";
const _REV_SI_V=_buildRevMap(_SI_V),_REV_SI_M=_buildRevMap(_SI_M),_REV_SI_C=_buildRevMap(_SI_C);
function _toRoman(text,fromCode){
  if(!text)return"";
  const src=("auto"===fromCode||!fromCode)?_detectScript(text):fromCode;
  if("en"===src)return String(text);
  if(_LATIN_EXT[src])return String(text).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ß/g,"ss").replace(/ł/g,"l").replace(/đ/g,"d").replace(/ø/g,"o").replace(/æ/g,"ae").replace(/þ/g,"th").replace(/ð/g,"dh");
  if("anu"===src)return _toRoman(V(text,"te"),"te");
  if("anu_apple"===src)return _toRoman(q(text,"te"),"te");
  if("anu_roma"===src)return _toRoman(z(text,"te"),"te");
  if(_IB[src]){
    const base=_IB[src],chars=Array.from(String(text));
    let out="";
    for(let i=0;i<chars.length;i++){
      const cp=chars[i].codePointAt(0);
      if(cp<base||cp>base+0x7F){out+=chars[i];continue}
      const off=cp-base;
      if(off>=102&&off<=111){out+=String(off-102);continue}
      if(off===2){out+="m";continue}
      if(off===3){out+="h";continue}
      if(off===1){out+="n";continue}
      if(_OFF_V[off]){out+=_OFF_V[off];continue}
      if(_OFF_C[off]){
        out+=_OFF_C[off];
        const nxt=chars[i+1]?chars[i+1].codePointAt(0)-base:-1;
        if(nxt===77){i++}
        else if(_OFF_M[nxt]){out+=_OFF_M[nxt];i++}
        else{out+="a"}
        continue;
      }
      if(_OFF_M[off]){out+=_OFF_M[off];continue}
      if(off===77)continue;
      out+=chars[i];
    }
    return out;
  }
  if("si"===src){
    const chars=Array.from(String(text));let out="";
    for(let i=0;i<chars.length;i++){
      const ch=chars[i];
      if(ch==="ං"){out+="m";continue}
      if(ch==="ඃ"){out+="h";continue}
      if(_REV_SI_C[ch]){
        out+=_REV_SI_C[ch];
        const nxt=chars[i+1]||"";
        if(nxt==="\u0DCA"){i++}
        else if(_REV_SI_M[nxt]){out+=_REV_SI_M[nxt];i++}
        else{out+="a"}
      }else if(_REV_SI_V[ch]){out+=_REV_SI_V[ch]}
      else if(ch!=="\u0DCA"){out+=ch}
    }
    return out;
  }
  if("ko"===src){
    let out="";
    for(const ch of String(text)){
      const cp=ch.codePointAt(0);
      if(cp>=0xAC00&&cp<=0xD7A3){
        const idx=cp-0xAC00,L=Math.floor(idx/588),V=Math.floor((idx%588)/28),T=idx%28;
        out+=_KO_L[L]+_KO_V[V]+_KO_T[T];
      }else out+=ch;
    }
    return out;
  }
  if("ja"===src||"ja_kata"===src){
    const norm="ja_kata"===src?_kataToHira(text):String(text);
    const chars=Array.from(norm);let out="";
    for(let i=0;i<chars.length;i++){
      const pair=chars[i]+(chars[i+1]||"");
      if(_REV_JA[pair]){out+=_REV_JA[pair];i++}
      else if(chars[i]==="っ"&&chars[i+1]&&_REV_JA[chars[i+1]]){out+=_REV_JA[chars[i+1]][0]}
      else if(_REV_JA[chars[i]]){out+=_REV_JA[chars[i]]}
      else out+=chars[i];
    }
    return out;
  }
  const rm=_REV_WM[src];
  if(!rm)return String(text);
  let out="";
  for(const ch of String(text)){out+=rm[ch]||ch}
  return out;
}
function _convertScript(text,fromCode,toCode){
  if(!text)return"";
  const src=(!fromCode||"auto"===fromCode)?_detectScript(text):fromCode;
  const dst=toCode||K.lang||"te";
  if(src===dst&&"auto"!==fromCode)return String(text);
  if("en"===dst)return _toRoman(text,src);
  if("ja"===src&&"ja_kata"===dst)return _hiraToKata(text);
  if("ja_kata"===src&&"ja"===dst)return _kataToHira(text);
  if("anu"===src){const teUni=V(text,"te");return"te"===dst?teUni:_convertScript(teUni,"te",dst)}
  if("anu_apple"===src){const teUni=q(text,"te");return"te"===dst?teUni:_convertScript(teUni,"te",dst)}
  if("anu_roma"===src){const teUni=z(text,"te");return"te"===dst?teUni:_convertScript(teUni,"te",dst)}
  if("anu"===dst){const teUni="te"===src?String(text):_convertScript(text,src,"te");return H(teUni)}
  if("en"===src)return Q(text,dst,"phonetic");
  if(_IB[src]&&_IB[dst])return _indicToIndic(text,src,dst);
  const rom=_toRoman(text,src);
  return Q(rom,dst,"phonetic");
}
function _buildOptGroups(list){
  const g={},order=[];
  list.forEach(item=>{const k=item.grp||"Other";if(!g[k]){g[k]=[];order.push(k)}g[k].push(item)});
  return order.map(k=>'<optgroup label="'+k+' ('+g[k].length+')">'+g[k].map(e=>'<option value="'+e.code+'">'+e.name+'</option>').join("")+'</optgroup>').join("");
}

function Q(e,t,n){if(!e)return"";const a=t||K.lang||"te",o=n||K.mode||"phonetic1";if("off"===o)return e;if("anu"===o){const t=K.anuLayout||"anu7";return"apple"===t?q(e,a):"roma"===t?z(e,a):V(e,a)}return"anu-apple"===o||"anu_apple"===o?q(e,a):"anu-roma"===o||"anu_roma"===o?z(e,a):"phonetic2"===o?String(e).replace(/[A-Za-z~]+/g,(e=>function(e,t){return e?t&&"te"!==t?E(e,t):/[a-z]f[a-z~]/.test(e)||/[a-z][QWRTYUIOP]/.test(e)?V(e,"te"):E(e,"te"):""}(e,a))):String(e).replace(/[A-Za-z0-9]+/g,(e=>"ur"===a||"ar"===a?function(e,t){const n=u[t]&&u[t][e.toLowerCase()];if(n)return n;const a="ar"===t?m:c,o=Object.keys(a).sort(((e,t)=>t.length-e.length));let s="",i=0;for(;i<e.length;){const t=w(e,i,o);t?(s+=a[t],i+=t.length):(s+=e[i],i++)}return s}(e,a):_IB[a]?E(e,a):_trWorld(e,a)))}const K={mode:"off",lang:"te",buffer:"",lastOutput:"",lastTarget:null};try{const t=JSON.parse(localStorage.getItem(e)||"{}");"phonetic"!==t.mode&&"phonetic1"!==t.mode&&"phonetic2"!==t.mode&&"anu"!==t.mode&&"anu_apple"!==t.mode&&"anu_roma"!==t.mode&&"off"!==t.mode||(K.mode=t.mode),t.lang&&a[t.lang]&&(K.lang=t.lang)}catch(e){}function Z(){try{localStorage.setItem(e,JSON.stringify({mode:K.mode,lang:K.lang}))}catch(e){}}function X(e){if(!e||e.disabled||e.readOnly)return!1;if("sdsImeModeSelect"===e.id||"sdsImeLangSelect"===e.id||"sdsImeTryInput"===e.id||"sdsImeConvFrom"===e.id||"sdsImeConvTo"===e.id||"sdsImeConvInput"===e.id)return!1;if(e.getAttribute&&"true"===e.getAttribute("data-sds-code-editor"))return!1;const n=(e.tagName||"").toUpperCase();if("TEXTAREA"===n)return!0;if("INPUT"===n){const n=String(e.type||"text").toLowerCase();return!t.has(n)}return!!e.isContentEditable}function $(e){e&&e.setAttribute&&K.mode&&"off"!==K.mode&&(e.setAttribute("autocorrect","off"),e.setAttribute("autocapitalize","off"),e.setAttribute("autocomplete","off"),e.setAttribute("spellcheck","false"),e.getAttribute("inputmode")||e.setAttribute("inputmode","text"))}function Y(){"undefined"!=typeof document&&["s3WordEditor","detNewText","detTextInput","sdsImeTryInput","sdsImeGuideSandbox"].forEach((e=>{const t=document.getElementById(e);t&&$(t)}))}function J(e){if(!e||!e.setAttribute)return;$(e);const t=a[K.lang];if("off"!==K.mode&&t&&"rtl"===t.dir)e.hasAttribute("data-sds-orig-dir")||e.setAttribute("data-sds-orig-dir",e.getAttribute("dir")||""),e.setAttribute("dir","auto");else if(e.hasAttribute("data-sds-orig-dir")){const t=e.getAttribute("data-sds-orig-dir");t?e.setAttribute("dir",t):e.removeAttribute("dir"),e.removeAttribute("data-sds-orig-dir")}}function ee(e,t,n){if(!e)return;const a=(e.tagName||"").toUpperCase();if("INPUT"===a||"TEXTAREA"===a){const a="number"==typeof e.selectionStart?e.selectionStart:e.value.length,endPos="number"==typeof e.selectionEnd&&0===t&&e.selectionEnd>a?e.selectionEnd:a,o=Math.max(0,a-t);try{if(e.setSelectionRange(o,endPos),document.execCommand&&document.execCommand("insertText",!1,n))return void e.dispatchEvent(new Event("input",{bubbles:!0}))}catch(e){}const s=e.value.slice(0,o),i=e.value.slice(endPos);e.value=s+n+i;const r=s.length+n.length;try{e.setSelectionRange(r,r)}catch(e){}return e.dispatchEvent(new Event("input",{bubbles:!0})),void e.dispatchEvent(new Event("change",{bubbles:!0}))}if(e.isContentEditable){const a=window.getSelection&&window.getSelection();if(!a||!a.rangeCount)return;const o=a.getRangeAt(0);if(o.collapsed&&t>0){let c=o.startContainer,off=o.startOffset;if(3!==c.nodeType){c=off>0?c.childNodes[off-1]:c.lastChild;while(c&&3!==c.nodeType)c=c.lastChild;if(c&&3===c.nodeType)off=(c.nodeValue||"").length}if(c&&3===c.nodeType){o.setStart(c,Math.max(0,off-t)),o.setEnd(c,off),a.removeAllRanges(),a.addRange(o)}}if(document.execCommand&&document.execCommand("insertText",!1,n))return void e.dispatchEvent(new Event("input",{bubbles:!0}));o.deleteContents();const s=document.createTextNode(n);o.insertNode(s),o.setStartAfter(s),o.collapse(!0),a.removeAllRanges(),a.addRange(o),e.dispatchEvent(new Event("input",{bubbles:!0}))}}let te=!1;function ne(e,t,n){te=!0;try{ee(e,t,n)}finally{te=!1}}function ae(e,t){return!(!e||1!==e.length||!/[A-Za-z]/.test(e)&&("anu"!==t||"~"!==e)&&("anu_apple"!==t||!/^[;:\/?\[\]{}'"\\]$/.test(e))&&("anu_roma"!==t||!/^[~@`]$/.test(e)))}let oe=!1;function se(e){const t=K.lastTarget&&document.body.contains(K.lastTarget)?K.lastTarget:document.activeElement;if(!t||!X(t))return{ok:!1,reason:"Focus any editable field first."};const n=(t.tagName||"").toUpperCase();if("INPUT"===n||"TEXTAREA"===n){const n="number"==typeof t.selectionStart?t.selectionStart:0,a="number"==typeof t.selectionEnd?t.selectionEnd:0,o=a>n,s=o?t.value.slice(n,a):t.value,i="uni2anu"===e?H(s):"anu2uni"===e?("anu_apple"===K.mode?q(s,K.lang):"anu_roma"===K.mode?z(s,K.lang):V(s,K.lang)):(e&&"auto"!==e&&"phonetic"!==e?_convertScript(s,"auto",e):("en"!==_detectScript(s)?_convertScript(s,"auto",K.lang):Q(s,K.lang,"off"===K.mode?"phonetic":K.mode)));return o?(t.setSelectionRange(n,a),ee(t,0,i)):(t.value=i,t.dispatchEvent(new Event("input",{bubbles:!0})),t.dispatchEvent(new Event("change",{bubbles:!0}))),K.lastOutput=i,re(),{ok:!0,output:i}}if(t.isContentEditable){const n=window.getSelection&&window.getSelection(),a=n&&n.toString()||t.innerText||"",o="uni2anu"===e?H(a):"anu2uni"===e?("anu_apple"===K.mode?q(a,K.lang):"anu_roma"===K.mode?z(a,K.lang):V(a,K.lang)):(e&&"auto"!==e&&"phonetic"!==e?_convertScript(a,"auto",e):("en"!==_detectScript(a)?_convertScript(a,"auto",K.lang):Q(a,K.lang,"off"===K.mode?"phonetic":K.mode)));return n&&n.toString()?ee(t,0,o):(t.innerText=o,t.dispatchEvent(new Event("input",{bubbles:!0}))),K.lastOutput=o,re(),{ok:!0,output:o}}return{ok:!1,reason:"Unsupported target."}}function ie(){const e=document.getElementById("sdsImeToggleBtn");if(!e)return;const t=a[K.lang]||n[0],o="off"!==K.mode;e.setAttribute("aria-pressed",o?"true":"false"),e.classList.toggle("bg-indigo-600",o),e.classList.toggle("text-white",o),e.classList.toggle("border-indigo-600",o),e.classList.toggle("bg-white",!o),e.classList.toggle("text-slate-700",!o),e.classList.toggle("border-slate-200",!o),e.style.backgroundColor=o?"#4f46e5":"#ffffff",e.style.color=o?"#ffffff":"#1e293b",e.style.borderColor=o?"#4338ca":"#cbd5e1",e.title=o?"Multi-Language Typing: "+t.name+" ("+F(K.mode)+")":"Multi-Language Typing (Off)";const s=e.querySelector(".sds-ime-lbl");s&&(s.textContent=o?t.badge:"అ/A")}function re(){ie();const e=document.getElementById("sdsImeStatus");if(!e)return;const t=a[K.lang]||n[0];"off"===K.mode?e.textContent="Typing Mode: Off (Normal English)":e.textContent=t.short+" • "+F(K.mode)+(K.lastOutput?" • "+K.lastOutput.slice(-16):"");const o=(document.getElementById("sdsImeCheatSheet")||document.getElementById("sdsImeAnuLegend"));o&&("anu_apple"===K.mode?o.innerHTML="<div><b>Layout:</b> Anu 7.0 Apple (Official Telugu Apple Chart)</div><div><b>Vowels:</b> <code>q</code>=అ <code>e</code>=ఆ/ా <code>r</code>=ఇ/ి <code>w</code>=ఈ/ీ <code>i</code>=ఉ/ు <code>p</code>=ఊ/ూ <code>u</code>=ఎ/ె <code>o</code>=ఏ/ే <code>[</code>=ఐ/ై <code>t</code>=ఒ/ొ <code>y</code>=ఓ/ో <code>]</code>=ఔ/ౌ</div><div><b>Keys:</b> <code>j</code>=క <code>x</code>=గ <code>s</code>=త <code>d</code>=ద <code>l</code>=న <code>b</code>=మ <code>v</code>=బ <code>h</code>=వత్తు(ottu) <code>H</code>=్ <code>g</code>=ం</div><div><b>Try:</b> <code>ve</code>→బా · <code>dhb</code>→ద్మ · <code>jhj</code>→క్క · <code>xrhl</code>→గ్ని · <code>suaixi</code>→తెలుగు</div>":"anu_roma"===K.mode?o.innerHTML="<div><b>Layout:</b> Anu 7.0 Roma (Official Telugu Roma Chart)</div><div><b>Vowels:</b> <code>A</code>=అ <code>a</code>=ఆ/ా <code>i</code>=ఇ/ి <code>I</code>=ఈ/ీ <code>u</code>=ఉ/ు <code>U</code>=ఊ/ూ <code>e</code>=ఎ/ె <code>E</code>=ఏ/ే <code>`</code>=ఐ/ై <code>o</code>=ఒ/ొ <code>O</code>=ఓ/ో <code>V</code>=ఔ/ౌ</div><div><b>Keys:</b> <code>f</code>=వత్తు(ottu) <code>F</code>=్ <code>M</code>=ం <code>H</code>=ః · <code>k</code>=క <code>g</code>=గ <code>t</code>=త <code>d</code>=ద <code>n</code>=న <code>m</code>=మ</div><div><b>Try:</b> <code>Amfm</code>→అమ్మ · <code>avu</code>→ఆవు · <code>ilufl</code>→ఇల్లు · <code>kfk</code>→క్క · <code>gifn</code>→గ్ని</div>":o.innerHTML="<div><b>Layout:</b> "+F("off"===K.mode?"anu":K.mode)+" (Built-in Live Unicode — no external Anu app)</div><div><b>Vowels:</b> <code>a</code>=అ <code>A</code>=ఆ <code>i</code>=ఇ <code>I</code>=ఈ <code>u</code>=ఉ <code>U</code>=ఊ <code>R</code>=ఋ <code>e</code>=ఎ <code>E</code>=ఏ <code>ai</code>=ఐ <code>o</code>=ఒ <code>O</code>=ఓ <code>au</code>=ఔ</div><div><b>Guninthalu:</b> <code>q</code>=ా <code>Q</code>=ి <code>W</code>=ీ <code>F</code>=ు <code>V</code>=ూ <code>R</code>=ృ <code>RU</code>=ౄ <code>Z</code>=ె <code>E</code>=ే <code>Y</code>=ై <code>o</code>=ొ <code>O</code>=ో <code>X</code>=ౌ <code>f</code>=్</div><div><b>Conjuncts:</b> <code>Ratna</code>/<code>rtfn</code>→రత్న · <code>SfrW</code>→శ్రీ · <code>kRxfN</code>→కృష్ణ · <code>jf~</code>→జ్ఞ · <code>kQfx</code>→క్షి</div>")}function de(){let e=document.getElementById("sdsImePopover");if(e)return e;e=document.createElement("div"),e.id="sdsImePopover",e.className="hidden fixed z-[9999] bg-white border border-slate-200 rounded-xl shadow-xl p-3 text-slate-800",e.style.cssText="bottom:68px;right:12px;width:min(300px,calc(100vw - 24px));max-height:calc(100vh - 120px);overflow-y:auto;",e.innerHTML=['<div class="flex items-center justify-between mb-2">','  <span class="text-xs font-bold tracking-tight text-slate-900">Universal Typing Mode</span>','  <button id="sdsImeCloseBtn" type="button" class="text-slate-400 hover:text-slate-700 text-sm px-1" aria-label="Close">×</button>',"</div>",'<label class="block text-[11px] font-medium text-slate-600 mb-1" for="sdsImeModeSelect">Input Mode</label>','<select id="sdsImeModeSelect" class="w-full mb-2 text-xs rounded-lg border border-slate-300 px-2 py-1.5 bg-white">','  <option value="off">Off (English)</option>','  <option value="phonetic">Phonetic ('+n.length+' Languages)</option>','  <option value="phonetic1">Phonetic Type 1 (Standard)</option>','  <option value="phonetic2">Phonetic Type 2 (Hybrid Anu)</option>','  <option value="anu">Anu 7.0 Phonetic (Live Typing)</option>','  <option value="anu_apple">Anu 7.0 Apple (Positional DTP)</option>','  <option value="anu_roma">Anu 7.0 Roma (Roman Phonetic)</option>',"</select>",'<button id="sdsImeGuideBtn" type="button" class="w-full mb-2 px-2 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold">Visual Typing Guide & Practice Sandbox</button>','<label class="block text-[11px] font-medium text-slate-600 mb-1" for="sdsImeLangSelect">Language ('+n.length+' Languages)</label>','<select id="sdsImeLangSelect" class="w-full mb-2 text-xs rounded-lg border border-slate-300 px-2 py-1.5 bg-white">'+_buildOptGroups(n)+"</select>",'<div id="sdsImeStatus" class="text-[11px] text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-2 py-1 mb-2 truncate">Typing Mode: Off</div>','<div class="grid grid-cols-2 gap-1.5">','  <button id="sdsImeConvertSelBtn" type="button" class="text-[11px] font-medium rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-2 py-1.5">Convert Selection</button>','  <button id="sdsImeAnuUnicodeBtn" type="button" class="text-[11px] font-medium rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-2 py-1.5">Anu ↔ Unicode</button>',"</div>",'<div id="sdsImeCheatSheet" class="mt-2 p-2 rounded-lg bg-slate-50 border border-slate-200 text-[10px] text-slate-700 leading-snug space-y-0.5" style="font-family:Noto Sans Telugu,system-ui,sans-serif;"><div><b>Layout:</b> Anu 7.0 Phonetic (Built-in Live Unicode — no external Anu app)</div><div><b>Vowels:</b> a=అ A=ఆ i=ఇ I=ఈ u=ఉ U=ఊ R=ఋ e=ఎ E=ఏ ai=ఐ o=ఒ O=ఓ au=ఔ</div><div><b>Guninthalu:</b> q=ా Q=ి W=ీ F=ు V=ూ R=ృ RU=ౄ Z=ె E=ే Y=ై o=ొ O=ో X=ౌ M=ం H=ః f=్</div><div><b>Vattu (f+cons):</b> <code>kfx</code>=క్ష · <code>SfrW</code>=శ్రీ · <code>jfNqnM</code>=జ్ఞానం · <code>vQdfyqrfthQ</code>=విద్యార్థి</div></div>','<div class="mt-2 space-y-1">','  <input id="sdsImeTryInput" type="text" placeholder="Try typing… (e.g. kfx, tZlFgF, namaskaram)" class="w-full text-[11px] rounded-lg border border-slate-300 px-2 py-1 bg-white" data-sds-no-ime="true" />','  <div id="sdsImeTryOutput" class="min-h-[24px] px-2 py-1 rounded-lg bg-indigo-50/70 border border-indigo-100 text-xs font-semibold text-indigo-950" style="font-family:Noto Sans Telugu,Noto Sans Devanagari,system-ui,sans-serif;"></div>',"</div>",'<div class="mt-2.5 pt-2 border-t border-slate-200">','  <div class="text-[11px] font-bold text-slate-800 mb-1">Inter-Language / Script Converter (100+ Scripts)</div>','  <div class="flex items-center gap-1 mb-1.5">','    <select id="sdsImeConvFrom" class="flex-1 min-w-0 text-[11px] rounded-lg border border-slate-300 px-1.5 py-1 bg-white"><option value="auto">Auto-Detect</option><option value="en">English (Roman)</option><option value="anu">Anu 7.0 (Telugu)</option>'+_buildOptGroups(n)+"</select>",'    <button id="sdsImeConvSwap" type="button" title="Swap languages" class="px-1.5 py-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold">⇄</button>','    <select id="sdsImeConvTo" class="flex-1 min-w-0 max-w-full text-[12.5px] rounded-lg border border-slate-300 px-1.5 py-1 bg-white"><option value="en">English (Roman)</option><option value="anu">Anu 7.0 (Telugu)</option>'+_buildOptGroups(n)+"</select>",'  </div>','  <input id="sdsImeConvInput" type="text" placeholder="Paste text in any script to convert…" class="w-full text-[11px] rounded-lg border border-slate-300 px-2 py-1 bg-white mb-1" data-sds-no-ime="true" />','  <div id="sdsImeConvOutput" class="min-h-[26px] px-2 py-1 rounded-lg bg-emerald-50/70 border border-emerald-200 text-xs font-semibold text-emerald-950 break-words mb-1.5"></div>','  <div class="grid grid-cols-2 gap-1.5">','    <button id="sdsImeConvFieldBtn" type="button" class="text-[11px] font-medium rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-2 py-1">Convert Field</button>','    <button id="sdsImeConvCopyBtn" type="button" class="text-[11px] font-medium rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-2 py-1">Copy Output</button>','  </div>','</div>'].join(""),document.body.appendChild(e),window.__sdsImeOutsideBound||(window.__sdsImeOutsideBound=!0,document.addEventListener("click",(ev=>{const p=document.getElementById("sdsImePopover"),b=document.getElementById("sdsImeToggleBtn")||document.getElementById("sdsImeTopBtn");p&&!p.classList.contains("hidden")&&!p.contains(ev.target)&&(!b||!b.contains(ev.target))&&ue()})),document.addEventListener("keydown",(ev=>{"Escape"===ev.key&&ue()})));const t=e.querySelector("#sdsImeModeSelect"),a=e.querySelector("#sdsImeLangSelect");t.value=K.mode,a.value=K.lang,t.addEventListener("change",(()=>ce(t.value))),a.addEventListener("change",(()=>me(a.value))),e.querySelector("#sdsImeCloseBtn").addEventListener("click",(ev=>{ev.stopPropagation(),ue()}));const o=e.querySelector("#sdsImeGuideBtn");o&&o.addEventListener("click",(()=>{ue(),le()})),e.querySelector("#sdsImeConvertSelBtn").addEventListener("click",(()=>se("auto"))),e.querySelector("#sdsImeAnuUnicodeBtn").addEventListener("click",(()=>{const e=K.lastTarget||document.activeElement,t=e&&(e.value||e.innerText)||"";se(/[\u0C00-\u0C7F]/.test(t)?"uni2anu":"anu2uni")}));const s=e.querySelector("#sdsImeTryInput"),i=e.querySelector("#sdsImeTryOutput");if(s&&i){const e=()=>{const e=s.value||"",t="off"===K.mode?"anu":K.mode,n=e?Q(e,K.lang,t):"";i.textContent=n?e+" → "+n:""};s.addEventListener("input",e),t.addEventListener("change",e),a.addEventListener("change",e)}const cf=e.querySelector("#sdsImeConvFrom"),ct=e.querySelector("#sdsImeConvTo"),ci=e.querySelector("#sdsImeConvInput"),co=e.querySelector("#sdsImeConvOutput"),cs=e.querySelector("#sdsImeConvSwap"),cfb=e.querySelector("#sdsImeConvFieldBtn"),ccb=e.querySelector("#sdsImeConvCopyBtn");if(cf&&ct&&ci&&co){ct.value=K.lang||"hi";const runConv=()=>{const v=ci.value||"";if(!v){co.textContent="";return}const out=_convertScript(v,cf.value,ct.value);co.textContent=out;const tmeta=a[ct.value];co.dir=tmeta&&"rtl"===tmeta.dir?"rtl":"ltr"};ci.addEventListener("input",runConv);cf.addEventListener("change",runConv);ct.addEventListener("change",runConv);cs&&cs.addEventListener("click",()=>{const f="auto"===cf.value?_detectScript(ci.value||""):cf.value,t=ct.value;cf.value=t;ct.value=f;if(co.textContent)ci.value=co.textContent;runConv()});cfb&&cfb.addEventListener("click",()=>{se(ct.value)});ccb&&ccb.addEventListener("click",()=>{if(co.textContent&&navigator.clipboard)navigator.clipboard.writeText(co.textContent).catch(()=>{})})}return re(),e}function le(){let e=document.getElementById("sdsImeGuideModal");if(!e){e=document.createElement("div"),e.id="sdsImeGuideModal",e.className="fixed inset-0 bg-slate-900/55 z-[9900] flex items-center justify-center p-3",e.innerHTML='<div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[85vh] overflow-y-auto p-4 text-slate-800"><div class="flex items-center justify-between border-b border-slate-100 pb-2 mb-3"><h3 class="text-sm font-bold text-slate-900">Visual Indic &amp; Anu 7.0 Typing Guide</h3><button id="sdsImeGuideClose" type="button" class="px-2 py-0.5 rounded hover:bg-slate-100 text-slate-600 font-bold text-base">&times;</button></div><div class="text-[11px] text-slate-600 mb-2">Tap any key button below to insert directly into the Practice Sandbox, or type live with your keyboard.</div><div id="sdsImeGuideSteps" class="bg-indigo-50/70 border border-indigo-100 rounded-xl p-2.5 text-[11px] space-y-1 mb-3"><div><b>Test #1 (Ratna):</b> Phonetic/Roma <code>Ratna</code> or Anu <code>rtfn</code> → <b>రత్న</b></div><div><b>Triple/Complex Vattu:</b> <code>stree</code>→<b>స్త్రీ</b> · <code>rashtram</code>→<b>రాష్ట్రం</b> · <code>swatantryam</code>→<b>స్వాతంత్ర్యం</b> · <code>SfrW</code>→<b>శ్రీ</b> · <code>kRxfN</code>→<b>కృష్ణ</b></div></div><div id="sdsImeGuideKeys" class="grid grid-cols-5 gap-1.5 mb-3"></div><label class="block text-[11px] font-semibold text-slate-700 mb-1" for="sdsImeSandbox">Live Practice Sandbox (Auto-transliterates in active mode)</label><input id="sdsImeSandbox" type="text" placeholder="Type Ratna, krishna, shri, stree..." class="w-full rounded-lg border border-slate-300 px-3 py-2 text-base bg-slate-50" /></div>',document.body.appendChild(e),e.querySelector("#sdsImeGuideClose").onclick=()=>e.classList.add("hidden"),e.addEventListener("click",(t=>{t.target===e&&e.classList.add("hidden")}));const t=[["k","క"],["g","గ"],["c","చ"],["j","జ"],["t","త"],["d","ద"],["n","న"],["p","ప"],["m","మ"],["r","ర"],["l","ల"],["v","వ"],["s","స"],["S","శ"],["x","ష"],["f","్"],["q","ా"],["Q","ి"],["W","ీ"],["R","ృ"]],n=e.querySelector("#sdsImeGuideKeys"),a=e.querySelector("#sdsImeSandbox");t.forEach((([e,t])=>{const o=document.createElement("button");o.type="button",o.className="px-2 py-1.5 rounded-lg border border-slate-200 hover:bg-indigo-50 text-xs font-semibold flex items-center justify-between",o.innerHTML='<span class="text-slate-400 font-mono">'+String(e==null?"":e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")+'</span><span class="text-slate-900">'+String(t==null?"":t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")+"</span>",o.onclick=()=>{a.focus(),a.value+=t,a.dispatchEvent(new Event("input",{bubbles:!0}))},n.appendChild(o)}))}e.classList.remove("hidden");const t=e.querySelector("#sdsImeSandbox");t&&t.focus()}function ue(){const e=document.getElementById("sdsImePopover");e&&(e.classList.add("hidden"),e.style.display="none")}function ce(e){if("off"!==e&&!D(e))return;K.mode=e,K.buffer="",K.lastOutput="",Z(),Y();const t=document.getElementById("sdsImeModeSelect");t&&(t.value=e),K.lastTarget&&J(K.lastTarget),ie(),re();const n=document.getElementById("sdsImeGuideModal");n&&"function"==typeof pe&&pe(n,K.mode)}function me(e){if(!a[e])return;K.lang=e,K.buffer="",K.lastOutput="",Z();const t=document.getElementById("sdsImeLangSelect");t&&(t.value=e),K.lastTarget&&J(K.lastTarget),re()}document.addEventListener("keydown",(function(e){if("off"===K.mode)return;if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;const t=e.target;if(!X(t))return;if(J(t),"Unidentified"===e.key||229===e.keyCode)return;if("Backspace"===e.key){if(K.buffer&&K.lastTarget===t&&D(K.mode)){e.preventDefault(),K.buffer=K.buffer.slice(0,-1);const n=K.buffer?Q(K.buffer,K.lang,K.mode):"";ne(t,K.lastOutput.length,n),K.lastOutput=n,re()}return}if(!ae(e.key,K.mode))return void((" "===e.key||"Enter"===e.key||"Tab"===e.key||/^[.,!?;:()\[\]{}\/\\-]$/.test(e.key))&&function(e){if(!K.buffer&&e&&function(e){if(!e||"off"===K.mode)return!1;const t=(e.tagName||"").toUpperCase();if("INPUT"===t||"TEXTAREA"===t){const t=e.selectionStart||0,n=(e.value||"").slice(0,t).match("anu_apple"===K.mode?/([A-Za-z;:\/?\[\]{}'"\\]{1,32})$/:"anu_roma"===K.mode?/([A-Za-z~@`]{1,32})$/:/([A-Za-z~]{1,32})$/);if(!n)return!1;const a=Q(n[1],K.lang,K.mode);return!(!a||a===n[1]||(ne(e,n[1].length,a),0))}if(e.isContentEditable&&"function"==typeof window.getSelection){const e=window.getSelection();if(!e||!e.rangeCount)return!1;const t=e.getRangeAt(0);let n=t.startContainer,a=t.startOffset;if(3!==n.nodeType&&a>0&&n.childNodes[a-1]&&3===n.childNodes[a-1].nodeType&&(n=n.childNodes[a-1],a=n.nodeValue.length),!n||3!==n.nodeType)return!1;const o=(n.nodeValue||"").slice(0,a).match("anu_apple"===K.mode?/([A-Za-z;:\/?\[\]{}'"\\]{1,32})$/:"anu_roma"===K.mode?/([A-Za-z~@`]{1,32})$/:/([A-Za-z~]{1,32})$/);if(!o)return!1;const s=Q(o[1],K.lang,K.mode);if(s&&s!==o[1]){const t=n.nodeValue.slice(0,a-o[1].length),i=n.nodeValue.slice(a);n.nodeValue=t+s+i;const r=document.createRange();r.setStart(n,t.length+s.length),r.collapse(!0),e.removeAllRanges(),e.addRange(r)}}}(e),K.buffer&&K.lastTarget===e&&D(K.mode)){const t=Q(K.buffer,K.lang,K.mode);t!==K.lastOutput&&ne(e,K.lastOutput.length,t)}K.buffer="",K.lastOutput=""}(t));e.preventDefault(),K.lastTarget!==t&&(K.buffer="",K.lastOutput="",K.lastTarget=t),K.buffer+=e.key;const n=Q(K.buffer,K.lang,K.mode);ne(t,K.lastOutput.length,n),K.lastOutput=n,re()}),!0),document.addEventListener("beforeinput",(function(e){if("off"===K.mode)return;const t=e.target;X(t)&&("insertReplacementText"!==e.inputType||!K.lastOutput&&!/[ऀ-ൿ]/.test(t.value||t.textContent||"")||e.preventDefault())}),!0),document.addEventListener("focusin",(e=>{X(e.target)&&$(e.target)}),!0),Y(),document.addEventListener("compositionstart",(function(){oe=!0}),!0),document.addEventListener("compositionend",(function(e){oe=!1;if("off"===K.mode)return;const t=e&&e.target;if(!X(t))return;const tag=(t.tagName||"").toUpperCase();let tok="";if("INPUT"===tag||"TEXTAREA"===tag){const pos="number"==typeof t.selectionStart?t.selectionStart:(t.value||"").length,m=(t.value||"").slice(0,pos).match("anu_apple"===K.mode?/([A-Za-z;:\/?\[\]{}'"\\]{1,32})$/:"anu_roma"===K.mode?/([A-Za-z~@`]{1,32})$/:/([A-Za-z~]{1,32})$/);tok=m?m[1]:""}else if(t.isContentEditable&&window.getSelection){const sel=window.getSelection();if(sel&&sel.rangeCount){const r=sel.getRangeAt(0);let c=r.startContainer,off=r.startOffset;if(3!==c.nodeType){c=off>0?c.childNodes[off-1]:c.lastChild;while(c&&3!==c.nodeType)c=c.lastChild;if(c&&3===c.nodeType)off=(c.nodeValue||"").length}if(c&&3===c.nodeType){const m=(c.nodeValue||"").slice(0,off).match("anu_apple"===K.mode?/([A-Za-z;:\/?\[\]{}'"\\]{1,32})$/:"anu_roma"===K.mode?/([A-Za-z~@`]{1,32})$/:/([A-Za-z~]{1,32})$/);tok=m?m[1]:""}}}if(!tok&&e&&"string"==typeof e.data){const m=e.data.match("anu_apple"===K.mode?/([A-Za-z;:\/?\[\]{}'"\\]{1,32})$/:"anu_roma"===K.mode?/([A-Za-z~@`]{1,32})$/:/([A-Za-z~]{1,32})$/);tok=m?m[1]:""}if(tok){const out=Q(tok,K.lang,K.mode);out&&out!==tok&&(ne(t,tok.length,out),K.buffer="",K.lastOutput=out,re())}}),!0),document.addEventListener("input",(function(e){if(te||oe||e&&e.isComposing||"off"===K.mode)return;const t=e.target;if(!X(t))return;if("deleteContentBackward"===String(e.inputType||"")){if(K.buffer&&K.lastTarget===t){if(K.buffer=K.buffer.slice(0,-1),!K.buffer)return void(K.lastOutput="");const e=Math.max(0,K.lastOutput.length-1),n=Q(K.buffer,K.lang,K.mode);ne(t,e,n),K.lastOutput=n,re()}return}const n="string"==typeof e.data?e.data:"";if(!n)return;if(/^[\s.,!?;:()\[\]{}\/\\-]+$/.test(n)){if(!K.buffer){const e=(t.tagName||"").toUpperCase();if("INPUT"===e||"TEXTAREA"===e){const e=t.selectionStart||0,a=(t.value||"").slice(0,Math.max(0,e-n.length)).match("anu_apple"===K.mode?/([A-Za-z;:\/?\[\]{}'"\\]{1,32})$/:"anu_roma"===K.mode?/([A-Za-z~@`]{1,32})$/:/([A-Za-z~]{1,32})$/);if(a){const e=Q(a[1],K.lang,K.mode);e&&e!==a[1]&&ne(t,a[1].length+n.length,e+n)}}else if(t.isContentEditable&&window.getSelection){const e=window.getSelection();if(e&&e.rangeCount){const t=e.getRangeAt(0),a=t.startContainer;if(a&&3===a.nodeType){const o=t.startOffset,s=a.nodeValue.slice(0,Math.max(0,o-n.length)).match("anu_apple"===K.mode?/([A-Za-z;:\/?\[\]{}'"\\]{1,32})$/:"anu_roma"===K.mode?/([A-Za-z~@`]{1,32})$/:/([A-Za-z~]{1,32})$/);if(s){const t=Q(s[1],K.lang,K.mode);if(t&&t!==s[1]){const i=a.nodeValue.slice(0,o-n.length-s[1].length),r=a.nodeValue.slice(o);a.nodeValue=i+t+n+r;const d=document.createRange();d.setStart(a,i.length+t.length+n.length),d.collapse(!0),e.removeAllRanges(),e.addRange(d)}}}}}}return K.buffer="",void(K.lastOutput="")}const a=n.split("").every((e=>ae(e,K.mode)));if(!a)return K.buffer="",void(K.lastOutput="");J(t),K.lastTarget!==t&&(K.buffer="",K.lastOutput="",K.lastTarget=t);const o=K.lastOutput.length+n.length;K.buffer+=n;const s=Q(K.buffer,K.lang,K.mode);ne(t,o,s),K.lastOutput=s,re()}),!0),document.addEventListener("focusin",(e=>{X(e.target)&&(K.lastTarget=e.target,J(e.target))}),!0),document.addEventListener("keydown",(e=>{if("Escape"===e.key){ue();const gm=document.getElementById("sdsImeGuideModal");gm&&(gm.classList.add("hidden"),gm.remove&&gm.remove())}})),window.__sdsIme={version:"4.0.0",languages:n,convertScript:_convertScript,detectScript:_detectScript,toRoman:_toRoman,getState:()=>({mode:K.mode,lang:K.lang,lastOutput:K.lastOutput,buffer:K.buffer}),setMode:ce,setLang:me,transliterate:Q,anuToUnicode:V,anuAppleToUnicode:q,anuRomaToUnicode:z,openTypingGuide:function(e){return window.__sdsIme&&window.__sdsIme.openGuide?window.__sdsIme.openGuide(e):le()},unicodeToAnu:H,convertSelection:se,openPopover:function(){const e=de();e.classList.remove("hidden"),e.style.display="",re()},closePopover:ue,togglePopover:function(){const e=de(),isOpen=!e.classList.contains("hidden")&&getComputedStyle(e).display!=="none";isOpen?(e.classList.add("hidden"),e.style.display="none"):(e.classList.remove("hidden"),e.style.display=""),re()},runSelfTest:function(){const e=[],t=(t,n,a)=>e.push({name:t,ok:!!n,detail:a||""});t("te_namaskaram","నమస్కారం"===Q("namaskaram","te","phonetic"),Q("namaskaram","te","phonetic")),t("te_telugu","తెలుగు"===Q("telugu","te","phonetic"),Q("telugu","te","phonetic")),t("te_conjunct_kr",Q("krishna","te","phonetic").includes("్"),Q("krishna","te","phonetic")),t("hi_namaste","नमस्ते"===Q("namaste","hi","phonetic"),Q("namaste","hi","phonetic")),t("ta_vanakkam","வணக்கம்"===Q("vanakkam","ta","phonetic"),Q("vanakkam","ta","phonetic")),t("kn_namaskara","ನಮಸ್ಕಾರ"===Q("namaskara","kn","phonetic"),Q("namaskara","kn","phonetic")),t("ml_namaskaram","നമസ്കാരം"===Q("namaskaram","ml","phonetic"),Q("namaskaram","ml","phonetic")),t("bn_bangla","বাংলা"===Q("bangla","bn","phonetic"),Q("bangla","bn","phonetic")),t("gu_output",/[\u0A80-\u0AFF]/.test(Q("kamal","gu","phonetic")),Q("kamal","gu","phonetic")),t("mr_output",/[\u0900-\u097F]/.test(Q("marathi","mr","phonetic")),Q("marathi","mr","phonetic")),t("or_output",/[\u0B00-\u0B7F]/.test(Q("odia","or","phonetic")),Q("odia","or","phonetic")),t("pa_output",/[\u0A00-\u0A7F]/.test(Q("punjab","pa","phonetic")),Q("punjab","pa","phonetic")),t("ur_rtl_output",/[\u0600-\u06FF]/.test(Q("salam","ur","phonetic")),Q("salam","ur","phonetic")),t("ar_rtl_output",/[\u0600-\u06FF]/.test(Q("marhaba","ar","phonetic")),Q("marhaba","ar","phonetic")),t("anu_roundtrip","కల"===V("kl","te")&&"kl"===H("కల"),V("kl","te")),t("off_passthrough","hello"===Q("hello","te","off"),"ok"),t("lang_count_100",100===window.__sdsIme.languages.length,String(window.__sdsIme.languages.length)),t("sa_output",/[\u0900-\u097F]/.test(Q("sanskrit","sa","phonetic")),Q("sanskrit","sa","phonetic")),t("as_output",Q("axom","as","phonetic").includes("অ")&&Q("ram","as","phonetic").includes("ৰ"),Q("ram","as","phonetic")),t("si_output",/[\u0D80-\u0DFF]/.test(Q("ayubowan","si","phonetic")),Q("ayubowan","si","phonetic")),t("dv_rtl_output",/[\u0780-\u07BF]/.test(Q("dhivehi","dv","phonetic")),Q("dhivehi","dv","phonetic")),t("bo_output",/[\u0F00-\u0FFF]/.test(Q("bod","bo","phonetic")),Q("bod","bo","phonetic")),t("fa_rtl_output",/[\u0600-\u06FF]/.test(Q("farsi","fa","phonetic")),Q("farsi","fa","phonetic")),t("he_rtl_output",/[\u0590-\u05FF]/.test(Q("shalom","he","phonetic")),Q("shalom","he","phonetic")),t("ru_output",/[\u0400-\u04FF]/.test(Q("privet","ru","phonetic")),Q("privet","ru","phonetic")),t("uk_output",/[\u0400-\u04FF]/.test(Q("pryvit","uk","phonetic")),Q("pryvit","uk","phonetic")),t("el_output",/[\u0370-\u03FF]/.test(Q("kalimera","el","phonetic")),Q("kalimera","el","phonetic")),t("ka_output",/[\u10A0-\u10FF]/.test(Q("gamarjoba","ka","phonetic")),Q("gamarjoba","ka","phonetic")),t("hy_output",/[\u0530-\u058F]/.test(Q("barev","hy","phonetic")),Q("barev","hy","phonetic")),t("am_output",/[\u1200-\u137F]/.test(Q("selam","am","phonetic")),Q("selam","am","phonetic")),t("chr_output",/[\u13A0-\u13FF]/.test(Q("osiyo","chr","phonetic")),Q("osiyo","chr","phonetic")),t("ja_output",/[\u3040-\u309F]/.test(Q("konnichiwa","ja","phonetic")),Q("konnichiwa","ja","phonetic")),t("ja_kata_output",/[\u30A0-\u30FF]/.test(Q("tokyo","ja_kata","phonetic")),Q("tokyo","ja_kata","phonetic")),t("ko_output",/[\uAC00-\uD7A3]/.test(Q("annyeong","ko","phonetic")),Q("annyeong","ko","phonetic")),t("th_output",/[\u0E00-\u0E7F]/.test(Q("sawasdee","th","phonetic")),Q("sawasdee","th","phonetic")),t("lo_output",/[\u0E80-\u0EFF]/.test(Q("sabaidee","lo","phonetic")),Q("sabaidee","lo","phonetic")),t("my_output",/[\u1000-\u109F]/.test(Q("mingalaba","my","phonetic")),Q("mingalaba","my","phonetic")),t("km_output",/[\u1780-\u17FF]/.test(Q("suostei","km","phonetic")),Q("suostei","km","phonetic")),t("tl_output",/[\u1700-\u171F]/.test(Q("kumusta","tl","phonetic")),Q("kumusta","tl","phonetic")),t("vi_output",Q("vietnam","vi","phonetic").includes("ệ"),Q("vietnam","vi","phonetic")),t("es_output",Q("espanol","es","phonetic").includes("ñ"),Q("espanol","es","phonetic")),t("de_output",Q("strasse","de","phonetic").includes("ß"),Q("strasse","de","phonetic")),t("conv_te_to_hi","नमस्कारं"===_convertScript("నమస్కారం","te","hi"),_convertScript("నమస్కారం","te","hi")),t("conv_te_to_ta","நமஸ்காரம்"===_convertScript("నమస్కారం","te","ta")&&!/[\u0B8B\u0BC3\u0B82]/.test(_convertScript("కృష్ణ","te","ta")),_convertScript("నమస్కారం","te","ta")),t("conv_te_to_bn",/[\u0980-\u09FF]/.test(_convertScript("విజయవాడ","te","bn"))&&!/[\u09B5\u09B3]/.test(_convertScript("విజయవాడ","te","bn")),_convertScript("విజయవాడ","te","bn")),t("conv_te_to_pa",/[\u0A00-\u0A7F]/.test(_convertScript("కృష్ణ","te","pa"))&&!/[\u0A37\u0A0B\u0A43]/.test(_convertScript("కృష్ణ","te","pa")),_convertScript("కృష్ణ","te","pa")),t("conv_ja_hira_kata","コンニチハ"===_convertScript("こんにちは","ja","ja_kata"),_convertScript("こんにちは","ja","ja_kata")),t("conv_te_to_am",/[\u1200-\u137F]/.test(_convertScript("నమస్కారం","te","am")),_convertScript("నమస్కారం","te","am")),t("conv_anu_to_hi",/[\u0900-\u097F]/.test(_convertScript("kl","anu","hi")),_convertScript("kl","anu","hi")),t("skip_sensitive_inputs",!X({tagName:"INPUT",type:"password",disabled:!1,readOnly:!1})&&!X({tagName:"INPUT",type:"number",disabled:!1,readOnly:!1})&&!X({tagName:"INPUT",type:"date",disabled:!1,readOnly:!1})&&X({tagName:"INPUT",type:"text",disabled:!1,readOnly:!1}),"ok");const n=e.filter((e=>e.ok)).length;return{module:"sds-ime-transliterate",version:"4.0.0",passed:n,total:e.length,ok:n===e.length,checks:e}}},ie();const fe={anu_apple:{title:"Anu 7.0 Apple (Official Telugu Apple Keyboard)",subtitle:"Positional DTP keys • h = Ottu/Vattu joiner • H = Pollu (్) • g = ం • G/\\ = ః",vowels:[["q","అ"],["e","ఆ"],["r","ఇ"],["w","ఈ"],["i","ఉ"],["p","ఊ"],["W","ఋ"],["E","ౠ"],["u","ఎ"],["o","ఏ"],["[","ఐ"],["t","ఒ"],["y","ఓ"],["]","ఔ"],["g","ం"],["G","ః"],["~","ఁ"],["W+l","ఌ"],["E+l","ౡ"],["'","ఽ"],["0","౦"],["1","౧"],["2","౨"],["3","౩"],["4","౪"],["5","౫"],["6","౬"],["7","౭"],["8","౮"],["9","౯"]], consonants:[["j","క"],["J","ఖ"],["x","గ"],["X","ఘ"],["R","ఙ"],["m","చ"],["M","ఛ"],["/","జ"],["?","ఝ"],["T","ఞ"],["z","ట"],["Z","ఠ"],["c","డ"],["C","ఢ"],["L","ణ"],["s","త"],["S","థ"],["d","ద"],["D","ధ"],["l","న"],[";","ప"],[":","ఫ"],["v","బ"],["V","భ"],["b","మ"],["n","య"],["k","ర"],["a","ల"],["f","వ"],["F","శ"],['"',"ష"],["'","స"],["B","హ"],["A","ళ"],["Y","క్ష"],["/+h+T","జ్ఞ"],["A+h+v","శ్ర"],["m+~","ౘ"],["/+~","ౙ"],["K","ఱ"]],guninthalu:[["j","క"],["je","కా"],["jr","కి"],["jw","కీ"],["ji","కు"],["jp","కూ"],["jW","కృ"],["jE","కౄ"],["ju","కె"],["jo","కే"],["j[","కై"],["jt","కొ"],["jy","కో"],["j]","కౌ"],["jH","క్"]],vattulu:[["h+j","క్క"],["h+J","ఖ్ఖ"],["h+x","గ్గ"],["h+X","ఘ్ఘ"],["h+R","ఙ్ఙ"],["h+m","చ్చ"],["h+M","ఛ్ఛ"],["h+/","జ్జ"],["h+?","ఝ్ఝ"],["h+T","ఞ్ఞ"],["h+z","ట్ట"],["h+Z","ఠ్ఠ"],["h+c","డ్డ"],["h+C","ఢ్ఢ"],["h+L","ణ్ణ"],["h+s","త్త"],["h+S","థ్థ"],["h+d","ద్ద"],["h+D","ధ్ధ"],["h+n","న్న"],["h+b","ప్ప"],["h+B","ఫ్ఫ"],["h+f","బ్బ"],["h+F","భ్భ"],["h+k","మ్మ"],["h+a","య్య"],["h+v","ర్ర"],["h+l","ల్ల"],["h+V","వ్వ"],["h+A","శ్శ"],["h+K","ష్ష"],["h+N","స్స"],["h+P","హ్హ"],["h+Q","ళ్ళ"],["j+h+K","క్ష"],["/+h+T","జ్ఞ"],["A+h+v","శ్ర"],["s+h+v+w","స్త్రీ"]],words:[["బా","ve","ba"],["బు","vi","bu"],["బే","vo","be"],["క్","jH","k"],["ద్మ","dhb","dma"],["బ్య","vhn","bya"],["త్ర","shk","tra"],["డ్గ","chx","dga"],["క్క","jhj","kka"],["గ్ని","xrhl","gni"],["అమ్మ","qbhb","amma"],["తెలుగు","suaixi","telugu"]]},anu_roma:{title:"Anu 7.0 Roma (Official Telugu Roma Keyboard)",subtitle:"Roman-mapped ANU keys • f = Ottu/Vattu joiner • F = Pollu (్) • M = ం • H = ః",vowels:[["A","అ"],["a","ఆ"],["i","ఇ"],["I","ఈ"],["u","ఉ"],["U","ఊ"],["~","ఋ"],["@","ౠ"],["e","ఎ"],["E","ఏ"],["`","ఐ"],["o","ఒ"],["O","ఓ"],["V","ఔ"],["M","ం"],["H","ః"]],consonants:[["k","క"],["K","ఖ"],["g","గ"],["G","ఘ"],["c","చ"],["C","ఛ"],["j","జ"],["J","ఝ"],["q","ట"],["Q","ఠ"],["w","డ"],["W","ఢ"],["N","ణ"],["t","త"],["T","థ"],["d","ద"],["D","ధ"],["n","న"],["p","ప"],["P","ఫ"],["b","బ"],["B","భ"],["m","మ"],["y","య"],["r","ర"],["l","ల"],["v","వ"],["S","శ"],["x","ష"],["s","స"],["h","హ"],["L","ళ"]],guninthalu:[["k","క"],["ka","కా"],["ki","కి"],["kI","కీ"],["ku","కు"],["kU","కూ"],["k~","కృ"],["k@","కౄ"],["ke","కె"],["kE","కే"],["k`","కై"],["ko","కొ"],["kO","కో"],["kV","కౌ"],["kF","క్"]],vattulu:[["kfk","క్క"],["tfr","త్ర"],["dfm","ద్మ"],["gifn","గ్ని"],["Amfm","అమ్మ"],["ilufl","ఇల్లు"]],words:[["అమ్మ","Amfm","amma"],["ఆవు","avu","aavu"],["ఇల్లు","ilufl","illu"],["తెలుగు","telugu","telugu"],["క్క","kfk","kka"],["త్ర","tfr","tra"],["ద్మ","dfm","dma"],["గ్ని","gifn","gni"]]},anu:{title:"Anu (Official Anu Script Manager 7.0)",subtitle:"Positional DTP typing • Press f + consonant for Vattu • Shift keys for Guninthalu",vowels:[["a","అ"],["A","ఆ"],["i","ఇ"],["I","ఈ"],["u","ఉ"],["U","ఊ"],["R","ఋ"],["RR","ౠ"],["e","ఎ"],["E","ఏ"],["Y","ఐ"],["o","ఒ"],["O","ఓ"],["V","ఔ"]],consonants:[["k","క"],["K","ఖ"],["g","గ"],["G","ఘ"],["c","చ"],["C","ఛ"],["j","జ"],["J","ఝ"],["t","త"],["T","థ"],["d","ద"],["D","ధ"],["n","న"],["p","ప"],["P","ఫ"],["b","బ"],["B","భ"],["m","మ"],["y","య"],["r","ర"],["l","ల"],["v","వ"],["s","స"],["S","శ"],["x","ష"],["h","హ"]],guninthalu:[["k","క"],["kA","కా"],["kQ","కి"],["kW","కీ"],["kE","కు"],["kR","కూ"],["kT","కృ"],["kY","కౄ"],["kU","కె"],["kI","కే"],["kO","కొ"],["kP","కో"],["kM","కం"],["kf","క్"]],vattulu:[["rtfn","రత్న"],["kfx","క్ష"],["j~","జ్ఞ"],["SfWr","శ్రీ"],["sftfrW","స్త్రీ"],["rf","ర్"]],words:[["రత్న","r + t + f + n","rtfn"],["శ్రీ","S + W + f + r","SWfr"],["కృష్ణ","k + T + x + f + N","kTxfN"],["అమృతం","a + m + T + t + M","amTtM"],["జ్ఞానం","j + f + ~ + A + n + M","jf~AnM"],["లక్ష్మి","l + k + Q + f + x + f + m","lkQfx"],["విద్యార్థి","v + Q + d + f + y + A + r + f + T + Q","vQdfyAr"],["తెలుగు","t + U + l + E + g + E","tUlEgE"],["నమస్కారం","n + m + s + f + k + A + r + M","nmsfkArM"]]},phonetic1:{title:"Phonetic Type 1 (Standard 100-Language Phonetic)",subtitle:"Type naturally in English letters — smart auto-cap handles Ratna, Vidyarthi, Amma, Anna automatically",vowels:[["a","అ"],["aa","ఆ"],["i","ఇ"],["ee","ఈ"],["u","ఉ"],["oo","ఊ"],["ru","ఋ"],["RR","ౠ"],["e","ఎ"],["E","ఏ"],["ai","ఐ"],["o","ఒ"],["O","ఓ"],["au","ఔ"]],consonants:[["ka","క"],["kha","ఖ"],["ga","గ"],["gha","ఘ"],["cha","చ"],["ja","జ"],["ta","త"],["tha","థ"],["da","ద"],["dha","ధ"],["na","న"],["pa","ప"],["pha","ఫ"],["ba","బ"],["bha","భ"],["ma","మ"],["ya","య"],["ra","ర"],["la","ల"],["va","వ"],["sa","స"],["sha","శ"],["shha","ష"],["ha","హ"]],guninthalu:[["ka","క"],["kaa","కా"],["ki","కి"],["kee","కీ"],["ku","కు"],["koo","కూ"],["kru","కృ"],["kRR","కౄ"],["ke","కె"],["kE","కే"],["ko","కొ"],["kO","కో"],["kam","కం"],["k","క్"]],vattulu:[["Ratna","రత్న"],["ksha","క్ష"],["jna","జ్ఞ"],["Shri","శ్రీ"],["stree","స్త్రీ"],["Amma","అమ్మ"]],words:[["రత్న","R + a + t + n + a","Ratna"],["శ్రీ","S + h + r + i","Shri"],["కృష్ణ","K + r + i + s + h + n + a","Krishna"],["అమృతం","A + m + r + u + t + h + a + m","Amrutham"],["జ్ఞానం","g + n + a + n + a + m","gnanam"],["లక్ష్మి","L + a + k + s + h + m + i","Lakshmi"],["విద్యార్థి","V + i + d + y + a + r + t + h + i","Vidyarthi"],["తెలుగు","t + e + l + u + g + u","telugu"],["నమస్కారం","n + a + m + a + s + k + a + r + a + m","namaskaram"]]},phonetic2:{title:"Phonetic Type 2 (Hybrid Phonetic + Anu Gunintham/Vattu)",subtitle:"Natural English consonants + instant Anu Shift-key guninthalu (Q/W/E/R/T/Y/U/I/O/P) & f-vattu speed keys",vowels:[["a","అ"],["aa","ఆ"],["i","ఇ"],["I","ఈ"],["u","ఉ"],["U","ఊ"],["ru","ఋ"],["RR","ౠ"],["e","ఎ"],["E","ఏ"],["ai","ఐ"],["o","ఒ"],["O","ఓ"],["au","ఔ"]],consonants:[["k","క"],["K","ఖ"],["g","గ"],["G","ఘ"],["c","చ"],["j","జ"],["t","త"],["T","థ"],["d","ద"],["D","ధ"],["n","న"],["p","ప"],["P","ఫ"],["b","బ"],["B","భ"],["m","మ"],["y","య"],["r","ర"],["l","ల"],["v","వ"],["s","స"],["S","శ"],["x","ష"],["h","హ"]],guninthalu:[["ka","క"],["kA","కా"],["kQ","కి"],["kW","కీ"],["kE","కు"],["kR","కూ"],["kT","కృ"],["kY","కౄ"],["kU","కె"],["kI","కే"],["kO","కొ"],["kP","కో"],["kam","కం"],["kf","క్"]],vattulu:[["Ratna / rtfn","రత్న"],["kfx","క్ష"],["jf~","జ్ఞ"],["SWfr / Shri","శ్రీ"],["sftfrW","స్త్రీ"],["Amma","అమ్మ"]],words:[["రత్న","Ratna  or  r+t+f+n","Ratna"],["శ్రీ","Shri  or  S+W+f+r","Shri"],["కృష్ణ","Krishna  or  k+T+x+f+N","Krishna"],["అమృతం","Amrutham  or  a+m+T+t+M","Amrutham"],["జ్ఞానం","gnanam  or  j+f+~+A+n+M","gnanam"],["లక్ష్మి","Lakshmi  or  l+k+Q+f+x","Lakshmi"],["విద్యార్థి","Vidyarthi","Vidyarthi"],["తెలుగు","telugu  or  t+U+l+E+g+E","telugu"],["నమస్కారం","namaskaram","namaskaram"]]}};function pe(e,t){const n=fe[t]?t:fe[K.mode]?K.mode:"phonetic2"===K.mode?"phonetic2":"phonetic1",a=fe[n],o=e.querySelector("#sdsImeGuideDynamicBody");if(!o)return;e.querySelectorAll("[data-guide-mode]").forEach((e=>{const t=e.getAttribute("data-guide-mode")===n;e.style.background=t?"#4f46e5":"#f1f5f9",e.style.color=t?"#ffffff":"#334155"}));const s=e=>e.map((([e,t])=>'<button type="button" data-tile-insert="'+t+'" class="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 text-left flex flex-col items-center min-w-[46px] cursor-pointer"><span class="text-sm font-bold text-slate-900">'+t+'</span><span class="text-[10px] font-mono text-indigo-600">'+e+"</span></button>")).join(""),i=a.words.map((([e,t,n])=>'<button type="button" data-tile-insert="'+e+'" class="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 flex items-center justify-between gap-2 text-left cursor-pointer"><span class="text-sm font-bold text-slate-900">'+e+'</span><span class="text-[10px] font-mono text-slate-600">'+t+"</span></button>")).join("");o.innerHTML='<div class="mb-2"><div class="text-xs font-bold text-indigo-700">'+a.title+'</div><div class="text-[11px] text-slate-600">'+a.subtitle+'</div></div><div class="mb-2"><div class="text-[10px] font-bold uppercase text-slate-500 mb-1">Vowels (అ–ఔ) — tap to insert</div><div class="flex flex-wrap gap-1">'+s(a.vowels)+'</div></div><div class="mb-2"><div class="text-[10px] font-bold uppercase text-slate-500 mb-1">Consonants (క–హ)</div><div class="flex flex-wrap gap-1">'+s(a.consonants)+'</div></div><div class="mb-2"><div class="text-[10px] font-bold uppercase text-slate-500 mb-1">Guninthalu (కా–క్, incl. కృ / కౄ / కే / కొ / కో)</div><div class="flex flex-wrap gap-1">'+s(a.guninthalu)+'</div></div><div class="mb-2"><div class="text-[10px] font-bold uppercase text-slate-500 mb-1">Vattulu &amp; Conjuncts</div><div class="flex flex-wrap gap-1">'+s(a.vattulu)+'</div></div><div class="mb-2"><div class="text-[10px] font-bold uppercase text-slate-500 mb-1">Worked Word Breakdowns</div><div class="grid grid-cols-1 sm:grid-cols-3 gap-1.5">'+i+"</div></div>",o.querySelectorAll("[data-tile-insert]").forEach((t=>{t.onclick=()=>{const n=e.querySelector("#sdsImeGuideSandbox");n&&(n.value+=t.getAttribute("data-tile-insert"),n.focus())}}))}window.__sdsIme&&(window.__sdsIme.version="4.0.0",window.__sdsIme.modes=["off","anu_apple","anu_roma","anu","phonetic","phonetic1","phonetic2"],window.__sdsIme.openGuide=function(e){let t=document.getElementById("sdsImeGuideModal");t&&t.remove(),t=document.createElement("div"),t.id="sdsImeGuideModal",t.className="fixed inset-0 bg-slate-900/55 z-[99996] flex items-center justify-center p-3",t.innerHTML='<div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden"><div class="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0"><div class="flex items-center gap-2 flex-wrap"><h3 class="text-sm font-bold text-slate-900">Interactive Visual Typing Guide</h3><div class="inline-flex flex-wrap gap-1"><button type="button" data-guide-mode="anu_apple" class="px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer">Anu 7.0 Apple</button><button type="button" data-guide-mode="anu_roma" class="px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer">Anu 7.0 Roma</button><button type="button" data-guide-mode="anu" class="px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer">Anu 7.0 Phonetic</button><button type="button" data-guide-mode="phonetic1" class="px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer">Phonetic Type 1</button><button type="button" data-guide-mode="phonetic2" class="px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer">Phonetic Type 2</button></div></div><button type="button" id="sdsImeGuideCloseBtn" class="px-2 py-0.5 rounded hover:bg-slate-200 text-slate-700 font-bold text-lg">&times;</button></div><div id="sdsImeGuideDynamicBody" class="p-4 overflow-y-auto flex-1"></div><div class="p-3 border-t border-slate-200 bg-slate-50 shrink-0"><div class="text-[11px] font-bold text-slate-700 mb-1">Live Practice Sandbox (type or tap any tile above)</div><input id="sdsImeGuideSandbox" type="text" autocorrect="off" autocapitalize="off" autocomplete="off" spellcheck="false" inputmode="text" placeholder="Try typing Ratna, Krishna, Vidyarthi..." class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-base text-slate-900" /></div></div>',document.body.appendChild(t),t.querySelector("#sdsImeGuideCloseBtn").onclick=()=>t.remove(),t.addEventListener("click",(e=>{e.target===t&&t.remove()})),t.querySelectorAll("[data-guide-mode]").forEach((e=>{e.onclick=()=>{const n=e.getAttribute("data-guide-mode");ce(n),pe(t,n)}}));const n=t.querySelector("#sdsImeGuideSandbox");return n&&($(n),n.addEventListener("input",(()=>{"off"===K.mode&&(K.mode="phonetic1")}))),pe(t,e||K.mode),t},window.__sdsIme.suppressIosAutocorrect=$,window.__sdsIme.setMode=function(e){ce(e||"off")},window.__sdsIme.setLang=function(e){me(e)},window.__sdsIme.setEnabled=function(e){e&&"off"===K.mode&&(K.mode="phonetic1"),e||(K.mode="off"),Z(),Y(),ie()})}();
;(function(){if(typeof document==="undefined"||document.getElementById("sdsV977ImeCss"))return;var s=document.createElement("style");s.id="sdsV977ImeCss";s.textContent="#sdsImePanel,#sdsImeFloatPanel,[id*=ImePanel]{z-index:9950!important}#sdsImePanel select,[id*=ImePanel] select{height:30px!important;font-size:12px!important;min-width:118px!important;padding:0 22px 0 8px!important}";document.head.appendChild(s);})();

;(function(){
  if(window.__sdsFullImeGuideV978) return;
  window.__sdsFullImeGuideV978 = true;
  const FULL_VOWELS = [
    ["a","అ"],["A","ఆ"],["i","ఇ"],["I","ఈ"],["u","ఉ"],["U","ఊ"],
    ["R","ఋ"],["RR","ౠ"],["e","ఎ"],["E","ఏ"],["ai","ఐ"],
    ["o","ఒ"],["O","ఓ"],["au","ఔ"],["M","అం"],["H","అః"]
  ];
  const FULL_CONSONANTS = [
    ["k","క"],["K","ఖ"],["g","గ"],["G","ఘ"],["~g","ఙ"],
    ["c","చ"],["C","ఛ"],["j","జ"],["J","ఝ"],["~j","ఞ"],
    ["T","ట"],["Th","ఠ"],["D","డ"],["Dh","ఢ"],["N","ణ"],
    ["t","త"],["th","థ"],["d","ద"],["dh","ధ"],["n","న"],
    ["p","ప"],["P","ఫ"],["b","బ"],["B","భ"],["m","మ"],
    ["y","య"],["r","ర"],["l","ల"],["v","వ"],["S","శ"],
    ["Sh","ష"],["s","స"],["h","హ"],["L","ళ"],["kSh","క్ష"],["rx","ఱ"]
  ];
  const ANU_APPLE_SHIFT = [
    ["q","ట"],["Q","ఠ"],["w","డ"],["W","ఢ"],["e","ె"],["E","ే"],
    ["r","ర"],["R","ృ"],["t","త"],["T","థ"],["y","య"],["Y","ై"],
    ["u","ు"],["U","ూ"],["i","ి"],["I","ీ"],["o","ొ"],["O","ో"],
    ["p","ప"],["P","ఫ"],["a","ా"],["A","ఆ"],["s","స"],["S","శ"],
    ["d","ద"],["D","ధ"],["f","్"],["F","ఋ"],["g","గ"],["G","ఘ"],
    ["h","హ"],["H","ః"],["j","జ"],["J","ఝ"],["k","క"],["K","ఖ"],
    ["l","ల"],["L","ళ"],["z","ఙ"],["Z","ఞ"],["x","ష"],["X","క్ష"],
    ["c","చ"],["C","ఛ"],["v","వ"],["V","ఔ"],["b","బ"],["B","భ"],
    ["n","న"],["N","ణ"],["m","మ"],["M","ం"]
  ];
  const FULL_GUNINTHALU = [
    ["k","క"],["ka","కా"],["ki","కి"],["kI","కీ"],["ku","కు"],["kU","కూ"],
    ["kR","కృ"],["kRR","కౄ"],["ke","కె"],["kE","కే"],["kai","కై"],
    ["ko","కొ"],["kO","కో"],["kau","కౌ"],["kM","కం"],["kH","కః"],["k^","క్"]
  ];
  const FULL_VATTULU = [
    ["kka","క్క"],["kya","క్య"],["kra","క్ర"],["kla","క్ల"],["kva","క్వ"],
    ["gya","గ్య"],["gra","గ్ర"],["cca","చ్చ"],["jja","జ్జ"],["j~na","జ్ఞ"],
    ["TTa","ట్ట"],["DDa","డ్డ"],["tta","త్త"],["tra","త్ర"],["tva","త్వ"],
    ["dda","ద్ద"],["dra","ద్ర"],["dva","ద్వ"],["nna","న్న"],["nya","న్య"],
    ["ppa","ప్ప"],["pra","ప్ర"],["mma","మ్మ"],["yya","య్య"],["rta","ర్త"],
    ["lla","ల్ల"],["vva","వ్వ"],["Sra","శ్ర"],["ShTa","ష్ట"],["sta","స్త"],
    ["stra","స్త్ర"],["hma","హ్మ"],["kSha","క్ష"]
  ];
  const FULL_NUMERALS = [
    ["0","౦"],["1","౧"],["2","౨"],["3","౩"],["4","౪"],
    ["5","౫"],["6","౬"],["7","౭"],["8","౮"],["9","౯"]
  ];
  const mkTiles = arr => arr.map(([k,v]) =>
    '<button type="button" data-tile-insert="'+v+'" class="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-indigo-50 flex flex-col items-center min-w-[44px] cursor-pointer"><span class="text-sm font-bold text-slate-900">'+v+'</span><span class="text-[10px] font-mono text-indigo-600">'+k+'</span></button>'
  ).join("");
  const injectFull = () => {
    const modalEl = document.getElementById("sdsImeGuideModal");
    const innerCard = modalEl ? (modalEl.querySelector(".overflow-y-auto") || modalEl.firstElementChild) : null;
    if(innerCard){ innerCard.style.maxHeight = "85vh"; innerCard.style.overflowY = "auto"; innerCard.style.width = "100%"; }
    const body = document.getElementById("sdsImeGuideDynamicBody") || document.getElementById("sdsImeChartGrid") || innerCard;
    if(!body || document.getElementById("sdsFullAnuChartV978")) return;
    const sec = document.createElement("div");
    sec.id = "sdsFullAnuChartV978";
    sec.className = "mt-3 pt-3 border-t border-slate-200 space-y-2.5";
    sec.innerHTML =
      '<div><div class="text-[10px] font-bold uppercase text-indigo-700 mb-1">Complete Vowels (అ–అః — 16/16)</div><div class="flex flex-wrap gap-1">'+mkTiles(FULL_VOWELS)+'</div></div>'+
      '<div><div class="text-[10px] font-bold uppercase text-indigo-700 mb-1">Complete Consonants (క–ఱ + క్ష — 36/36)</div><div class="flex flex-wrap gap-1">'+mkTiles(FULL_CONSONANTS)+'</div></div>'+
      '<div><div class="text-[10px] font-bold uppercase text-indigo-700 mb-1">Anu 7.0 Apple Full Key + Shift Map (52 Keys)</div><div class="flex flex-wrap gap-1">'+mkTiles(ANU_APPLE_SHIFT)+'</div></div>'+
      '<div><div class="text-[10px] font-bold uppercase text-indigo-700 mb-1">Complete Gunintalu / Matras (క–క్ — 17/17)</div><div class="flex flex-wrap gap-1">'+mkTiles(FULL_GUNINTHALU)+'</div></div>'+
      '<div><div class="text-[10px] font-bold uppercase text-indigo-700 mb-1">Complete Ottulu / Vattulu &amp; Conjuncts (33 Forms)</div><div class="flex flex-wrap gap-1">'+mkTiles(FULL_VATTULU)+'</div></div>'+
      '<div><div class="text-[10px] font-bold uppercase text-indigo-700 mb-1">Telugu Numerals (౦–౯ — 10/10)</div><div class="flex flex-wrap gap-1">'+mkTiles(FULL_NUMERALS)+'</div></div>';
    body.appendChild(sec);
    sec.querySelectorAll("[data-tile-insert]").forEach(btn => {
      btn.onclick = () => {
        const sb = document.getElementById("sdsImeGuideSandbox") || document.activeElement;
        if(sb && "value" in sb){ sb.value += btn.getAttribute("data-tile-insert"); sb.focus({preventScroll:!0}); }
      };
    });
  };
  if(window.__sdsIme && typeof window.__sdsIme.openGuide === "function"){
    const orig = window.__sdsIme.openGuide;
    window.__sdsIme.openGuide = function(mode){
      const m = orig.call(this, mode);
      if(m) m.style.zIndex = "9900";
      setTimeout(injectFull, 20);
      if(m) m.querySelectorAll("[data-guide-mode]").forEach(b => b.addEventListener("click", () => setTimeout(injectFull, 25)));
      return m;
    };
  }
  // Also observe DOM in case Typing Guide opens via panel button
  if(typeof MutationObserver !== "undefined"){
    new MutationObserver(() => {
      const m = document.getElementById("sdsImeGuideModal");
      if(m){ m.style.zIndex = "9900"; injectFull(); }
      const p = document.getElementById("sdsImePanel");
      if(p && !p.classList.contains("hidden") && parseInt(getComputedStyle(p).zIndex||"0",10) > 9900) p.style.zIndex = "9900";
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
})();



;(function(){
  if(typeof window==="undefined"||window.__sdsAnuAllFontsV982)return;
  window.__sdsAnuAllFontsV982=true;
  var GROUPS=[
    {label:"Telugu & Anu (22)",fallback:"'Noto Sans Telugu',sans-serif",fonts:[
      "Noto Sans Telugu","Noto Serif Telugu","Tiro Telugu","Anek Telugu","Mandali","Ramabhadra","Mallanna","NTR",
      "Potti Sreeramulu","Tenali Ramakrishna","Timmana","Sree Krushnadevaraya","Suranna","Suravaram","Peddana",
      "Dhurjati","Gidugu","Gurajada","Lakki Reddy","Chathura","Ramaraja","Akaya Telivigala"
    ]},
    {label:"Hindi / Devanagari / Sanskrit (14)",fallback:"'Noto Sans Devanagari',sans-serif",fonts:[
      "Noto Sans Devanagari","Noto Serif Devanagari","Tiro Devanagari Hindi","Tiro Devanagari Marathi",
      "Tiro Devanagari Sanskrit","Anek Devanagari","Hind","Poppins","Mukta","Teko","Rozha One","Kalam","Yatra One","Amita"
    ]},
    {label:"Tamil (9)",fallback:"'Noto Sans Tamil',sans-serif",fonts:[
      "Noto Sans Tamil","Noto Serif Tamil","Tiro Tamil","Anek Tamil","Hind Madurai","Catamaran","Arima","Kavivanar","Meera Inimai"
    ]},
    {label:"Kannada (6)",fallback:"'Noto Sans Kannada',sans-serif",fonts:[
      "Noto Sans Kannada","Noto Serif Kannada","Tiro Kannada","Anek Kannada","Baloo Tamma 2","Hubballi"
    ]},
    {label:"Malayalam (7)",fallback:"'Noto Sans Malayalam',sans-serif",fonts:[
      "Noto Sans Malayalam","Noto Serif Malayalam","Tiro Malayalam","Anek Malayalam","Manjari","Gayathri","Chilanka"
    ]},
    {label:"Bengali / Assamese (7)",fallback:"'Noto Sans Bengali',sans-serif",fonts:[
      "Noto Sans Bengali","Noto Serif Bengali","Tiro Bangla","Anek Bangla","Hind Siliguri","Baloo Da 2","Galada"
    ]},
    {label:"Gujarati (6)",fallback:"'Noto Sans Gujarati',sans-serif",fonts:[
      "Noto Sans Gujarati","Noto Serif Gujarati","Anek Gujarati","Hind Vadodara","Baloo Bhai 2","Rasa"
    ]},
    {label:"Punjabi / Gurmukhi (6)",fallback:"'Noto Sans Gurmukhi',sans-serif",fonts:[
      "Noto Sans Gurmukhi","Noto Serif Gurmukhi","Tiro Gurmukhi","Anek Gurmukhi","Mukta Mahee","Baloo Paaji 2"
    ]},
    {label:"Odia (4)",fallback:"'Noto Sans Oriya',sans-serif",fonts:[
      "Noto Sans Oriya","Noto Serif Oriya","Anek Odia","Baloo Bhaina 2"
    ]},
    {label:"Urdu (3)",fallback:"'Noto Nastaliq Urdu',serif",fonts:[
      "Noto Nastaliq Urdu","Noto Naskh Arabic","Gulzar"
    ]}
  ];
  var LOCAL_ANU_ALIASES=[
    "Anu 7.0","Anu Script","Nandi","Gowthami","Gautami","Vani","Eenadu","Priyadarshini","Priyaanka",
    "Pothana2000","Vemana2000","Latha","Siri","Raga","Chaya","Jyothi","Kala","Saraswati","Teja","Uma",
    "Varun","Deepika","Bhavana","Kavya","Madhuri","Nikhil","Padma","Rekha","Swapna","Triveni","Vidya"
  ];
  var ALL_WEB_FONTS=[];
  GROUPS.forEach(function(g){g.fonts.forEach(function(f){ALL_WEB_FONTS.push(f);});});
  var SEL_QUERY="#s3FontSelect,#s7FontSelect,#s7FontFamily,#s7FontFamilySelect,select[aria-label='Font Family'],select[title*='Font Family']";

  function loadGoogleIndicFonts(){
    GROUPS.forEach(function(g,idx){
      var id="sdsAnuFontsCss_"+idx;
      if(document.getElementById(id))return;
      var fams=g.fonts.map(function(f){return "family="+encodeURIComponent(f).replace(/%20/g,"+");}).join("&");
      var lk=document.createElement("link");
      lk.id=id;lk.rel="stylesheet";
      lk.href="https://fonts.googleapis.com/css2?"+fams+"&display=swap";
      document.head.appendChild(lk);
    });
  }
  function triggerLocalFontUpload(sel){
    var inp=document.createElement("input");
    inp.type="file";
    inp.accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2";
    inp.multiple=true;
    inp.onchange=async function(){
      var files=Array.from(inp.files||[]);
      for(var i=0;i<files.length;i++){
        var f=files[i];
        try{
          var fam=f.name.replace(/\.(ttf|otf|woff2?)$/i,"").trim()||("CustomAnuFont"+Date.now());
          var buf=await f.arrayBuffer();
          var ff=new FontFace(fam,buf);
          await ff.load();
          document.fonts.add(ff);
          document.querySelectorAll(SEL_QUERY).forEach(function(s){
            var grp=s.querySelector("optgroup[data-sds-custom-anu]");
            if(!grp){grp=document.createElement("optgroup");grp.label="Loaded Local Fonts";grp.setAttribute("data-sds-custom-anu","1");s.appendChild(grp);}
            var op=document.createElement("option");
            op.value="'"+fam+"', 'Noto Sans Telugu', sans-serif";
            op.textContent=fam+" (Local)";
            grp.appendChild(op);
          });
          if(sel){sel.value="'"+fam+"', 'Noto Sans Telugu', sans-serif";sel.dispatchEvent(new Event("change",{bubbles:true}));}
          if(window.__sdsDialog&&window.__sdsDialog.toast)window.__sdsDialog.toast("Loaded font: "+fam);
        }catch(err){
          if(window.__sdsDialog&&window.__sdsDialog.alert)window.__sdsDialog.alert("Could not load font "+f.name+": "+(err&&err.message?err.message:err));
        }
      }
    };
    inp.click();
  }
  function populateSelect(sel){
    if(!sel||sel.dataset.sdsAnuAllPopulated)return;
    sel.dataset.sdsAnuAllPopulated="1";
    // Remove previous Telugu-only optgroups if present
    sel.querySelectorAll("optgroup[data-sds-anu-grp]").forEach(function(g){g.remove();});
    GROUPS.forEach(function(g){
      var og=document.createElement("optgroup");
      og.label=g.label;
      og.setAttribute("data-sds-anu-grp","1");
      g.fonts.forEach(function(f){
        var op=document.createElement("option");
        op.value="'"+f+"', "+g.fallback;
        op.textContent=f;
        op.style.fontFamily="'"+f+"', "+g.fallback;
        og.appendChild(op);
      });
      sel.appendChild(og);
    });
    var gl=document.createElement("optgroup");
    gl.label="Local Anu / System Fonts (31)";
    gl.setAttribute("data-sds-anu-grp","1");
    LOCAL_ANU_ALIASES.forEach(function(f){
      var op=document.createElement("option");
      op.value="'"+f+"', 'Noto Sans Telugu', sans-serif";
      op.textContent=f+" (Local)";
      gl.appendChild(op);
    });
    sel.appendChild(gl);
    var gc=document.createElement("optgroup");
    gc.label="Custom Font Files";
    gc.setAttribute("data-sds-anu-grp","1");
    var upl=document.createElement("option");
    upl.value="__SDS_LOAD_LOCAL_FONT__";
    upl.textContent="+ Load Local Anu Font (.ttf/.otf/.woff2)...";
    gc.appendChild(upl);
    sel.appendChild(gc);
    sel.addEventListener("change",function(){
      if(sel.value==="__SDS_LOAD_LOCAL_FONT__"){sel.selectedIndex=0;triggerLocalFontUpload(sel);}
    },true);
  }
  function init(){
    loadGoogleIndicFonts();
    document.querySelectorAll(SEL_QUERY).forEach(populateSelect);
  }
  window.__sdsAnuFonts={groups:GROUPS,webFonts:ALL_WEB_FONTS,localAliases:LOCAL_ANU_ALIASES,loadLocalFont:triggerLocalFontUpload,refresh:init};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
  else init();
  setTimeout(init,400);
  if(typeof MutationObserver!=="undefined"){
    new MutationObserver(function(){document.querySelectorAll(SEL_QUERY).forEach(populateSelect);}).observe(document.documentElement,{childList:true,subtree:true});
  }
})();
