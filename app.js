/* C# Quiz runtime: router, topic loader, quiz engine, results review */
/* GPU class from the WebGL renderer string: 0 = fine, 1 = legacy GPU, 2 = software / no GPU. Read once, context released right away */
window.csqGPU=function(){if(window.csqGPU.v!=null)return window.csqGPU.v;var v=0;try{var c=document.createElement('canvas'),g=c.getContext('webgl')||c.getContext('experimental-webgl');if(!g)v=2;else{var x=g.getExtension('WEBGL_debug_renderer_info'),r=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)||'').toLowerCase(),h=r.match(/(?:^|[^u])hd graphics ?(\d*)/);
 if(/swiftshader|llvmpipe|softpipe|software|basic render/.test(r))v=2;
 else if(/mali-[2-4]\d\d|mali-t[6-8]|adreno[^\d]*(?:[2-4]\d\d|50\d)|powervr|sgx|vivante|videocore|intel.*gma|geforce [2-9]\d{2}m?\b|radeon hd [2-6]\d{3}/.test(r)||(h&&(!h[1]||(h[1].length===4&&+h[1]<5000))))v=1;
 var l=g.getExtension('WEBGL_lose_context');if(l)l.loseContext()}}catch(e){}return window.csqGPU.v=v};
/* Latin fonts are self-hosted (refine.css); only the Arabic subset comes from the web */
const FONT_AR="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&text=%20%21%22%23%24%25%26%27%28%29%2A%2B%2C-.%2F0123456789%3A%3B%3C%3D%3E%3F%40ABCDEFGHIJKLMNOPQRSTUVWXYZ%5B%5C%5D%5E_%60abcdefghijklmnopqrstuvwxyz%7B%7C%7D~%C2%B7%C3%97%D8%A3%D8%A4%D8%A5%D8%A6%D8%A7%D8%A8%D8%A9%D8%AA%D8%AC%D8%AD%D8%AE%D8%B1%D8%B2%D8%B3%D8%B4%D8%B5%D8%B6%D8%B7%D8%B8%D9%83%D9%84%D9%85%D9%86%D9%87%D9%88%D9%8A%E2%80%93%E2%80%94%E2%80%98%E2%80%99%E2%80%9C%E2%80%9D%E2%80%A2%E2%80%A6%E2%86%90%E2%86%92%E2%9C%93%E2%9C%97&display=swap";
let arabicRequested=false;
function loadFonts(){if(arabicRequested||(navigator.connection&&navigator.connection.saveData))return;arabicRequested=true;
  const e=document.createElement('link');e.rel='stylesheet';e.href=FONT_AR;document.head.appendChild(e)}
loadFonts();
/* topics and questions come from data/manifest.json + data/topics/*.json (see "data layer" below) */
const TOPICS=['All Lectures'];
const AIS=new Set(),SFS=new Set(),LECN={};   /* SFS: outside question banks (also in AIS, so they are labelled by name) */
   /* AIS: AI practice sets; LECN: lecture number shown for a topic id (defaults to the id) */
const isAI=k=>AIS.has(k),lecNo=k=>LECN[k]||k;
const TIDS=[0];   /* tab order, filled from the manifest */
const VALID=t=>Number.isInteger(t)&&t>=1&&t<TOPICS.length&&!!TOPICS[t];
const WS=s=>String(s).replace(/\s+/g,' ').trim();
const NORM=s=>WS(s).toLowerCase();
/* validate + normalise one question from the editor or a JSON file (accepts the exported format and the internal one) */
function norm(it){
  if(!it||typeof it!=='object'||Array.isArray(it))return{err:'not an object'};
  const q=String(it.question??it.q??'').trim();if(!q)return{err:'missing "question"'};
  const raw=it.options??it.o;if(!Array.isArray(raw))return{err:'"options" must be a list'};
  const o=raw.map(x=>x==null?'':String(x).trim());
  if(o.length<2||o.length>4||o.some(x=>!x))return{err:'needs 2–4 non-empty options'};
  if(new Set(o.map(WS)).size!==o.length)return{err:'options must all be different'};
  let a=-1;
  if(Number.isInteger(it.answer_index))a=it.answer_index;
  else if(typeof it.answer==='string'){const s=it.answer.trim();a=/^[A-Da-d]$/.test(s)?'ABCD'.indexOf(s.toUpperCase()):o.findIndex(x=>WS(x)===WS(s));if(a<0&&!/^[A-Da-d]$/.test(s))a=o.findIndex(x=>NORM(x)===NORM(s))}
  else if(Number.isInteger(it.a))a=it.a;
  if(!(a>=0&&a<o.length))return{err:'missing or invalid correct answer ("answer": "A"–"D", or "answer_index")'};
  let t=it.lecture??it.t;
  if(typeof t==='string'&&/^\d+$/.test(t.trim()))t=+t;
  if(!Number.isInteger(t)){const s=NORM(it.topic??'');const k=TOPICS.findIndex((x,i)=>i&&NORM(x)===s);t=k>0?k:-1}
  if(!VALID(t))return{err:'missing or invalid "lecture" (1–7, 9–11, 12 or 14)'};
  const c=it.code??it.c,e=it.explanation??it.e;
  const sr=it.source??it.s;return{q:{t,q,c:c==null?'':String(c).replace(/^\n+/,'').replace(/\s+$/,''),o,a,e:e==null?'':String(e).trim(),s:Array.isArray(sr)?sr.map(String):sr?[String(sr)]:[],l:it.l|0}};
}
const Q=[];   /* every question loaded so far, in bank order */
try{localStorage.removeItem('csq-questions')}catch(e){}
/* ---------- helpers ---------- */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],app=$('#app'),L='ABCD';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
/* Visual Studio style colouring: a small tokenizer that guesses types, methods and locals from context */
const RX=/(\/\/.*|\/\*[\s\S]*?\*\/)|((?:\$@|@\$|[$@])"(?:[^"]|"")*"|\$?"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)+')|(^[ \t]*#[a-z]+.*)|\b(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[fFdDmMlLuU]?|0[xX][0-9a-fA-F]+)\b|([A-Za-z_]\w*)/gm;
const SET=s=>new Set(s.split(' '));
const CTRL=SET('if else for foreach while do switch case break continue return goto throw try catch finally yield');
const KEYW=SET('abstract as base bool byte char checked class const decimal default delegate double dynamic enum event explicit extern false float get implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref sbyte sealed set short sizeof stackalloc static string struct this true typeof uint ulong unchecked unsafe ushort using value var virtual void volatile where nameof partial async await');
const BCL=SET('Console Convert Math String Int16 Int32 Int64 Boolean Char Single Double Decimal Byte Object Array ArrayList List Dictionary StringBuilder Exception Program DateTime Random Type Enumerable GC');
function hl(c){
  const user=new Set(),itf=new Set();
  c.replace(/\b(class|struct|interface|enum)\s+([A-Za-z_]\w*)/g,(m,k,n)=>{(k==='interface'?itf:user).add(n)});
  let o='',l=0,m;RX.lastIndex=0;
  const span=(k,t)=>t.split('\n').map(x=>`<span class="t-${k}">${esc(x)}</span>`).join('\n');
  while((m=RX.exec(c))){
    o+=esc(c.slice(l,m.index));l=RX.lastIndex;
    let k=m[1]?'c':m[2]?'s':m[3]?'p':m[4]?'n':'';
    const w=m[5];
    if(w){
      const pre=c.slice(Math.max(0,m.index-40),m.index),post=c.slice(l,l+60);
      const dot=/\.\s*$/.test(pre);
      if(CTRL.has(w))k='f';
      else if(KEYW.has(w)&&!dot)k='k';
      else if(itf.has(w)||/^I[A-Z]/.test(w))k='i';
      else if(/^\s*\(/.test(post))k=/\bnew\s+$/.test(pre)||(user.has(w)&&!dot)?'y':'m';
      else if(user.has(w)||(!dot&&(BCL.has(w)||/\bnew\s+$/.test(pre)||/^(\[[\],]*\])?\s+(?!is\b|as\b|in\b)[A-Za-z_]/.test(post)||(/^[A-Z]/.test(w)&&/^\./.test(post)))))k='y';
      else k=dot?'d':'v';
    }
    o+=span(k,m[0]);
  }
  return o+esc(c.slice(l));
}
const code=c=>c?`<div class="cw"><button class="cp zm" data-act="zoom" aria-label="Open code in focus view" title="Focus view (V)">${icon('max')}</button><button class="cp" data-act="copy" aria-label="Copy code" title="Copy code">${icon('copy')}</button><pre class="code"><code>${hl(c).split('\n').map(l=>'<span class="cl"></span>'+l).join('\n')}</code></pre></div>`:'';
var STV=0,FACTORY=false;const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){if(FACTORY)return false;try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){if(typeof toast==='function'&&!store._w){store._w=1;setTimeout(()=>{store._w=0},30000);toast('Storage is full, so progress may not be saved. Discard old saved quizzes.')}return false}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
for(const k of Object.keys(store))if(k!=='get'&&typeof store[k]==='function'){const f=store[k];store[k]=function(){STV++;return f.apply(store,arguments)}}
const best=()=>store.get('csq-best')||{};
const saveBest=(k,p)=>{const b=best();if(!(b[k]>=p)){b[k]=p;store.set('csq-best',b);return true}return false};
const SK='csq-stars',WK='csq-wrong',QK='csq-qstat',HK='csq-hist',KM=new WeakMap();
const obj=k=>{const v=store.get(k);return v&&typeof v==='object'&&!Array.isArray(v)?v:{}};
function qid(q){let k=KM.get(q);if(k)return k;const s=WS(q.q)+'\u0001'+WS(q.c||'')+'\u0001'+q.o.map(WS).sort().join('\u0002');let a=0x811c9dc5,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}k=(a>>>0).toString(36)+(b>>>0).toString(36);KM.set(q,k);return k}
const ST=new Set((()=>{const v=store.get(SK);return Array.isArray(v)?v.filter(x=>typeof x==='string'):[]})());
const isStar=q=>ST.has(qid(q)),saveStars=()=>store.set(SK,[...ST]),starQs=()=>Q.filter(isStar);
function track(q,ok){const w=obj(WK),id=qid(q);if(!ok)w[id]=0;else if(id in w){if(++w[id]>=2)delete w[id]}else return;store.set(WK,w)}
const wrongQs=()=>{const w=obj(WK);return Q.filter(q=>qid(q) in w)};
const isFinal=q=>(q.s||[]).some(x=>/^Final/i.test(x));
const pool=k=>Q.filter(q=>(k?q.t===k:!isAI(q.t))&&(!U.finalOnly||isFinal(q)));
const total=()=>M?M.totalQuestions:0;
const countOf=k=>!M?0:k?(M.topics.find(t=>t.id===k)||{count:0}).count:lectureTotal('count');
const finOf=k=>!M?0:k?(M.topics.find(t=>t.id===k)||{finals:0}).finals|0:lectureTotal('finals');
const cntF=k=>U.finalOnly?finOf(k):countOf(k);
const LB=t=>isAI(t)?TOPICS[t]:'Lec '+lecNo(t);
const ICON={
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  palette:'<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-1.2-1-1.5-1-2.6 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.600 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7.500" r="1"/><circle cx="15.5" cy="8" r="1"/>',
  on:'<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  off:'<path d="M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6"/>',
  flag:'<path d="M5 21V4h13l-3 4.500 3 4.500H5"/>',
  book:'<path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6.500A2.500 2.500 0 0 0 4 20.500 2.500 2.500 0 0 0 6.500 21H20"/>',
  play:'<rect x="3" y="5" width="18" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  folder:'<path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  note:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.500-3.500"/>',
  star:'<path d="m12 3 2.700 5.600 6.100.9-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.9z"/>',
  copy:'<rect x="9" y="9" width="11" height="11" rx="2.500"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  check:'<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  retry:'<path d="M3 12a9 9 0 1 0 3-6.700L3 8"/><path d="M3 3v5h5"/>',
  chev:'<path d="m6 9 6 6 6-6"/>',
  repeat:'<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>',
  max:'<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  wrap:'<path d="M3 6h18M3 12h15a3 3 0 0 1 0 6h-4m0 0 2-2m-2 2 2 2M3 18h5"/>',
  back:'<path d="M19 12H5m6-6-6 6 6 6"/>',
  fwd:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  grid:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  cut:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>'
};
const ICON0={
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  palette:'<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-1.2-1-1.5-1-2.6 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.600 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10.5" cy="7.500" r="1"/><circle cx="15.5" cy="8" r="1"/>',
  on:'<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  off:'<path d="M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6"/>',
  flag:'<path d="M5 21V4h13l-3 4.500 3 4.500H5"/>',
  book:'<path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6.500A2.500 2.500 0 0 0 4 20.500 2.500 2.500 0 0 0 6.500 21H20"/>',
  play:'<rect x="3" y="5" width="18" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  folder:'<path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  note:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>'
};
for(const k in ICON0)if(!ICON[k])ICON[k]=ICON0[k];
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const SRC_C={'Sanfoundry':['var(--accent)','🧩','From the Sanfoundry C# question set'],'Mid Term':['var(--ty)','🎓','Mid-term exam question'],'AI generated':['var(--accent)','✨','AI-generated practice question'],'Lecture':['var(--ok)','📚','From the lecture material']};
const SRC=q=>(q.s||[]).map(x=>{const c=SRC_C[x]||['var(--warn)','📝','This question appeared in the '+x+' exam'];return `<span class="tag" style="--c:${c[0]}" title="${esc(c[2])}">${esc(x)}</span>`}).join('');
const GLYPH={0:'C#',1:'var x;',2:'(int)x',3:'if &amp;&amp; for',4:'int[,]',5:'"text"',6:'ref out',7:'{ get; }',9:'class',10:': base()',11:'override',13:'interface',12:'AI',14:'AI',15:'SF'};
const DESC=k=>SFS.has(k)?'From sanfoundry.com, not from our course':isAI(k)?'AI-written code &amp; theory (<span lang="ar">نظري</span>) practice on all lectures':k?esc(TOPICS[k]):'Every course lecture combined';
const NAME=k=>k?LB(k):'All Lectures';
/* the course lectures only: no outside bank, no AI sets */
const lectureTotal=key=>!M?0:M.topics.reduce((a,t)=>a+(t.ai||t.bank?0:t[key]|0),0);
/* recurring: identical question text (plus identical code) appearing more than once in the bank */
const RKC=new WeakMap();const rk=q=>{let k=RKC.get(q);if(k===undefined){k=NORM(q.q)+'\u0001'+NORM(q.c||'');RKC.set(q,k)}return k};
const RECN=new Map();   /* filled as topics load; the counts are bank-wide, computed by split_bank.py */
const isRec=q=>RECN.has(rk(q));
const recB=q=>isRec(q)?`<span class="rec" title="This question appears ${RECN.get(rk(q))} times in the bank">◆ Recurring</span>`:'';

/* ---------- settings ---------- */
const THEMES=[
 ['fusion','Fusion','#ebeef2','#b4c8de','fusion','#ded5cb'],
 ['midnight','Midnight','#000000','#24323f','classic','#1c3b4a'],['daylight','Daylight','#ebeef2','#b4c8de','classic','#ded5cb'],
 ['light','Light','#f4f6fb','#46688f','classic','#cbd9e6','flat'],['dark','Dark','#16181d','#5b7fa6','classic','#2b2f36','flat'],['amoled','AMOLED Black','#000000','#5b7fa6','classic','#1c1c1c','flat'],
 ['fusion-dark','Fusion Dark','#000000','#f4f8ff','fusion','#3b4152']];
/* Fusion Dark is the Fusion look with data-tone="dark": same layout and stylesheet, different colours */
const themeAttr=n=>n==='fusion-dark'?'fusion':n;
const shownTheme=()=>{const d=document.documentElement.dataset;return d.tone==='dark'?'fusion-dark':d.theme};
/* flat, opaque, no-blur themes: the lightest on GPU and battery, never auto-downgraded */
const FLAT=['light','dark','amoled'];
/* themes that were removed: a saved choice moves to the closest remaining one */
const RETIRED={aurora:'midnight',ocean:'midnight','classic-indigo':'dark'};
const GROUPS=[['fusion','New mix'],['classic','Classic glass'],['flat','Flat · light & dark (fastest)']];
const lookOf=n=>(THEMES.find(t=>t[0]===n)||THEMES[1])[4],look=()=>lookOf(U.theme);
const swatch=t=>`radial-gradient(circle at 20% 20%,${t[3]},transparent 70%),radial-gradient(circle at 90% 90%,${t[5]},transparent 70%),${t[2]}`;
const themeList=(attr)=>GROUPS.filter(g=>THEMES.some(t=>(t[6]||t[4])===g[0])).map(g=>`<span class="tgrp">${g[1]}</span>`+THEMES.filter(t=>(t[6]||t[4])===g[0]).map(t=>`<button class="topt ${attr?'':'th'}" ${attr?`role="menuitemradio" data-act="tpick" data-v="${t[0]}"`:`role="radio" data-theme-pick="${t[0]}" aria-pressed="${U.theme===t[0]}"`} aria-checked="${U.theme===t[0]}"><span class="sww" style="background:${swatch(t).replace(COLOR_RE,c=>tintColor(c,U.hue))}"></span>${t[1]}</button>`).join('')).join('');
let CUR=null;
/* classic and Fusion each own a stylesheet set; only the active look's sheets are switched on */
function applyLook(){const l=look(),on={'css-crit':l==='classic',appcss:l==='classic',cssfx:l==='fusion'};
  for(const id in on){const m=on[id]?'all':'not all',e=document.getElementById(id);if(e&&e.media!==m)e.media=m}
  document.documentElement.dataset.look=l;if(l==='fusion')document.documentElement.style.background='';}
const LITE=()=>tier()==='lite';
const rafEv=fn=>{let e0=null,q=0;return e=>{e0=e;if(q)return;q=requestAnimationFrame(()=>{q=0;fn(e0)})}};
/* effects canvas resolution: DPR clamped per tier (2 high, 1.5 otherwise), times FXR, a dynamic resolution scale that drops 0.15 a step while frames run under 45 fps */
let FXR=1;const FXD=()=>Math.max(.75,Math.min(tier()==='high'?2:1.5,devicePixelRatio||1)*FXR);
const MO=()=>U.motion&&!LITE();
const FS=[.9,1,1.12,1.25,1.4],CS=[12,13.5,15,17.5,21,26];
/* theme default: phones follow the system setting with the two fastest themes (Light, or AMOLED Black in dark mode)
   until a theme is picked by hand (themeUser); everything else (PCs) starts on Fusion Dark */
const DARK_MQ=matchMedia('(prefers-color-scheme: dark)');
const phoneDefault=()=>DARK_MQ.matches?'amoled':'light';
const U={qm:'full',qmUser:false,fs:1,strip:true,theme:window.IS_PHONE?phoneDefault():'fusion-dark',themeUser:false,pd:true,finalOnly:false,hue:289,hd:true,sound:true,vol:60,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,auto:false,isound:true,mode:'practice',len:0,cfs:2,cwrap:false};
(()=>{const r=store.get('csq-ui');if(!r)return;
  const th=RETIRED[r.theme]||r.theme;if(THEMES.some(t=>t[0]===th))U.theme=th;
  /* saves from before the flag: a theme that differs from the old defaults was picked by hand */
  U.themeUser=typeof r.themeUser==='boolean'?r.themeUser:!(!th||th==='light'||(r.pd!==true&&th==='fusion'));
  if(!U.themeUser)U.theme=window.IS_PHONE?phoneDefault():'fusion-dark';
  for(const k of ['sound','motion','auto','strip','isound'])if(typeof r[k]==='boolean')U[k]=r[k];
  if(/^(auto|full|balanced|lite)$/.test(r.qm))U.qm=r.qm;
  /* older saves have no flag: anything other than the default 'full' must have been picked by hand */
  U.qmUser=typeof r.qmUser==='boolean'?r.qmUser:U.qm!=='full';
  if(r.vol>=0&&r.vol<=100)U.vol=+r.vol;
  if(Number.isInteger(r.fs)&&r.fs>=0&&r.fs<=4)U.fs=r.fs;
  if(r.mode==='exam'||r.mode==='practice')U.mode=r.mode;
  /* a saved 0 from before the teal default is just the old default, so it moves over once; any other pick is kept */
  if(Number.isInteger(r.hue)&&r.hue>=0&&r.hue<360&&(r.hd===true||r.hue))U.hue=r.hue;
  if([0,10,20,40].includes(r.len))U.len=r.len;
  if(Number.isInteger(r.cfs)&&r.cfs>=0&&r.cfs<=5)U.cfs=r.cfs;if(typeof r.cwrap==='boolean')U.cwrap=r.cwrap;if(typeof r.finalOnly==='boolean')U.finalOnly=r.finalOnly;
})();
const saveUI=()=>store.set('csq-ui',U);
/* ---------- accent colour ----------
   The stylesheets are written in blue; the wheel (and the teal default) turns only the hue of that family, in OKLCH: lightness and strength stay as designed, so contrast and the
   feel of each theme hold for every pick. Greens, reds, ambers and the code colouring are left alone. U.hue 0 = original blue, 289 = default teal. */
const COLOR_RE=/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|rgba?\([\d.,\s%\/]+\)/gi;
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,gam=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
function tintColor(str,shift){
  if(!shift)return str;
  let r,g,b,a=1;
  if(str[0]==='#'){let h=str.slice(1);if(h.length<5)h=[...h].map(x=>x+x).join('');[r,g,b]=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));if(h.length===8)a=parseInt(h.slice(6),16)/255}
  else{const n=str.match(/[\d.]+%?/g);if(!n||n.length<3)return str;[r,g,b]=n.slice(0,3).map(Number);if(n[3])a=parseFloat(n[3])/(n[3].endsWith('%')?100:1)}
  [r,g,b]=[r,g,b].map(v=>lin(v/255));
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  const L=.2104542553*l+.793617785*m-.0040720468*s,A=1.9779984951*l-2.428592205*m+.4505937099*s,B=.0259040371*l+.7827717662*m-.808675766*s;
  const C=Math.hypot(A,B),H=(Math.atan2(B,A)*180/Math.PI+360)%360;
  if(C<.012||H<180||H>305)return str;
  const t=(H+shift)*Math.PI/180;
  const rgb=c=>{const x=c*Math.cos(t),y=c*Math.sin(t),l=(L+.3963377774*x+.2158037573*y)**3,m=(L-.1055613458*x-.0638541728*y)**3,s=(L-.0894841775*x-1.291485548*y)**3;
    return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]};
  const fits=v=>v.every(x=>x>=-.001&&x<=1.001);
  let out=rgb(C);
  if(!fits(out)){let lo=0,hi=C;for(let i=0;i<12;i++){const mid=(lo+hi)/2;if(fits(rgb(mid)))lo=mid;else hi=mid}out=rgb(lo)}   /* out of screen range: soften, keep lightness */
  const v=out.map(x=>Math.round(gam(Math.min(1,Math.max(0,x)))*255));
  return a<1?`rgba(${v.join(',')},${+a.toFixed(3)})`:'#'+v.map(x=>x.toString(16).padStart(2,'0')).join('');
}
const TINTED=[],SCANNED=new WeakSet();let tintNow=0;
/* a rule that reads back with empty values cannot be rewritten without losing declarations, so it is left as it is */
function scanRules(list){for(const rule of list){
  if(rule.style&&!(rule instanceof CSSFontFaceRule)){const css=rule.style.cssText;COLOR_RE.lastIndex=0;if(COLOR_RE.test(css)&&!/:\s*;/.test(css))TINTED.push([rule.style,css])}
  if(rule.cssRules&&rule.cssRules.length)scanRules(rule.cssRules)}}
/* a declaration list with the code-colouring variables (--t-*, --vs-*) left untouched */
const tintCss=(css,shift)=>css.split(/;(?=\s*[-a-z]+\s*:|\s*$)/i).map(d=>/^\s*--(t|vs)-/.test(d)?d:d.replace(COLOR_RE,c=>tintColor(c,shift))).join(';');
function applyTint(){
  const h=U.hue;if(!h&&!tintNow)return;
  const from=TINTED.length;
  for(const sh of document.styleSheets){if(SCANNED.has(sh))continue;try{scanRules(sh.cssRules);SCANNED.add(sh)}catch(e){}}
  for(let i=h===tintNow?from:0;i<TINTED.length;i++){const[st,css]=TINTED[i];st.cssText=h?tintCss(css,h):css}
  if(h!==tintNow){tintNow=h;PAL=null;SPR.clear();BGC.sync()}
}
addEventListener('load',()=>applyTint());
queueMicrotask(()=>applyTint());
/* the wheel itself: the top of the ring is the original blue */
const WHEEL_BASE='#46688f';
const wheelView=()=>`<div class="field hue"><span>Accent colour</span><div class="huerow"><div class="wheel" tabindex="0" role="slider" aria-label="Accent colour" aria-valuemin="0" aria-valuemax="359" aria-valuenow="${U.hue}" aria-valuetext="${U.hue?'Turned '+U.hue+' degrees from the original':'Original blue'}" style="background:conic-gradient(${Array.from({length:25},(_,i)=>tintColor(WHEEL_BASE,i*15%360)).join(',')})"><i style="--a:${U.hue}deg;background:${tintColor(WHEEL_BASE,U.hue)}"></i><b style="background:${tintColor(WHEEL_BASE,U.hue)}"></b></div><button class="btn sm" type="button" data-hue-reset>Original blue</button></div></div>`;
function wireWheel(w){
  const el=w.querySelector('.wheel');if(!el)return;let raf=0;
  const paint=()=>{const c=tintColor(WHEEL_BASE,U.hue),i=el.querySelector('i');i.style.setProperty('--a',U.hue+'deg');i.style.background=el.querySelector('b').style.background=c;el.setAttribute('aria-valuenow',U.hue);el.setAttribute('aria-valuetext',U.hue?'Turned '+U.hue+' degrees from the original':'Original blue')};
  const set=h=>{U.hue=((Math.round(h)%360)+360)%360;paint();if(!raf)raf=requestAnimationFrame(()=>{raf=0;applyTint()})};
  const done=()=>{saveUI();applyTint();w.querySelectorAll('.themes').forEach(t=>t.innerHTML=themeList())};
  const at=e=>{const r=el.getBoundingClientRect();set(Math.atan2(e.clientX-r.left-r.width/2,r.top+r.height/2-e.clientY)*180/Math.PI)};
  el.addEventListener('pointerdown',e=>{e.preventDefault();el.focus({preventScroll:true});el.setPointerCapture(e.pointerId);at(e)});
  el.addEventListener('pointermove',e=>{if(el.hasPointerCapture(e.pointerId))at(e)});
  el.addEventListener('pointerup',done);el.addEventListener('pointercancel',done);
  el.addEventListener('keydown',e=>{const d={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5}[e.key];if(d===undefined&&e.key!=='Home')return;e.preventDefault();e.stopPropagation();set(d===undefined?0:U.hue+d);done()});
  w.querySelector('[data-hue-reset]').addEventListener('click',()=>{set(0);done();SFX.pick()});
}

function applyUI(){
  const d=document.documentElement;d.dataset.theme=themeAttr(U.theme);if(U.theme==='fusion-dark')d.dataset.tone='dark';else delete d.dataset.tone;applyLook();PAL=null;SPR.clear();BGC.sync();d.classList.toggle('still',!MO());d.classList.toggle('lite',LITE());d.style.setProperty('--fs',FS[U.fs]);applyTint();
  const t=THEMES.find(x=>x[0]===U.theme);$('meta[name=theme-color]').content=t[2];
  const was=CUR;CUR=look();if(was&&was!==CUR){stopFx();render()}
  const b=$('#snd');b.innerHTML=icon(U.sound?'on':'off');b.setAttribute('aria-pressed',U.sound);b.title=U.sound?'Mute sounds (M)':'Turn sounds on (M)';b.setAttribute('aria-label',b.title);
}

/* ---------- sound (synthesised, no audio files) ---------- */
let AC=null,OUT=null,BUS=null; /* BUS: set only while the intro's sounds are being scheduled */
function audio(){
  if(!U.sound)return null;
  try{
    if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();OUT=AC.createGain();OUT.connect(AC.destination)}
    if(AC.state==='suspended')AC.resume();
    clearTimeout(audio._t);audio._t=setTimeout(()=>{try{if(AC.state==='running')AC.suspend()}catch(e){}},9000);
    OUT.gain.value=U.vol/100;return AC;
  }catch(e){return null}
}
function tone(f,at=0,dur=.12,type='sine',vol=.16,to){
  const c=audio();if(!c)return;
  const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(BUS||OUT);o.start(t);o.stop(t+dur+.03);
}
const SFX={
  tap:()=>tone(520,0,.07,'sine',.09,720),
  pick:()=>{tone(440,0,.09,'triangle',.12);tone(660,.05,.1,'triangle',.09)},
  ok:s=>{const m=Math.pow(2,Math.min(s||0,10)/12);[523,659,784].forEach((f,i)=>tone(f*m,i*.075,.24,'sine',.15));tone(1568*m,.22,.3,'sine',.05)},
  bad:()=>{tone(220,0,.18,'sawtooth',.06,160);tone(165,.14,.28,'sawtooth',.06,110)},
  next:()=>tone(300,0,.13,'sine',.08,620),
  back:()=>tone(620,0,.13,'sine',.08,300),
  flag:()=>{tone(880,0,.08,'square',.04);tone(1175,.07,.12,'square',.04)},
  cut:()=>[900,700,500].forEach((f,i)=>tone(f,i*.06,.08,'triangle',.09)),
  start:()=>[392,523,659,784].forEach((f,i)=>tone(f,i*.065,.2,'triangle',.11)),
  win:()=>{[523,659,784,1047,784,1047].forEach((f,i)=>tone(f,i*.11,.3,'triangle',.13));[262,330,392].forEach(f=>tone(f,.66,.8,'sine',.09))},
  done:()=>[392,494,587].forEach((f,i)=>tone(f,i*.12,.35,'sine',.13)),
  star:()=>[988,1319,1760].forEach((f,i)=>tone(f,i*.05,.16,'sine',.07))
};

/* ---------- effects ---------- */
const fx=$('#fx'),cx=fx.getContext('2d');let bits=[],raf=0,lastT=0;
/* quality tier: html[data-q] = high | balanced | lite (set in <head>, tuned by tune() below) */
function tier(){return document.documentElement.dataset.q||'balanced'}
/* run work after the next frame has painted (keeps taps responsive); the timeout covers hidden tabs */
const later=f=>{let d=0;const go=()=>{if(!d){d=1;f()}};requestAnimationFrame(()=>setTimeout(go,0));setTimeout(go,250)};
/* restart a CSS animation without forcing a synchronous layout (replaces remove/offsetWidth/add) */
function replay(el,cls){if(!el)return;if(!el.classList.contains(cls)){el.classList.add(cls);return}
  const a=el.getAnimations?el.getAnimations().filter(x=>x.animationName):[];
  if(a.length){a.forEach(x=>{x.cancel();x.play()});return}
  el.classList.remove(cls);requestAnimationFrame(()=>el.classList.add(cls))}
/* theme colours for particles, read once per theme instead of per burst */
let PAL=null;const pal=()=>PAL||(PAL=(()=>{const cs=getComputedStyle(document.documentElement),g=v=>cs.getPropertyValue(v).trim();
  return{b:['--accent','--accent-h','--gold','--ok','--ink','--ink-3'].map(g),c:['--accent','--gold','--ink','--accent'].map(g)}})());
/* code-glyph sprites: each glyph/colour pair is drawn once, then copied with drawImage (fillText every frame is slow) */
const SPR=new Map();if(document.fonts)document.fonts.addEventListener('loadingdone',()=>SPR.clear());
function sprite(t,c){const k=t+'\n'+c;let o=SPR.get(k);if(o)return o;
  const r=2,f='700 16px "JetBrains Mono",monospace',m=cx.font=f,w=Math.ceil(cx.measureText(t).width)+6,h=24,cv=document.createElement('canvas');
  cv.width=w*r;cv.height=h*r;const g=cv.getContext('2d');g.scale(r,r);g.font=f;g.textAlign='center';g.fillStyle=c;g.fillText(t,w/2,18);
  o={c:cv,w,h,b:18};SPR.set(k,o);return o}
const fxSize=()=>{const dpr=FXD();clearTimeout(idleFx.t);if(fx.width!==Math.round(innerWidth*dpr)||fx.height!==Math.round(innerHeight*dpr)){fx.width=innerWidth*dpr;fx.height=innerHeight*dpr}};
const fxN=n=>Math.ceil(n*(tier()==='high'?1:.6)*(FXR<.8?.75:1));
let fxWin=0,fxSlow=0;
function fxBudget(ms){fxWin+=ms;if(ms>22.2)fxSlow+=ms;if(fxWin<900)return;const r=fxSlow/fxWin;fxWin=fxSlow=0;
  if(r>.5&&FXR>.55){FXR=Math.max(.55,Math.round((FXR-.15)*100)/100);fxSize()}else if(r<.08&&FXR<1){FXR=Math.min(1,FXR+.05);fxSize()}}
function burst(x,y,n,power){
  if(!MO())return;
  fxSize();const cols=pal().b;
  const T=['{ }',';','=>','++','==','C#','true','&&','( )','[ ]','var','</>'];
  for(let k=0,N=fxN(n);k<N;k++){const a=Math.random()*Math.PI*2,v=(Math.random()*.7+.3)*power;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-power*.55,r:Math.random()*6,vr:(Math.random()-.5)*.25,s:11+Math.random()*9,t:T[Math.random()*T.length|0],c:cols[Math.random()*cols.length|0],life:1,d:.008+Math.random()*.012})}
  if(!raf)raf=requestAnimationFrame(tick);
}
/* physics are scaled by real elapsed time (dt = 1 at 60 fps), so particles keep the same speed and
   lifetime on a 30 fps phone and on a 120 Hz screen instead of playing in slow or fast motion */
function tick(now){
  const ms=lastT?now-lastT:16.667,dt=Math.min(4,ms/16.667);lastT=now;if(ms>60)jank();if(lastT&&ms<250)fxBudget(ms);
  const dpr=FXD();cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,fx.width,fx.height);
  bits=bits.filter(p=>p.life>0&&p.y<innerHeight+40);
  for(const p of bits){
    p.x+=(p.vx+(p.k?Math.sin(p.life*22+p.r)*.7:0))*dt;p.y+=p.vy*dt;p.vy+=.22*dt;p.vx*=Math.pow(.985,dt);p.r+=p.vr*dt;p.life-=p.d*dt;
    const co=Math.cos(p.r)*dpr,si=Math.sin(p.r)*dpr;cx.globalAlpha=Math.max(0,Math.min(1,p.life*1.6));
    if(p.k){const sy=Math.cos(p.r*1.6);cx.setTransform(co,si,-si*sy,co*sy,p.x*dpr,p.y*dpr);cx.fillStyle=p.c;cx.fillRect(-p.w/2,-p.h/2,p.w,p.h)}
    else{const z=p.s/16,o=sprite(p.t,p.c);cx.setTransform(co*z,si*z,-si*z,co*z,p.x*dpr,p.y*dpr);cx.drawImage(o.c,-o.w/2,-o.b,o.w,o.h)}
  }
  cx.globalAlpha=1;
  if(bits.length)raf=requestAnimationFrame(tick);else{raf=0;lastT=0;idleFx()}
}
function confetti(x,y,n=40,power=9){
  if(!MO())return;
  fxSize();const cols=pal().c;
  for(let k=0,N=fxN(n);k<N;k++){const a=-Math.PI/2+(Math.random()-.5)*2,v=(.45+Math.random()*.55)*power;bits.push({k:1,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:Math.random()*6,vr:(Math.random()-.5)*.3,w:5+Math.random()*5,h:3+Math.random()*4,c:cols[Math.random()*cols.length|0],life:1,d:.011+Math.random()*.005})}
  if(!raf)raf=requestAnimationFrame(tick);
}
/* keep the canvas allocated for 5 s after an effect so the next burst does not reallocate a full-screen buffer */
function idleFx(){cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,fx.width,fx.height);clearTimeout(idleFx.t);idleFx.t=setTimeout(()=>{if(!raf)fx.width=fx.height=1},5000)}
function stopFx(){bits=[];cancelAnimationFrame(raf);raf=0;lastT=0;clearTimeout(idleFx.t);cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,fx.width,fx.height);fx.width=fx.height=1}
const bump=el=>replay(el,'bump');
/* 3.2 balanced tier: the three colour blobs drawn into a ~128 px canvas stretched over the screen, ~24 fps */
var BGC=(()=>{const bg=$('.bg');if(!bg)return{sync(){}};const cv=document.createElement('canvas');cv.className='bgc';bg.append(cv);bg.classList.add('cv');
  const g=cv.getContext('2d');let raf=0,last=0,cols=null,op=.5,L=null,t0=performance.now();
  const F=[{c:[11,1],dx:12,dy:8,s:1.16,dur:24,del:0,rev:0},{c:['W+3',37],dx:12,dy:8,s:1.16,dur:31,del:0,rev:1},{c:[43,'H+9'],dx:12,dy:8,s:1.16,dur:28,del:0,rev:0}];
  const C=[{c:[13,3],dx:14,dy:9,s:1.18,dur:24,del:0,rev:0},{c:['W-1',39],dx:14,dy:9,s:1.18,dur:31,del:-9,rev:1},{c:[45,'H+5'],dx:14,dy:9,s:1.18,dur:28,del:-4,rev:0}];
  const rgb=c=>{g.fillStyle='#000';g.fillStyle=c;const v=g.fillStyle;if(v[0]==='#')return[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)).join(',');const m=v.match(/[\d.]+/g);return m?m.slice(0,3).join(','):'0,0,0'};
  const RM=matchMedia('(prefers-reduced-motion: reduce)');let vis=null;
  /* phones: the mesh is baked ONCE per theme into a small canvas (a GPU texture the browser just stretches) and never redrawn, so it costs no JS or shader time per frame */
  const PH=!!window.IS_PHONE;let bakedW=0;
  const on=()=>(PH?tier()!=='lite':tier()==='balanced')&&!document.hidden&&(vis===null?(vis=getComputedStyle(bg).display!=='none'):vis);
  function colours(){const l=document.documentElement.dataset.look,cs=getComputedStyle(document.documentElement);L=l==='fusion'?F:C;
    const noir=document.documentElement.dataset.tone==='dark';
    cols=(l==='fusion'&&noir?['#59658c','#4b4d60','#31566a']:['--b1','--b2','--b3'].map(v=>cs.getPropertyValue(v).trim()||'#5b5ff5')).map(rgb);
    op=l==='fusion'&&noir?.46:parseFloat(cs.getPropertyValue('--blob'))||.55}
  function draw(now){const W=innerWidth,H=innerHeight,vm=Math.max(W,H)/100,cw=PH?256:128,ch=Math.max(1,Math.round(cw*H/W)),k=cw/W;
    if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}
    g.clearRect(0,0,cw,ch);const t=(now-t0)/1000,mo=!PH&&U.motion&&!RM.matches;
    L.forEach((b,i)=>{let f=0;if(mo){const raw=(t-b.del)/b.dur,cyc=Math.floor(raw);f=raw-cyc;if(cyc%2)f=1-f;if(b.rev)f=1-f;f=f*f*(3-2*f)}
      const px=v=>typeof v==='string'?(v[0]==='W'?W:H)+parseFloat(v.slice(1))*vm:v*vm;
      const x=(px(b.c[0])+b.dx*vm*f)*k,y=(px(b.c[1])+b.dy*vm*f)*k,r=31*Math.SQRT2*.66*vm*(1+(b.s-1)*f)*k;
      const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${cols[i]},${op})`);gr.addColorStop(1,`rgba(${cols[i]},0)`);g.fillStyle=gr;g.fillRect(0,0,cw,ch)})}
  /* the blobs move ~5 px a second, so 15 fps is visually identical to 60; a timer between frames keeps the main thread asleep */
  let tmo=0;
  function loop(now){raf=0;if(!on())return;last=now;draw(now);bakedW=innerWidth;if(!PH&&U.motion&&!RM.matches)tmo=setTimeout(()=>{tmo=0;raf=requestAnimationFrame(loop)},62)}
  function sync(){cancelAnimationFrame(raf);clearTimeout(tmo);raf=tmo=0;vis=null;if(!on())return;colours();last=0;raf=requestAnimationFrame(loop)}
  document.addEventListener('visibilitychange',sync);addEventListener('resize',()=>{if(!on())return;if(PH&&Math.abs(innerWidth-bakedW)<40)return;/* phone: the browser UI bar showing/hiding must not trigger a re-bake */if(!L)colours();draw(performance.now());bakedW=innerWidth});
  return{sync}})();
function toast(t){$$('.toast').forEach(e=>e.remove());const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),2400)}
const toTop=()=>scrollTo({top:0,behavior:MO()?'smooth':'auto'});

/* ---------- overlays ---------- */
let closeOv=null;
function overlay(html,onClose){
  if(closeOv)closeOv();
  const prev=document.activeElement,w=document.createElement('div');w.className='ov';w.innerHTML=html;document.body.append(w);
  $$('.wrap,.dock').forEach(e=>e.inert=true);
  const close=v=>{if(closeOv!==close)return;closeOv=null;w.remove();$$('.wrap,.dock').forEach(e=>e.inert=false);if(prev&&prev.isConnected)prev.focus({preventScroll:true});if(onClose)onClose(v===true)};
  closeOv=close;
  w.addEventListener('click',e=>{if(e.target===w||e.target.closest('[data-close]'))close();else if(e.target.closest('[data-yes]'))close(true)});
  const f=w.querySelector('[data-focus]');if(f)f.focus();
  return w;
}
/* short label for a topic: whole comma-separated parts (commas inside brackets do not split) while they fit */
const shortTitle=t=>{const p=[];let d=0,cur='';for(const ch of String(t)){if(ch==='(')d++;else if(ch===')')d=Math.max(0,d-1);if(ch===','&&!d){p.push(cur.trim());cur=''}else cur+=ch}p.push(cur.trim());let o=p[0];for(let i=1;i<p.length&&(o+', '+p[i]).length<=44;i++)o+=', '+p[i];return o};
const ask=(title,text,yes)=>new Promise(res=>overlay(`<div class="glass modal" role="alertdialog" aria-modal="true" aria-labelledby="dt"><h2 id="dt">${title}</h2><p>${text}</p><div class="acts"><button class="btn" data-close data-focus>Cancel</button><button class="btn p" data-yes>${yes}</button></div></div>`,res));
function settings(){
  const w=overlay(`<div class="glass modal sheet" role="dialog" aria-modal="true" aria-labelledby="st">
    <div class="head"><h2 id="st">Settings</h2><button class="ib" data-close aria-label="Close settings">${icon('x')}</button></div>
    <div class="sw"><span>Language</span><div class="seg" role="group" aria-label="Language"><button type="button" data-lang="en" lang="en">English</button><button type="button" data-lang="ar" lang="ar">العربية</button></div></div>
    <div class="field"><span>Theme</span><div class="themes">${themeList()}</div><p class="theme-perf-warn" role="note">⚠️ This theme uses heavier visual effects that may reduce frame rates or increase battery usage on mobile and low-end devices. Dark (Full graphics) is recommended for best performance.</p></div>
    ${wheelView()}
    <label class="sw">Sound effects<input type="checkbox" data-ui="sound" ${U.sound?'checked':''} data-focus></label>
    <label class="field"><span>Volume</span><input type="range" min="0" max="100" value="${U.vol}" data-vol></label>
    <div class="sw"><span>Text size</span>${stepper()}</div>
    <label class="sw">Animations<input type="checkbox" data-ui="motion" ${U.motion?'checked':''}></label>
    <label class="sw">Go to next question automatically<input type="checkbox" data-ui="auto" ${U.auto?'checked':''}></label>
    <div class="sw"><span>Graphics<small style="display:block;opacity:.7;font-size:.85em">${gfxNote()}</small></span><div class="seg" role="group" aria-label="Graphics quality">${[['auto','Auto'],['full','Full'],['balanced','Balanced'],['lite','Lite']].map(([v,l])=>`<button data-qm="${v}" aria-pressed="${gfxOn(v)}">${l}</button>`).join('')}</div></div>
    <label class="sw">Startup animation sound<input type="checkbox" data-ui="isound" ${U.isound?'checked':''}></label>
    <button class="btn" data-replay>Replay startup animation</button>
    <button class="btn" data-tour>Replay tutorial</button>
    <div class="field pwa"><span>Install</span><button class="btn p" type="button" id="install-btn" data-install hidden>Install app</button><p class="tip-ios" id="ios-install-tip" hidden>On iPhone / iPad: tap <b>Share</b>, then <b>Add to Home Screen</b>.</p><p class="tip-ios" id="installed-badge" hidden>✓ Installed. You are using the app.</p></div>
    <div class="danger"><h3>Danger zone</h3><button class="btn btn-danger" type="button" data-act="confirm-reset">Reset All Progress…</button><button class="btn btn-danger" type="button" data-act="factory-reset">Factory reset…</button><p class="tip-ios">Factory reset erases everything, including settings and the tutorial, as if you were opening the site for the first time.</p></div>
    <p class="by">Made by <b>MohamedElshora</b> · v3</p>
  </div>`);
  w.querySelector('[data-replay]').addEventListener('click',()=>{closeOv();playIntro(true)});
  w.querySelector('[data-tour]').addEventListener('click',()=>{closeOv();setTimeout(()=>startTour(true),250)});
  w.querySelector('[data-install]').addEventListener('click',promptAppInstall);
  w.querySelector('[data-act="confirm-reset"]').addEventListener('click',resetAll);
  w.querySelector('[data-act="factory-reset"]').addEventListener('click',factoryReset);
  updateInstallUI();wireWheel(w);
  w.addEventListener('click',e=>{const g=e.target.closest('[data-qm]');if(g){setQM(g.dataset.qm,true);w.querySelectorAll('[data-qm]').forEach(x=>x.setAttribute('aria-pressed',x===g));const sm=g.closest('.sw').querySelector('small');if(sm)sm.textContent=gfxNote();SFX.pick();return}const b=e.target.closest('[data-theme-pick]');if(!b)return;const pick=b.dataset.themePick;
    if(themeCost(pick)>themeCost(U.theme)){const y=w.querySelector('.modal').scrollTop;chooseTheme(pick,()=>{settings();const m=document.querySelector('.ov .modal');m.scrollTop=y;m.querySelector(`[data-theme-pick="${U.theme}"]`)?.focus({preventScroll:true})});return}
    setTheme(pick);w.querySelectorAll('[data-qm]').forEach(x=>x.setAttribute('aria-pressed',gfxOn(x.dataset.qm)));{const sm=w.querySelector('[data-qm]')?.closest('.sw').querySelector('small');if(sm)sm.textContent=gfxNote()}w.querySelectorAll('.th').forEach(x=>{x.setAttribute('aria-pressed',x===b);x.setAttribute('aria-checked',x===b)})});
  w.addEventListener('change',e=>{const k=e.target.dataset.ui;if(k){U[k]=e.target.checked;saveUI();applyUI();if(k==='motion'&&!MO())stopFx();SFX.pick()}else if('vol'in e.target.dataset)SFX.pick()});
  w.addEventListener('input',e=>{if('vol'in e.target.dataset){U.vol=+e.target.value;saveUI()}});
}
/* 0 = flat themes, 1 = glass, 2 = Fusion. Moving up a level asks first. */
const themeCost=n=>FLAT.includes(n)?0:GLASS.includes(n)?1:2;
const themeName=n=>(THEMES.find(t=>t[0]===n)||[])[1];
function chooseTheme(n,done){
  if(themeCost(n)<=themeCost(U.theme)){setTheme(n);done(true);return}
  SFX.tap();
  overlay(`<div class="glass modal heavy" role="alertdialog" aria-modal="true" aria-labelledby="hvt" aria-describedby="hvd">
    <div class="hv-ic" aria-hidden="true">!</div><h2 id="hvt">${themeName(n)} is a heavier theme</h2>
    <div id="hvd"><p>It uses ${themeCost(n)===2?'the most':'more'} blur, glow and movement than ${themeName(U.theme)}. On phones and older computers it can:</p>
    <ul><li>Stutter or lag while scrolling and answering</li><li>Drain the battery faster</li><li>Make the device run warm</li></ul>
    <p>Light, Dark and AMOLED Black are the fastest.</p></div>
    <div class="acts"><button class="btn p" data-close data-focus>Keep ${themeName(U.theme)}</button><button class="btn" data-yes>Switch to ${themeName(n)}</button></div></div>`,
    yes=>{if(yes)setTheme(n);done(yes)});
}
function setTheme(n){U.themeUser=true;const d=document.documentElement;d.classList.add('theme-switching');U.theme=n;saveUI();applyUI();if(FLAT.includes(n)&&U.qm!=='lite')setTier('high');else if(window.IS_PHONE||U.qm==='balanced')applyQM();SFX.pick();requestAnimationFrame(()=>requestAnimationFrame(()=>d.classList.remove('theme-switching')))}
function themeMenu(open){
  const p=$('#pop');p.hidden=!open;$('#thm').setAttribute('aria-expanded',open);
  if(!open)return;
  p.innerHTML=themeList(true);
  p.querySelector('[aria-checked=true]').focus();
}
document.addEventListener('click',e=>{if(!$('#pop').hidden&&!e.target.closest('#pop,#thm'))themeMenu(false)},true);
function toggleSound(){U.sound=!U.sound;saveUI();applyUI();SFX.pick();toast(U.sound?'Sounds on':'Sounds off')}

/* ---------- state ---------- */
const S={lbl:'',mf:'all',view:'home',topic:0,shuffle:false,qs:[],i:0,ans:[],flags:[],cuts:{},fifty:3,streak:0,top:0,mode:'practice',kind:'new',t0:0,el:0,tm:null,at:null,prog:null,map:false,filter:'all',record:false};
const exam=()=>S.mode==='exam';
const score=()=>S.ans.reduce((s,a,k)=>s+(a===S.qs[k].a?1:0),0);
const answered=()=>S.ans.filter(a=>a!==null).length;
const secs=()=>(Date.now()-S.t0)/1000|0;

/* ---------- save progress (this browser only) ---------- */
const PK='csq-progress',FK='csq-prefs',SVK='csq-saves',SVN=10;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let SAVES=[];
/* saved quizzes keep only question ids + option order (v3); old full-copy saves (v2) are converted on load */
let BANK=null;const SLIM=new WeakMap();
const bank=()=>BANK||(BANK=new Map(Q.map(q=>[qid(q),q])));
function slimOf(qs){
  let c=SLIM.get(qs);if(c!==undefined)return c;
  const B=bank(),ids=[],ord=[];c=null;
  ok:{for(const q of qs){
    const b=B.get(qid(q));if(!b||b.o.length!==q.o.length)break ok;
    const used=new Set(),p=[];
    for(const t of q.o){const j=b.o.findIndex((x,n)=>!used.has(n)&&WS(x)===WS(t));if(j<0)break ok;used.add(j);p.push(j)}
    if(p[q.a]!==b.a)break ok;
    ids.push(qid(q));ord.push(p.join(''))}
    c={ids:ids.join(','),ord:ord.join(',')}}
  SLIM.set(qs,c);return c;
}
function toStored(r){
  const sl=slimOf(r.qs);
  const o={v:sl?3:2,id:r.id,ts:r.ts,lbl:r.lbl,topic:r.topic,shuffle:r.shuffle,i:r.i,ans:r.ans,el:r.el,mode:r.mode,kind:r.kind,flags:r.flags,cuts:r.cuts,fifty:r.fifty,streak:r.streak,top:r.top};
  if(sl){o.ids=sl.ids;o.ord=sl.ord}else o.qs=r.qs;
  return o;
}
function expand(r){
  if(!r||r.v!==3||typeof r.ids!=='string'||typeof r.ord!=='string')return null;
  const B=bank(),ids=r.ids.split(','),ord=r.ord.split(',');
  if(ids.length!==ord.length||ids.length>5000)return null;
  const qs=ids.map((id,k)=>{const b=B.get(id),p=ord[k];if(!b||p.length!==b.o.length)return null;
    const idx=[...p].map(Number);if(idx.some(j=>!(j>=0&&j<b.o.length))||new Set(idx).size!==idx.length)return null;
    return{...b,o:idx.map(j=>b.o[j]),a:idx.indexOf(b.a)}});
  return{...r,v:2,qs};
}
const persistSaves=()=>store.set(SVK,SAVES.map(toStored));
function saveProg(){
  if(S.view!=='quiz')return;
  const i=SAVES.findIndex(x=>x.id===S.id);
  if(!S.ans.some(a=>a!==null)){if(i>=0){SAVES.splice(i,1);persistSaves()}return}
  const r={v:2,id:S.id,ts:Date.now(),lbl:S.lbl,topic:S.topic,shuffle:S.shuffle,i:S.i,ans:[...S.ans],el:secs(),qs:S.qs,mode:S.mode,kind:S.kind,flags:[...S.flags],cuts:{...S.cuts},fifty:S.fifty,streak:S.streak,top:S.top};
  if(i>=0)SAVES[i]=r;else SAVES.unshift(r);
  SAVES.sort((a,b)=>b.ts-a.ts);
  while(SAVES.length>SVN){const o=SAVES.pop();toast('Oldest saved quiz removed: '+(o.lbl||NAME(o.topic)))}
  persistSaves();
}
function clearProg(){const i=SAVES.findIndex(x=>x.id===S.id);if(i>=0){SAVES.splice(i,1);persistSaves()}}
function loadSaves(){
  const v=store.get(SVK),A=[];
  (Array.isArray(v)?v:[]).forEach(x=>{const r=loadProg(x);if(r&&!A.some(y=>y.id===r.id))A.push(r)});
  const o=loadProg(store.get(PK));if(o&&!A.some(y=>y.id===o.id))A.push(o);
  A.sort((a,b)=>b.ts-a.ts);return A.slice(0,SVN);
}
/* drop the removed GPT Test questions (topic 13) from a quiz saved earlier */
function prune(r){
  if(!r||!Array.isArray(r.qs)||!Array.isArray(r.ans)||!r.qs.some(x=>!x||x.t===13))return r;
  const keep=r.qs.map((_,k)=>k).filter(k=>r.qs[k]&&r.qs[k].t!==13),at=k=>keep.indexOf(k),cuts={};
  for(const k in r.cuts||{})if(at(+k)>=0)cuts[at(+k)]=r.cuts[k];
  return{...r,topic:r.topic===13?0:r.topic,qs:keep.map(k=>r.qs[k]),ans:keep.map(k=>r.ans[k]),flags:(r.flags||[]).map(at).filter(k=>k>=0),cuts,i:Math.max(0,Math.min(keep.length-1,keep.filter(k=>k<r.i).length))};
}
function loadProg(raw){
  try{
    const r=prune(raw&&raw.v===3?expand(raw):raw);
    if(!r||r.v!==2||!Array.isArray(r.qs)||!r.qs.length||r.qs.length>5000||!Array.isArray(r.ans)||r.ans.length!==r.qs.length)return null;
    if(r.qs.some(x=>!x||typeof x.q!=='string'||!Array.isArray(x.o)||x.o.some(s=>typeof s!=='string')||!VALID(x.t)))return null;
    if(r.qs.map(norm).some(x=>!x.q))return null;
    const qs=r.qs.map(x=>({t:x.t|0,q:x.q,c:typeof x.c==='string'?x.c:'',o:[...x.o],a:x.a,e:typeof x.e==='string'?x.e:'',s:Array.isArray(x.s)?x.s.map(String):[],l:x.l|0}));
    if(!r.ans.every((a,k)=>a===null||(Number.isInteger(a)&&a>=0&&a<qs[k].o.length)))return null;
    if(!(Number.isInteger(r.i)&&r.i>=0&&r.i<qs.length)||!(r.topic===0||VALID(r.topic))||!(r.el>=0))return null;
    const cuts={};if(r.cuts&&typeof r.cuts==='object')for(const k in r.cuts)if(qs[k]&&Array.isArray(r.cuts[k]))cuts[k]=r.cuts[k].filter(j=>Number.isInteger(j)&&j!==qs[k].a);
    return{v:2,topic:r.topic|0,shuffle:!!r.shuffle,i:r.i,ans:r.ans,el:r.el|0,qs,mode:r.mode==='exam'?'exam':'practice',kind:['missed','star','wrong','search','lec','weak','recur'].includes(r.kind)?r.kind:'new',lbl:typeof r.lbl==='string'?r.lbl.slice(0,80):'',
      flags:Array.isArray(r.flags)?r.flags.filter(k=>Number.isInteger(k)&&k>=0&&k<qs.length):[],cuts,fifty:r.fifty>=0&&r.fifty<=3?r.fifty|0:3,streak:r.streak>0?r.streak|0:0,top:r.top>0?r.top|0:0,id:typeof r.id==='string'&&r.id?r.id.slice(0,24):uid(),ts:Number.isFinite(r.ts)?r.ts:Date.now()};
  }catch(e){return null}
}
const savePrefs=()=>store.set(FK,{topic:S.topic,shuffle:S.shuffle,ns:1});
function loadPrefs(){const r=store.get(FK);if(r){if(Number.isInteger(r.topic)&&(r.topic===0||VALID(r.topic)))S.topic=r.topic;if(r.ns&&typeof r.shuffle==='boolean')S.shuffle=r.shuffle}}
function startTimer(){
  clearInterval(S.tm);
  S.tm=setInterval(()=>{const s=secs(),e=$('#tm'),e2=$('#tm2');if(e)e.textContent=fmt(s);if(e2)e2.textContent=fmt(s);if(e&&MO())replay(e,'tk');if(s%15===0)saveProg()},1000);
}
const stopTimers=()=>{clearInterval(S.tm);clearTimeout(S.at)};
function resume(id){
  const r=SAVES.find(x=>x.id===id);if(!r)return;
  Object.assign(S,{id:r.id,topic:r.topic,shuffle:r.shuffle,qs:r.qs,ans:[...r.ans],i:r.i,mode:r.mode,kind:r.kind,flags:[...r.flags],cuts:{...r.cuts},fifty:r.fifty,streak:r.streak,top:r.top,lbl:r.lbl||'',mf:'all',view:'quiz',map:false,t0:Date.now()-r.el*1000});
  SFX.start();startTimer();render();toTop();
}
function begin(list,kind,lbl,at){
  S.qs=list.map(q=>{const ord=S.shuffle?shuf(q.o.map((_,k)=>k)):q.o.map((_,k)=>k);return{...q,o:ord.map(k=>q.o[k]),a:ord.indexOf(q.a)}});
  Object.assign(S,{id:uid(),i:at||0,ans:Array(S.qs.length).fill(null),flags:[],cuts:{},fifty:3,streak:0,top:0,view:'quiz',map:false,kind:kind||'new',lbl:lbl||'',mf:'all',t0:Date.now()});
  SFX.start();startTimer();saveProg();render();toTop();
}
async function startNew(){
  const k=S.topic;if(!await withData(k)||S.topic!==k)return;
  let l=pool(S.topic);if(!l.length){toast(U.finalOnly?'No past-final questions in this topic. Turn off the filter or pick another topic.':'No questions here yet.');return}if(S.shuffle)l=shuf(l);if(U.len)l=l.slice(0,U.len);
  S.mode=U.mode;begin(l);
}
async function finish(){
  clearTimeout(S.at);
  const u=S.ans.length-answered();
  if(u&&!await ask('Finish now?',u+(u===1?' question is':' questions are')+' still unanswered. Unanswered questions count as skipped.','Finish quiz'))return;
  if(S.view!=='quiz')return;
  S.el=secs();clearProg();stopTimers();S.view='result';S.filter='all';try{commit()}catch(e){}
  if(exam()){let n=0;S.top=0;S.ans.forEach((a,k)=>{n=a===S.qs[k].a?n+1:0;S.top=Math.max(S.top,n)})}
  const p=Math.round(score()/S.qs.length*100),old=best()[S.topic];
  S.record=!S.lbl&&S.qs.length>=5&&saveBest(S.topic,p)&&old!=null;
  render();toTop();
  if(p>=75)SFX.win();else SFX.done();
  confetti(innerWidth/2,innerHeight*.34,40);if(S.record)setTimeout(()=>{if(S.view==='result')confetti(innerWidth/2,innerHeight*.34,40,11)},380);
}
function home(){
  if(S.view==='quiz'){const had=S.ans.some(a=>a!==null);saveProg();if(had)toast('Progress saved. Resume any time.')}
  stopTimers();stopFx();S.view='home';SFX.back();render();toTop();
}

/* ---------- home ---------- */
const exam2=()=>U.mode==='exam';
const count=()=>{const p=cntF(S.topic);return U.len?Math.min(U.len,p):p};
function cfgLines(){
  const s=v=>`<span class="t-s">"${esc(v)}"</span>`,k=v=>`<span class="t-k">${v}</span>`;
  return [`${k('var')} quiz = ${k('new')} Quiz`,'{',`    Topic     = ${s(NAME(S.topic))},`,`    Questions = <span class="t-n">${count()}</span>,`,`    Mode      = Mode.${exam2()?'Exam':'Practice'},`,`    Shuffle   = ${k(S.shuffle)}`,'};','quiz.Start();<span class="caret"></span>'];
}
const seg=(name,opts,cur,label,cls)=>`<div class="seg ${cls||''}" role="group" aria-label="${label}">${opts.map(o=>`<button data-act="${name}" data-v="${o[0]}" aria-pressed="${o[0]===cur}">${o[1]}</button>`).join('')}</div>`;
const startLabel=()=>`Start ${exam2()?'exam':'practice'} · ${count()} ${count()===1?'question':'questions'}`;
/* dropdown: lectures only. A web or AI set picked from the list shows as a placeholder, never as a choice */
const lecOptions=()=>(isAI(S.topic)?'<option value="" selected disabled hidden>Chosen from the list</option>':'')+[0,...TIDS.filter(k=>k&&!isAI(k))].map(k=>`<option value="${k}" ${S.topic===k?'selected':''}>${k?esc(`Lec ${lecNo(k)}: ${shortTitle(TOPICS[k])}`):'All lectures'}</option>`).join('');
const setupBody=()=>`<div class="field"><span id="lecl">Lecture</span><select id="lec" data-set="topic" aria-labelledby="lecl">${lecOptions()}</select></div>
      <pre class="code cfg" aria-hidden="true"><code>${cfgLines().map(l=>`<span class="ln">${l}</span>`).join('')}</code></pre>
      <div class="field"><span>Show answers</span>${seg('mode',[['practice','<b>Practice</b><small>after each question</small>'],['exam','<b>Exam</b><small>at the end</small>']],U.mode,'Show answers','two')}</div>
      <div class="field"><span>How many questions</span>${seg('len',[[10,'10'],[20,'20'],[40,'40'],[0,'All']],U.len,'How many questions')}</div>
      <label class="sw"><span lang="ar" dir="rtl">خلط ترتيب الأسئلة والإجابات</span><input type="checkbox" data-set="shuffle" ${S.shuffle?'checked':''}></label>
      <label class="sw"><span>Past final-exam questions only</span><input type="checkbox" data-set="finalOnly" ${U.finalOnly?'checked':''}></label>
      <button class="btn p big" data-act="start">${startLabel()}</button>
      <p class="hint">Practise buttons use the same answer timing, count and shuffle.</p>`;
function classicHome(){
  const b=best();
  return `<div class="view">
  <div class="intro"><h1>Ready to practise C#?</h1><p>${total().toLocaleString('en-US')} multiple-choice questions for Programming Language (CSE 141). Pick a topic, set up your quiz and start.</p>
    <nav class="links" aria-label="Resources">
      <a href="https://www.sanfoundry.com/1000-csharp-questions-answers/" target="_blank" rel="noopener noreferrer">${icon('book')}Sanfoundry 1000 C# MCQs</a>
      <a href="https://youtube.com/playlist?list=PLvhsOkzINhqhMZlFdUCA0HraU6ZMoO46j&amp;si=jz0TYrlRTdw7HnH1" target="_blank" rel="noopener noreferrer">${icon('play')}Lectures playlist (YouTube)</a>
      <a href="https://drive.google.com/drive/folders/1iIMeX4yhpNLzv3mgZFPPEuJkBkgjpJ0V?usp=drive_link" target="_blank" rel="noopener noreferrer">${icon('folder')}Sections (Google Drive)</a>
      <a href="https://drive.google.com/drive/folders/16HgLsUMHoYJ5y6k7EqOOpyv06er15Akc?usp=drive_link" target="_blank" rel="noopener noreferrer">${icon('note')}<span lang="ar" dir="rtl">ملخصات</span> (Google Drive)</a>
    </nav>
  </div>
  ${tiles()}
  <div id="savesbox">${savesView()}</div>
  <div class="home">
    <div class="topics" role="group" aria-label="Topics">${TIDS.map(k=>{const c=`<button class="card ${S.topic===k?'on':''}" data-act="topic" data-v="${k}" aria-pressed="${S.topic===k}">
      <span class="glyph" aria-hidden="true">${GLYPH[k]}</span><strong>${NAME(k)}</strong><span class="d" dir="auto">${DESC(k)}</span>
      <span class="f"><span>${cntF(k)} questions</span>${b[k]!=null?`<span>Best <b>${+b[k]}%</b></span>`:''}</span>${b[k]!=null?`<i class="meter" style="width:${+b[k]}%"></i>`:''}</button>`;return k&&countOf(k)?`<div class="tw">${c}<button class="btn sm go" data-act="dlec" data-v="${k}" aria-label="Practise ${esc(LB(k))}">Practise<span aria-hidden="true"> →</span></button></div>`:c}).join('')}</div>
    <section class="glass launch" id="launch" aria-label="Quiz setup">
      <h2>Set up your quiz</h2>
      ${setupBody()}
    </section>
  </div>
  </div>`;
}
function homeView(){
  if(look()==='classic')return classicHome();
  const b=best();
  return `<div class="view">
  <div class="intro">
    <svg class="arcs" viewBox="0 0 600 600" aria-hidden="true"><circle cx="300" cy="300" r="298"/><circle cx="300" cy="300" r="236" stroke-dasharray="1 7"/><circle cx="300" cy="300" r="172"/><path pathLength="1" d="M88 300A212 212 0 0 1 300 88"/></svg>
    <span class="braces" aria-hidden="true">{ }</span>
    <div class="rule" aria-hidden="true"><i></i><i></i><i></i></div>
    <h1><span>Ready</span> <span>to</span> <span>practise</span> <em>C#?<svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 14C50 5 130 3 197 9"/></svg></em></h1>
    <div class="rule low" aria-hidden="true"><i></i></div>
    <div class="lede"><div><p><strong class="qn">${total().toLocaleString('en-US')}</strong> multiple-choice questions for Programming Language (CSE 141). Pick a topic, set up your quiz and start.</p>
    <nav class="links" aria-label="Resources">
      <a href="https://www.sanfoundry.com/1000-csharp-questions-answers/" target="_blank" rel="noopener noreferrer"><span class="lt">Sanfoundry 1000 C# MCQs</span></a>
      <a href="https://youtube.com/playlist?list=PLvhsOkzINhqhMZlFdUCA0HraU6ZMoO46j&amp;si=jz0TYrlRTdw7HnH1" target="_blank" rel="noopener noreferrer"><span class="lt">Lectures playlist (YouTube)</span></a>
      <a href="https://drive.google.com/drive/folders/1iIMeX4yhpNLzv3mgZFPPEuJkBkgjpJ0V?usp=drive_link" target="_blank" rel="noopener noreferrer"><span class="lt">Sections (Google Drive)</span></a>
      <a href="https://drive.google.com/drive/folders/16HgLsUMHoYJ5y6k7EqOOpyv06er15Akc?usp=drive_link" target="_blank" rel="noopener noreferrer"><span class="lt"><span lang="ar" dir="rtl">ملخصات</span> (Google Drive)</span></a>
    </nav></div>
    <div class="folio"><aside class="anchor" aria-label="Question bank total"><svg viewBox="0 0 380 250" preserveAspectRatio="xMaxYMin slice" aria-hidden="true"><circle cx="330" cy="14" r="126" fill="var(--orn)"/><circle cx="294" cy="36" r="88" fill="none" stroke="var(--hair)"/><path d="M196-18A148 148 0 0 0 392 108" fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-opacity=".72"/><path d="M224-26A178 178 0 0 0 398 130" fill="none" stroke="var(--hair)"/><circle cx="256" cy="64" r="4.5" fill="var(--accent)"/></svg><i class="frame" aria-hidden="true"></i><span class="mono" aria-hidden="true">C#</span><div class="metric"><b>${total().toLocaleString('en-US')}</b><span>questions</span></div></aside></div>
    </div>
  </div>
  <div class="lz" aria-hidden="true"><i></i></div>
  ${tiles()}
  <div class="hc"><div id="savesbox">${savesView()}</div>
  <section class="ix" aria-label="Topics"><i class="ixm" aria-hidden="true"></i>
    <div class="ixh"><h2>Index of lectures</h2><span>Choose a topic to practise</span></div>
    ${ixAll(b)}
    <ol class="lgrid">${ixRows(b)}</ol>
  </section>
  <section class="glass launch" id="launch" aria-label="Quiz setup">
      <div class="ratio"><h2>Set up your quiz</h2></div>
      ${setupBody()}
  </section></div>
  </div>`;
}
function ixAll(b){const T=lecStats();let s=0,n=0;TIDS.filter(k=>k&&!isAI(k)).forEach(k=>{s+=T[k].s;n+=T[k].n});const pc=n?Math.min(100,Math.round(s/n*100)):0;
  return `<button class="card lx all ${S.topic===0?'on':''}" data-act="topic" data-v="0" aria-pressed="${S.topic===0}"><span class="lnum">∗</span><span class="lbody"><strong>All Lectures</strong><span class="d" dir="auto">${DESC(0)}</span><span class="lp" aria-hidden="true"><i style="width:${pc}%"></i></span></span><span class="lct"><span class="num">${countOf(0).toLocaleString('en-US')}</span> questions${b[0]!=null?`<em>Best ${+b[0]}%</em>`:''}</span></button>`}
function ixRows(b){
  const T=lecStats(),H=mastery().h;
  const row=k=>{const o=T[k],pc=o.n?Math.min(100,Math.round(o.s/o.n*100)):0,ac=o.a?Math.round(o.c/o.a*100):null,l=LB(k),h=H.find(x=>x.lbl===l||x.lbl===l+' drill'),
    last=h?new Date(h.ts).toLocaleDateString('en-US',{month:'short',day:'numeric'}):null,dn=o.n&&o.s>=o.n;
    return `<li class="lr${S.topic===k?' sel':''}${dn?' done':''}"><button class="card lx ${S.topic===k?'on':''}" data-act="topic" data-v="${k}" aria-pressed="${S.topic===k}"><span class="lnum">${SFS.has(k)?'SF':isAI(k)?'AI':String(lecNo(k)).padStart(2,'0')}</span><span class="lbody"><strong dir="auto">${esc(TOPICS[k])}</strong><span class="lp" aria-hidden="true"><i style="width:${pc}%"></i></span><span class="lm"><em class="fig">${o.s} / ${o.n}</em><span>${ac==null?'–':ac+'% accuracy'}</span><span>${last?'Last '+last:'Not attempted'}</span>${dn?'<span class="seal">✓ all seen</span>':''}<span class="lq">${cntF(k)} questions${b[k]!=null?' · Best '+(+b[k])+'%':''}</span></span></span><span class="lside" aria-hidden="true"><b class="pcn">${pc}<small>%</small></b></span></button>${o.n?`<button class="pr" data-act="dlec" data-v="${k}" aria-label="Practise ${esc(l)}">Practise<span aria-hidden="true"> →</span></button>`:''}</li>`};
  const L=TIDS.filter(k=>k&&!isAI(k)),A=TIDS.filter(k=>isAI(k)&&!SFS.has(k)),B=TIDS.filter(k=>SFS.has(k)),g=(t,n)=>`<li class="grp"><h3>${t}</h3><span>${n}</span></li>`;
  return g('Lectures',L.length)+L.map(row).join('')+(B.length?g('From the web, not our course',B.length)+B.map(row).join(''):'')+(A.length?g('AI practice sets',A.length)+A.map(row).join(''):'');
}
/* update the setup panel in place so changes can animate */
function refreshSetup(){
  const box=$('.cfg code');if(!box)return;
  const lines=cfgLines();[...box.children].forEach((el,i)=>{const t=document.createElement('span');t.innerHTML=lines[i];if(el.innerHTML!==t.innerHTML){el.innerHTML=lines[i];replay(el,'flash')}});
  $$('.card').forEach(c=>{const on=+c.dataset.v===S.topic;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on);const li=c.closest('.lr');if(li)li.classList.toggle('sel',on)});
  $$('[data-act=mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===U.mode));
  $$('[data-act=len]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===U.len));
  const w=$('#lec');if(w)w.innerHTML=lecOptions();const g=$('.launch [data-act=start]');if(g)g.textContent=startLabel();syncRail();
  $('#dock span').textContent=NAME(S.topic)+', '+count()+' questions';$('#dock button').textContent=exam2()?'Start exam':'Start practice';
}
let io=null;
function dock(){
  const d=$('#dock');if(io)io.disconnect();
  d.hidden=S.view!=='home';if(d.hidden)return;
  d.querySelector('span').textContent=NAME(S.topic)+', '+count()+' questions';d.querySelector('button').textContent=exam2()?'Start exam':'Start practice';
  if('IntersectionObserver'in window){io=new IntersectionObserver(e=>d.classList.toggle('off',e[0].isIntersecting),{threshold:.15});io.observe($('#launch'))}
}

/* ---------- quiz ---------- */
function optClass(k){
  const q=S.qs[S.i],a=S.ans[S.i],cut=(S.cuts[S.i]||[]).includes(k);
  if(a!==null&&!exam())return k===q.a?(a===k?'opt ok pk':'opt ok rev'):k===a?'opt bad pk':'opt dim';
  return 'opt'+(a===k?' sel':'')+(cut?' cut':'');
}
const CK='<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const mark=k=>{const q=S.qs[S.i],a=S.ans[S.i];return a===null||exam()?'':k===q.a?CK:k===a?'✗':''};
const SPL=t=>String(t).split(/\n+/).flatMap(p=>p.replace(/([.!?]+)\s+(?=[A-Z0-9"'“‘(\[\\$@<_])/g,(m,x,o,str)=>/(?:e\.g|i\.e|vs|etc)\.$/i.test(str.slice(0,o+1))?m:x+'\u0001').split('\u0001')).map(s=>s.trim()).filter(Boolean);
const KEYRX=/^(so|therefore|thus|hence|remember|note)\b|\b(always|must|never|only|rule|default)\b/i,TRAPRX=/\b(not the|isn['’]t|is not|does not|doesn['’]t|cannot|can['’]t|unlike|instead of|rather than|common|mistake|beware|trap|confus\w*|but not|case-sensitive)\b/i;
function feedback(){
  const q=S.qs[S.i],a=S.ans[S.i];if(a===null||exam())return'';
  const ok=a===q.a,P=SPL(q.e||'');let ki=-1,ti=-1;
  if(P.length>1){ki=P.findIndex(s=>KEYRX.test(s));ti=P.findIndex((s,j)=>j!==ki&&TRAPRX.test(s))}
  const li=P.map((s,j)=>`<li style="--n:${j}"${j===ki?' class="co kp"><em>Key point</em>':j===ti?' class="co trap"><em>Common trap</em>':'>'}${esc(s)}</li>`).join('');
  return `<div class="xw"><div class="fb xp" style="--c:var(${ok?'--ok':'--bad'})" role="status"><div class="xh"><strong>${ok?'Correct!':'Not quite.'}</strong>${ok?'':`<span class="yours">You chose ${L[a]}</span>`}</div><div class="xa"><span class="key">${L[q.a]}</span><span dir="auto">${esc(q.o[q.a])}</span></div>${li?`<ul class="xr" dir="auto">${li}</ul>`:''}</div></div>`;
}
const nextLabel=()=>S.i<S.qs.length-1?'Next':'See results';
const canCut=()=>!exam()&&S.fifty>0&&S.ans[S.i]===null&&!S.cuts[S.i]&&S.qs[S.i].o.length>2;
function cellClass(k){
  const a=S.ans[k];let c='cell';
  if(a!==null)c+=exam()?' sel':a===S.qs[k].a?' ok':' bad';
  if(k===S.i)c+=' cur';if(S.flags.includes(k))c+=' fl';if(isStar(S.qs[k]))c+=' st';return c;
}
const cellLabel=k=>`Question ${k+1}${S.ans[k]===null?', unanswered':exam()?', answered':S.ans[k]===S.qs[k].a?', correct':', wrong'}${S.flags.includes(k)?', flagged':''}${isStar(S.qs[k])?', starred':''}`;
function mapView(){
  const fl=exam()?FL.filter(f=>['all','unanswered','flagged','starred','recurring'].includes(f[0])):FL;
  return `<div class="glass map" id="map"><div class="legend">${exam()?'<span>Shaded: answered</span>':'<span>Green: correct</span><span>Red: wrong</span>'}<span>Yellow dot: flagged</span><span><b class="gs">★</b> starred</span></div>${seg('mfilter',fl,S.mf,'Filter question map','sm wrap')}<div class="cells">${mapCells()}</div></div>`;
}
function dots(){
  const n=S.qs.length,a=Math.max(0,Math.min(S.i-2,n-5));
  return S.qs.slice(a,a+5).map((_,j)=>{const k=a+j;return `<button class="${cellClass(k).replace('cell','qd').replace(' st','')}" data-act="jump" data-v="${k}" aria-label="${cellLabel(k)}"${k===S.i?' aria-current="step"':''}>${k+1}</button>`}).join('');
}
const isLong=q=>!!q&&!!q.c&&(q.c.split('\n').length>=12||q.c.length>520);
function landQ(){
  const c=$('#qc'),h=$('#qhead');if(!c||!h)return;
  const t=Math.max(0,c.getBoundingClientRect().top+scrollY-h.offsetHeight-12);
  scrollTo({top:t,behavior:MO()?'smooth':'auto'});
}
function qCard(dir){
  const q=S.qs[S.i],a=S.ans[S.i],n=S.qs.length;
  return `<article class="glass qcard ${dir||''}${isStar(q)?' gold':''}${isLong(q)?' split':''}" id="qc">
    <svg class="orn" viewBox="0 0 240 140" aria-hidden="true"><circle cx="212" cy="8" r="96" fill="var(--orn)" opacity=".65"/><path d="M118-14A112 112 0 0 0 250 78" fill="none" stroke="var(--accent)" stroke-width="1.4" stroke-opacity=".45"/></svg>
    <div class="meta"><span class="qidx">Question <b>${S.i+1}</b> of ${n}</span><span class="sp"></span><span class="tag" title="${esc(TOPICS[q.t])}">${isAI(q.t)?esc(TOPICS[q.t])+(q.l?`, Lec ${q.l}`:''):`Lec ${lecNo(q.t)}: ${esc(shortTitle(TOPICS[q.t]))}`}</span>${SRC(q)}${recB(q)}</div>
    <h2 dir="auto">${esc(q.q)}</h2>
    <div class="qb2">${q.c?`<div class="qcode">${code(q.c)}</div>`:''}<div class="opts ${dir?'enter':''}">${q.o.map((o,k)=>`<button class="${optClass(k)}" style="--n:${k}" data-act="pick" data-v="${k}" aria-pressed="${a===k}" ${(a!==null&&!exam())||(S.cuts[S.i]||[]).includes(k)?'disabled':''}><span class="key">${L[k]}</span><span class="tx" dir="auto">${esc(o)}</span><span class="mk" aria-hidden="true">${mark(k)}</span></button>`).join('')}</div></div>
    <div id="fb">${feedback()}</div>
    <div class="qfoot"><div class="dots" id="dots" role="group" aria-label="Jump to question">${dots()}</div></div>
  </article>`;
}
function abarIn(){
  const q=S.qs[S.i],fl=S.flags.includes(S.i),st=isStar(q);
  return `<button class="btn sm" data-act="prev" ${S.i?'':'disabled'} aria-label="Previous question" title="Previous (←)">${icon('back')}<span class="lb">Previous</span></button><span class="sp"></span>
  <button class="star" data-act="star" aria-pressed="${st}" title="Star this question (S)" aria-label="Star question">${icon('star')}<span class="lb">${st?'Starred':'Star'}</span></button>
  <button class="flag" data-act="flag" aria-pressed="${fl}" title="Flag this question (F)" aria-label="Flag question">${icon('flag')}<span class="lb">${fl?'Flagged':'Flag'}</span></button>
  ${exam()?'':`<button class="btn sm" data-act="fifty" id="fifty" title="Remove two wrong options (H)" aria-label="50:50" ${canCut()?'':'disabled'}>${icon('cut')}<b class="f5"><i>50:50</i><span>${S.fifty}</span></b></button>`}
  <button class="btn sm" data-act="map" aria-expanded="${S.map}" title="Question map" aria-label="Question map">${icon('grid')}<span class="lb">Map</span></button>
  <button class="btn sm" data-act="finish" title="Finish quiz" aria-label="Finish quiz">${icon('check')}<span class="lb">Finish</span></button><span class="sp"></span>
  <button class="btn p sm" data-act="next">${nextLabel()}${icon('fwd')}</button>`;
}
const syncBar=()=>{const b=$('#abar');if(b)b.innerHTML=abarIn()};
function hudPop(){
  return `<div class="spop" id="spop" role="dialog" aria-label="Quiz stats" hidden>
    ${exam()?`<div class="sps"><span class="chip">Answered <b id="sc">${answered()}</b> / ${S.qs.length}</span></div>`:`<div class="sps"><span class="chip ok">Score <b id="sc">${score()}</b> / <span id="an">${answered()}</span></span><span class="chip streak ${S.streak>2?'hot':''}" id="stk" title="Correct answers in a row"><b>${S.streak}</b> streak</span></div>`}
    <div class="sb" id="sb">${stripCells().map(c=>`<div class="stat" style="--c:var(${c[3]})"><b id="${c[2]}">${c[1]}</b>${c[0]}${c[2]==='s-p'?`<i class="mini" id="s-b" style="width:${parseInt(c[1])}%"></i>`:''}</div>`).join('')}</div>
    <div class="spr"><span>Text size</span>${stepper()}</div>
    <div class="spr"><button class="btn sm" data-act="search">${icon('search')}Search</button><button class="btn sm" data-act="settings">${icon('gear')}Settings</button></div>
  </div>`;
}
function quizView(){
  const q=S.qs[S.i],n=S.qs.length;
  return `<div class="view qpage${isLong(q)?' wide':''}" id="stage">
    <header class="qhead" id="qhead">
      <div class="qtop">
        <button class="ib" data-act="home" aria-label="Back to topics (progress is saved)" title="Back (progress is saved)">${icon('back')}</button>
        <span class="qlbl" dir="auto"><b>${esc(S.lbl||NAME(S.topic))}</b><small>${exam()?'Exam':'Practice'} mode</small></span><span class="sp"></span>
        <span class="qpos" id="qpos">${S.i+1} / ${n}</span>
        <span class="chip tmc" title="Time">⏱ <b id="tm">${fmt(secs())}</b></span>
        <button class="ringbtn" data-act="hud" aria-expanded="false" aria-controls="spop" aria-label="Score and stats" title="Score and stats">${ring()}</button>
        <button class="ib" data-act="settings" aria-label="Settings" title="Settings">${icon('gear')}</button>
      </div>
      <div class="qprog" id="bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${answered()}" style="--pos:${(S.i+1)/n*100}%"><i style="width:${answered()/n*100}%"></i></div>
      ${hudPop()}
    </header>
    <div id="slot">${qCard('fwd')}</div>
    <div id="mapslot">${S.map?mapView():''}</div>
    <p class="tip">Keys: 1–4 or A–D answer, ← → move, F flag, S star${exam()?'':', H 50:50'}, V view code, / search, M mute, ? all keys</p>
    <div class="abar glass" id="abar" role="toolbar" aria-label="Question actions">${abarIn()}</div>
  </div>`;
}
function syncMap(){const d=$('#dots');if(d)d.innerHTML=dots();const m=$('#map');if(!m)return;if(S.mf!=='all'){const b=$('.cells'),t=b.scrollTop;b.innerHTML=mapCells();b.scrollTop=t;return}$$('.cell').forEach(e=>{const k=+e.dataset.v;e.className=cellClass(k);e.setAttribute('aria-label',cellLabel(k))})}
const syncTools=()=>{const f=$('#fifty');if(f){f.disabled=!canCut();f.querySelector('span').textContent=S.fifty}};
function show(dir){
  $('#slot').innerHTML=qCard(dir);$('#qpos').textContent=`${S.i+1} / ${S.qs.length}`;
  $('#stage').classList.toggle('wide',isLong(S.qs[S.i]));
  syncMap();syncBar();syncTools();syncHud();syncRail();landQ();
}
function goTo(k){
  clearTimeout(S.at);if(k<0||k>=S.qs.length)return;if(k===S.i){landQ();return}
  const d=k>S.i?'fwd':'back';S.i=k;saveProg();SFX[d==='fwd'?'next':'back']();show(d);
}
function pick(k){
  if(S.view!=='quiz')return;
  const q=S.qs[S.i];if(k<0||k>=q.o.length||(S.cuts[S.i]||[]).includes(k))return;
  const prev=S.ans[S.i];if(prev!==null&&(!exam()||prev===k))return;
  S.ans[S.i]=k;
  const ok=k===q.a,tr=!exam()&&prev===null;
  if(!exam()){S.streak=ok?S.streak+1:0;S.top=Math.max(S.top,S.streak)}
  later(()=>{if(tr)track(q,ok);saveProg()});
  const opts=$$('.opt'),kr=!exam()&&ok&&MO()?opts[k].querySelector('.key').getBoundingClientRect():null;
  opts.forEach((b,j)=>{b.className=optClass(j);b.setAttribute('aria-pressed',j===k);b.querySelector('.mk').innerHTML=mark(j);if(!exam())b.disabled=true});
  opts[0].parentElement.classList.remove('enter');
  $('#bar i').style.width=answered()/S.qs.length*100+'%';$('#bar').setAttribute('aria-valuenow',answered());
  if(exam()){SFX.pick();$('#sc').textContent=answered();if(prev===null)bump($('#sc'))}
  else{
    opts[k].classList.add('now');if(!ok)opts[q.a].classList.add('now');
    if(MO()&&navigator.vibrate)try{navigator.vibrate(ok?10:[16,40,16])}catch(e){}
    $('#fb').innerHTML=feedback();
    later(()=>{const x=$('#fb .xa'),t=$('.abar');if(!x)return;const r=x.getBoundingClientRect(),lim=innerHeight-(t?t.getBoundingClientRect().height+24:90);if(r.bottom>lim)scrollBy({top:r.bottom-lim+16,behavior:MO()?'smooth':'auto'})});
    $('#sc').textContent=score();$('#an').textContent=answered();if(ok)bump($('#sc'));
    const s=$('#stk');s.querySelector('b').textContent=S.streak;s.classList.toggle('hot',S.streak>2);if(ok)bump(s);
    if(ok){SFX.ok(S.streak-1);const r=kr;if(r)burst(r.left+14,r.top+14,S.streak%5?16:60,S.streak%5?6:10);if(S.streak&&S.streak%5===0)toast(S.streak+' in a row')}
    else SFX.bad();
  }
  syncMap();syncTools();syncStrip();syncHud();syncRail();
  const n=$('[data-act=next]');if(n)n.focus({preventScroll:true});
  clearTimeout(S.at);
  if(U.auto&&(ok||exam())&&S.i<S.qs.length-1){const at=S.i;S.at=setTimeout(()=>{if(S.view==='quiz'&&S.i===at&&!closeOv)goTo(at+1)},exam()?500:1300)}
}
function toggleFlag(){
  const j=S.flags.indexOf(S.i);if(j<0)S.flags.push(S.i);else S.flags.splice(j,1);
  saveProg();SFX.flag();const b=$('.flag'),on=j<0;b.setAttribute('aria-pressed',on);b.innerHTML=icon('flag')+'<span class="lb">'+(on?'Flagged':'Flag')+'</span>';bump(b);syncMap();
}
function fifty(){
  if(!canCut())return;const q=S.qs[S.i];
  const wrong=shuf(q.o.map((_,k)=>k).filter(k=>k!==q.a)).slice(0,q.o.length-2);
  S.cuts[S.i]=wrong;S.fifty--;saveProg();SFX.cut();
  $$('.opt').forEach((b,k)=>{if(wrong.includes(k)){b.className=optClass(k);b.disabled=true}});$('.opts').classList.remove('enter');syncTools();
}
function toggleMap(){
  S.map=!S.map;SFX.tap();$('#mapslot').innerHTML=S.map?mapView():'';$('[data-act=map]').setAttribute('aria-expanded',S.map);
  if(S.map){const c=$('.cell.cur'),box=$('.cells');if(c)box.scrollTop=c.offsetTop-box.offsetTop-80;$('#map').scrollIntoView({behavior:MO()?'smooth':'auto',block:'nearest'})}
}

/* ---------- results ---------- */
function reviewList(){
  const items=S.qs.map((q,k)=>[q,k]).filter(([q,k])=>fm(k,S.filter,S.ans,S.qs,S.flags));
  if(!items.length)return `<p class="empty">${{unanswered:'No unanswered questions.',correct:'No correct answers in this quiz.',wrong:'Nothing wrong. Every answer was correct.',flagged:'You didn’t flag any questions in this quiz.',starred:'No starred questions in this quiz.',recurring:'No recurring questions in this quiz.'}[S.filter]||'Nothing to show.'}</p>`;
  const rk2=S.id+'|'+S.filter;if(S.rvK!==rk2){S.rvK=rk2;S.rvN=RVB}
  return items.slice(0,S.rvN).map(rvItem).join('')+rvTail(items.length-S.rvN);
}
const RVB=25;
const rvItems=()=>S.qs.map((q,k)=>[q,k]).filter(([q,k])=>fm(k,S.filter,S.ans,S.qs,S.flags));
const rvItem=([q,k])=>{const a=S.ans[k],ok=a===q.a,c=ok?'--ok':a===null?'--warn':'--bad',st=isStar(q);return `<details class="rv${st?' st':''}" style="--c:var(${c})"><summary dir="auto"><span class="n">${ok?'✓':a===null?'–':'✗'} Q${k+1}</span>${st?'<span class="gs" title="Starred">★</span>':''} ${esc(q.q)}</summary><div class="body"><div class="meta"><span class="tag">${LB(q.t)}</span>${SRC(q)}${recB(q)}<span class="sp"></span><button class="star" data-act="rstar" data-v="${k}" aria-pressed="${st}">${icon('star')}${st?'Starred':'Star'}</button></div>${code(q.c)}<p dir="auto"><span class="l">Your answer:</span> <span style="color:var(${c})">${a===null?'(skipped)':L[a]+'. '+esc(q.o[a])}</span></p><p dir="auto"><span class="l">Correct answer:</span> <span style="color:var(--ok)">${L[q.a]}. ${esc(q.o[q.a])}</span></p>${q.e?`<p dir="auto">${esc(q.e)}</p>`:''}</div></details>`};
const rvTail=left=>left>0?`<button class="btn" data-act="more">Show ${Math.min(RVB,left)} more (${left} left)</button>`:'';
function rvMore(){
  const b=$('#review [data-act=more]');if(!b||S.view!=='result')return;
  const items=rvItems(),from=S.rvN;S.rvN+=RVB;
  b.insertAdjacentHTML('beforebegin',items.slice(from,S.rvN).map(rvItem).join('')+rvTail(items.length-S.rvN));b.remove();rvWatch();
}
let rvIO=null;
function rvWatch(){
  if(rvIO){rvIO.disconnect();rvIO=null}
  const b=$('#review [data-act=more]');if(!b||!('IntersectionObserver'in window))return;
  rvIO=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))rvMore()},{rootMargin:'0px 0px 600px 0px'});rvIO.observe(b);
}
function resultView(){
  const n=S.qs.length,c=score(),sk=n-answered(),w=n-c-sk,p=Math.round(c/n*100);
  const by={};S.qs.forEach((q,k)=>{const o=by[q.t]||(by[q.t]={n:0,c:0});o.n++;o.c+=S.ans[k]===q.a?1:0});
  const msg=p>=90?'Outstanding!':p>=75?'Great job!':p>=50?'Good. Keep practising.':'Keep going. Review the explanations below.';
  const stat=(v,l,cl)=>`<div class="stat" style="--c:var(${cl})"><b>${v}</b>${l}</div>`;
  return `<div class="view results">
  <section class="glass panel">
    <div class="score">
      <div class="ring" role="img" aria-label="Score ${p} percent"><svg viewBox="0 0 160 160"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--acc)"/><stop offset="1" style="stop-color:var(--ok)"/></linearGradient></defs><circle class="tr" cx="80" cy="80" r="70"/><circle class="vg" cx="80" cy="80" r="70" style="stroke-dashoffset:439.82${p?'':';opacity:0'}"/><circle class="vl" cx="80" cy="80" r="70" data-p="${p}" style="stroke-dashoffset:439.82${p?'':';opacity:0'}"/></svg><b id="pct" aria-hidden="true">0%</b></div>
      <div style="flex:1;width:100%"><h2>${msg}</h2><p>${c} of ${n} correct, ${esc(S.lbl||NAME(S.topic))}, ${exam()?'exam':'practice'} mode${S.record?'. <b style="color:var(--ok)">New best score!</b>':''}</p>
        <div class="stats">${stat(c,'Correct','--ok')}${stat(w,'Wrong','--bad')}${stat(sk,'Skipped','--warn')}${stat(S.top,'Best streak','--acc2')}${stat(fmt(S.el),'Time','--acc')}</div></div>
    </div>
    <div class="acts"><button class="btn p" data-act="again">Retry this set</button>${w+sk?'<button class="btn" data-act="missed">Retry missed only</button><button class="btn" data-act="review">Review mistakes</button>':''}<button class="btn" data-act="home">New quiz</button></div>
  </section>
  <section class="glass panel"><h3>Topic breakdown</h3>${Object.keys(by).sort((x,y)=>TIDS.indexOf(+x)-TIDS.indexOf(+y)).map(t=>{const o=by[t],pc=Math.round(o.c/o.n*100);return `<div class="row" style="--c:var(${pc>=75?'--ok':pc>=50?'--warn':'--bad'})"><div><b dir="auto">${LB(+t)}${isAI(+t)?'':': '+esc(TOPICS[t])}</b><span>${o.c}/${o.n}, ${pc}%</span></div><div class="prog"><i data-w="${pc}"></i></div></div>`}).join('')}</section>
  <section class="glass panel"><div class="rh"><h3>Review answers</h3>${seg('filter',RFL(),S.filter,'Filter answers','wrap')}</div><div id="review">${reviewList()}</div></section>
  </div>`;
}
function animateResult(){
  const ring=$('.ring .vl'),p=+ring.dataset.p,num=$('#pct');
  const halo=$('.ring .vg');
  const end=()=>{ring.style.strokeDashoffset=439.82*(1-p/100);if(halo)halo.style.strokeDashoffset=ring.style.strokeDashoffset;$$('[data-w]').forEach(e=>e.style.width=e.dataset.w+'%')};
  if(!MO()){end();num.textContent=p+'%';return}
  ring.getBoundingClientRect();ring.style.transition='stroke-dashoffset 1.4s cubic-bezier(.2,.8,.2,1)';if(halo)halo.style.transition=ring.style.transition;
  setTimeout(end,60);
  const t0=performance.now(),step=t=>{if(!num.isConnected)return;const x=Math.max(0,Math.min(1,(t-t0)/1300));num.textContent=Math.round(p*(1-Math.pow(1-x,3)))+'%';if(x<1)requestAnimationFrame(step)};
  requestAnimationFrame(step);
}

/* keep the headline on one line whatever font loads */
let fhq=0;function fitHero(){if(fhq)return;fhq=requestAnimationFrame(()=>{fhq=0;const h=$('.intro h1');if(!h)return;if(h.style.fontSize)h.style.fontSize='';if(h.scrollWidth>h.clientWidth)h.style.fontSize=parseFloat(getComputedStyle(h).fontSize)*h.clientWidth/h.scrollWidth*.98+'px'})}
addEventListener('resize',fitHero);
if(document.fonts){document.fonts.ready.then(fitHero);document.fonts.addEventListener('loadingdone',fitHero)}
function render(){
  app.innerHTML=S.view==='home'?homeView():S.view==='quiz'?quizView():S.view==='stats'?statsView():resultView();
  dock();fitHero();if(S.view==='result'||S.view==='stats')animateResult();
  document.body.classList.toggle('inquiz',S.view==='quiz');
  countUp();reveal();rvWatch();
}

/* ---------- events ---------- */
const ACT={
  topic:v=>{S.topic=+v;if(S.topic)prefetch(S.topic);savePrefs();SFX.pick();refreshSetup()},
  mode:v=>{U.mode=v;saveUI();SFX.tap();refreshSetup()},
  len:v=>{U.len=+v;saveUI();SFX.tap();refreshSetup()},
  start:startNew,resume,
  discard:async v=>{if(!await ask('Discard saved quiz?','This cannot be undone.','Discard'))return;SAVES=SAVES.filter(x=>x.id!==v);persistSaves();const b=$('#savesbox');if(b)b.innerHTML=savesView();toast('Saved quiz discarded')},
  hud:()=>{const p=$('#spop'),b=$('[data-act=hud]');if(!p)return;const o=p.hidden;p.hidden=!o;b.setAttribute('aria-expanded',o);SFX.tap()},
  pick:v=>pick(+v),prev:()=>goTo(S.i-1),next:()=>S.i<S.qs.length-1?goTo(S.i+1):finish(),finish,
  jump:v=>goTo(+v),flag:toggleFlag,fifty,map:toggleMap,home,
  again:()=>begin(S.shuffle?shuf(S.qs):S.qs,S.kind,S.lbl),
  missed:()=>begin(S.qs.filter((q,k)=>S.ans[k]!==q.a),'missed',S.lbl),
  more:rvMore,
  filter:v=>{S.filter=v;SFX.tap();$$('[data-act=filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));$('#review').innerHTML=reviewList();rvWatch()},
  lagyes:()=>{$$('.lagt').forEach(e=>e.remove());setTheme(LAGT);toast('Switched to '+(THEMES.find(t=>t[0]===LAGT)||[])[1])},lagno:()=>$$('.lagt').forEach(e=>e.remove()),sound:toggleSound,theme:()=>themeMenu($('#pop').hidden),tpick:v=>{themeMenu(false);$('#thm').focus();chooseTheme(v,ok=>{$('#thm').focus();if(!ok)return;const r=$('#thm').getBoundingClientRect();burst(r.left+20,r.top+20,14,5)})},
  search:()=>{SFX.tap();openSearch()},star:toggleStar,stats:async()=>{SFX.tap();if(!await withData(0))return;S.view='stats';render();toTop()},
  dstar:async()=>{if(await withData(0))drill(starQs(),'star','Starred')},dwrong:async()=>{if(await withData(0))drill(wrongQs(),'wrong','Retry queue')},
  mfilter:v=>{S.mf=v;SFX.tap();$$('[data-act=mfilter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));$('.cells').innerHTML=mapCells()},
  strip:()=>{U.strip=!U.strip;saveUI();SFX.tap();$('#sb').hidden=!U.strip;$('.sh').setAttribute('aria-expanded',U.strip)},
  fs:v=>{U.fs=Math.max(0,Math.min(4,U.fs+ +v));saveUI();applyUI();SFX.tap();$$('.fsv').forEach(e=>e.textContent=Math.round(FS[U.fs]*100)+'%');$$('[data-act=fs]').forEach(b=>b.disabled=(+b.dataset.v<0&&U.fs<=0)||(+b.dataset.v>0&&U.fs>=4))},
  rstar:(v,b)=>{const q=S.qs[+v],id=qid(q),on=!ST.has(id);on?ST.add(id):ST.delete(id);saveStars();SFX.star();b.setAttribute('aria-pressed',on);b.innerHTML=icon('star')+(on?'Starred':'Star');const d=b.closest('.rv');d.classList.toggle('st',on);const sm=d.querySelector('summary');let g=sm.querySelector('.gs');if(on&&!g){g=document.createElement('span');g.className='gs';g.textContent='★';sm.querySelector('.n').after(g)}else if(!on&&g)g.remove()},
  copy:async(v,b)=>{const t=(b.dataset.src?document.querySelector(b.dataset.src):b.parentElement).querySelector('code').textContent;let ok=true;try{await navigator.clipboard.writeText(t)}catch(e){try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();ok=document.execCommand('copy');a.remove()}catch(e2){ok=false}}if(!ok){toast('Copy failed');return}SFX.tap();b.innerHTML=icon('check');b.classList.add('done');b.setAttribute('aria-label','Copied');toast('Code copied');setTimeout(()=>{if(b.isConnected){b.innerHTML=icon('copy');b.classList.remove('done');b.setAttribute('aria-label','Copy code')}},1600)},
  settings:()=>{SFX.tap();settings()},
  dlec:async v=>{const k=+v;if(!await withData(k))return;let l=Q.filter(q=>q.t===k);if(S.shuffle)l=shuf(l);if(U.len)l=l.slice(0,U.len);drill(l,'lec',LB(k)+' drill')},
  dweak:()=>{const w=weakList(mastery())[0];if(w)ACT.dlec(w.k);else toast('Finish a quiz first')},
  drec:async()=>{if(await withData(0))drill(Q.filter(isRec),'recur','Recurring')},
  zoom:(v,b)=>openCode(b.parentElement.querySelector('code').textContent),
  cfs:v=>{U.cfs=Math.max(0,Math.min(CS.length-1,U.cfs+ +v));saveUI();SFX.tap();cvSync()},
  cwrap:(v,b)=>{U.cwrap=!U.cwrap;saveUI();SFX.tap();const e=$('.cvb');if(e)e.classList.toggle('wl',U.cwrap);b.setAttribute('aria-pressed',U.cwrap)},
  keys:()=>{SFX.tap();keysSheet()},
  review:()=>{S.filter=S.qs.some((q,k)=>S.ans[k]!==null&&S.ans[k]!==q.a)?'wrong':'unanswered';SFX.tap();$$('[data-act=filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===S.filter));$('#review').innerHTML=reviewList();rvWatch();$$('#review details').forEach((d,j)=>{d.open=j<3});$('#review').scrollIntoView({behavior:MO()?'smooth':'auto',block:'start'});toast('Showing your mistakes')}
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b||b.disabled||!M||typeof ACT[b.dataset.act]!=='function')return;
  ACT[b.dataset.act](b.dataset.v,b);
});
document.addEventListener('pointerdown',e=>{
  const b=e.target.closest('.btn,.opt');if(!b||b.disabled||!MO())return;
  const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height)*2,s=document.createElement('span');
  s.className='rip';s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;b.append(s);setTimeout(()=>s.remove(),650);
});
document.addEventListener('pointermove',rafEv(e=>{
  if(e.pointerType!=='mouse'||!MO())return;const c=e.target.closest&&e.target.closest('.card,.anchor,.launch');if(!c)return;
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height,d=c.classList.contains('anchor')?8:c.classList.contains('launch')?4:c.classList.contains('lx')?3:6;
  c.style.setProperty('--rx',(.5-y)*d+'deg');c.style.setProperty('--ry',(x-.5)*d+'deg');c.style.setProperty('--mx',e.clientX-r.left+'px');c.style.setProperty('--my',e.clientY-r.top+'px');
}));
document.addEventListener('change',e=>{
  if(e.target.dataset.set==='topic')ACT.topic(e.target.value);
  else if(e.target.dataset.set==='shuffle'){S.shuffle=e.target.checked;savePrefs();SFX.tap();refreshSetup()}
  else if(e.target.dataset.set==='finalOnly'){U.finalOnly=e.target.checked;saveUI();SFX.tap();render()}
});
/* swipe between questions on touch screens */
let touch=null;
/* right-to-left: "next" sits on the left, so arrow keys and swipes mirror with it */
const dirx=()=>document.documentElement.dir==='rtl'?-1:1;
document.addEventListener('touchstart',e=>{touch=S.view==='quiz'&&e.touches.length===1&&e.target.closest('#qc')&&!e.target.closest('pre')?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
document.addEventListener('touchend',e=>{if(!touch||closeOv)return;const dx=e.changedTouches[0].clientX-touch[0],dy=e.changedTouches[0].clientY-touch[1];touch=null;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.8)goTo(S.i+(dx<0?1:-1)*dirx())},{passive:true});
document.addEventListener('visibilitychange',()=>{document.documentElement.classList.toggle('hid',document.hidden);if(document.hidden){saveProg();try{if(AC&&AC.state==='running')AC.suspend()}catch(e){}}});
addEventListener('pagehide',saveProg);
document.addEventListener('keydown',e=>{
  if(!M)return;
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();if(closeOv&&$('.sx'))closeOv();else openSearch();return}
  if(!$('#pop').hidden){
    if(e.key==='Escape'){e.preventDefault();themeMenu(false);$('#thm').focus()}
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const l=$$('#pop button'),i=l.indexOf(document.activeElement);l[(i+(e.key==='ArrowDown'?1:-1)+l.length)%l.length].focus()}
    return;
  }
  if(closeOv){if(e.key==='Escape'){e.preventDefault();closeOv()}return}
  {const sp=$('#spop');if(sp&&!sp.hidden&&e.key==='Escape'){e.preventDefault();sp.hidden=true;$('[data-act=hud]').setAttribute('aria-expanded',false);return}}
  if(e.ctrlKey||e.metaKey||e.altKey||/SELECT|INPUT|TEXTAREA/.test(e.target.tagName))return;
  const ch=e.key.toLowerCase();
  if(ch==='m'&&!e.repeat){toggleSound();return}
  if(ch==='/'){e.preventDefault();openSearch();return}
  if(e.key==='?'){e.preventDefault();keysSheet();return}
  if(S.view!=='quiz')return;
  const k=ch.length===1?'1234abcd'.indexOf(ch):-1;
  if(k>-1)pick(k%4);
  else if(ch==='f'&&!e.repeat)toggleFlag();
  else if(ch==='s'&&!e.repeat)toggleStar();
  else if(ch==='h')fifty();
  else if(ch==='v'&&S.qs[S.i]&&S.qs[S.i].c)openCode(S.qs[S.i].c);
  else if(e.key==='ArrowRight')goTo(S.i+dirx());
  else if(e.key==='ArrowLeft')goTo(S.i-dirx());
});

/* ---------- round 2: search, stars, mastery, retry queue, live stats, filters, comfort ---------- */
const stepper=()=>`<div class="fs" role="group" aria-label="Text size"><button class="ib" data-act="fs" data-v="-1" aria-label="Decrease text size" ${U.fs<=0?'disabled':''}>A−</button><span class="fsv" aria-live="polite">${Math.round(FS[U.fs]*100)}%</span><button class="ib" data-act="fs" data-v="1" aria-label="Increase text size" ${U.fs>=4?'disabled':''}>A+</button></div>`;
function mastery(){if(mastery.v===STV&&mastery.c)return mastery.c;mastery.v=STV;return mastery.c=mastery0()}
function mastery0(){
  const qs=obj(QK),T={};let a=0,c=0,got=0;
  Q.forEach(q=>{const o=T[q.t]||(T[q.t]={n:0,a:0,c:0,s:0,g:0}),r=qs[qid(q)];o.n++;if(Array.isArray(r)&&r[0]>0){o.a+=r[0];o.c+=r[1]|0;o.s++;a+=r[0];c+=r[1]|0;if(r[1]>0){o.g++;got++}}});
  const h=store.get(HK);return{T,a,c,got,h:(Array.isArray(h)?h:[]).filter(x=>x&&typeof x==='object'&&Number.isFinite(x.ts))};
}
const tiles=()=>{
  const s=starQs().length,w=wrongQs().length,rc=M?M.recurring:0,m=mastery(),pc=Math.round(m.got/Math.max(1,total())*100);
  const t=(act,ic,b,sm,off,cls)=>`<button class="qt ${cls||''}" data-act="${act}" ${off?'disabled':''}><span class="qi">${icon(ic)}</span><span class="qb"><b>${b}</b><small>${sm}</small></span></button>`;
  return `<div class="qa" role="group" aria-label="Quick actions">${t('search','search','Search the bank','Ctrl K or /',0)}${t('dstar','star','Starred drill',s?s+(s===1?' question':' questions'):'Star questions as you practise',!s,'gold')}${t('dwrong','retry','Retry queue',w?w+(w===1?' question':' questions')+' to fix':'Nothing to fix yet',!w)}${t('drec','repeat','Recurring',rc?rc+(rc===1?' repeated question':' repeated questions'):'No repeats found',!rc,'gold')}${t('stats','chart','Mastery',pc+'% of the bank mastered',0)}</div>`;
};
async function drill(list,kind,lbl,at){
  if(!list.length)return;
  S.mode=U.mode;begin(kind==='search'?list:S.shuffle?shuf(list):list,kind,lbl,at);
  toast(lbl+' · '+list.length+(list.length===1?' question':' questions'));
}
function setStarUI(on){const b=$('.star'),c=$('#qc');if(b){b.setAttribute('aria-pressed',on);b.innerHTML=icon('star')+'<span class="lb">'+(on?'Starred':'Star')+'</span>';bump(b)}if(c)c.classList.toggle('gold',on)}
function toggleStar(){const q=S.qs[S.i],id=qid(q),on=!ST.has(id);on?ST.add(id):ST.delete(id);saveStars();SFX.star();setStarUI(on);syncMap()}
const FL=[['all','All'],['unanswered','Unanswered'],['correct','Correct'],['wrong','Wrong'],['flagged','Flagged'],['starred','Starred'],['recurring','Recurring']];
const fm=(k,f,A,Z,F)=>{const a=A[k],q=Z[k];return f==='all'||(f==='unanswered'?a===null:f==='correct'?a===q.a:f==='wrong'?a!==null&&a!==q.a:f==='flagged'?F.includes(k):f==='recurring'?isRec(q):isStar(q))};
const RFL=()=>FL.map(([v,l])=>[v,v==='all'?l:`${l} (${S.qs.reduce((s,_,k)=>s+(fm(k,v,S.ans,S.qs,S.flags)?1:0),0)})`]);
const mapCells=()=>{const l=S.qs.map((_,k)=>k).filter(k=>fm(k,S.mf,S.ans,S.qs,S.flags));return l.length?l.map(k=>`<button class="${cellClass(k)}" data-act="jump" data-v="${k}" aria-label="${cellLabel(k)}">${k+1}</button>`).join(''):'<p class="empty" style="grid-column:1/-1">No questions match this filter.</p>'};
/* live stats strip */
const stripCells=()=>{const n=S.qs.length,a=answered(),c=score(),p=a?Math.round(c/a*100):0,t=fmt(secs());
  return exam()?[['Answered',a,'s-a','--acc'],['Left',n-a,'s-l','--warn'],['Time',t,'tm2','--acc2']]:[['Answered',a,'s-a','--acc'],['Correct',c,'s-c','--ok'],['Wrong',a-c,'s-w','--bad'],['Accuracy',p+'%','s-p','--acc2'],['Time',t,'tm2','--acc']]};
const stripSum=()=>{const a=answered(),n=S.qs.length;return exam()?`${a}/${n} answered`:`${a?Math.round(score()/a*100):0}% · ${a}/${n}`};
function syncStrip(){stripCells().forEach(c=>{const e=document.getElementById(c[2]);if(e)e.textContent=c[1]});const b=$('#s-b');if(b){const a=answered();b.style.width=(a?Math.round(score()/a*100):0)+'%'}const m=$('#ssum');if(m)m.textContent=stripSum()}
/* persist results */
function commit(){
  const qs=obj(QK),ex=exam();
  S.qs.forEach((q,k)=>{const a=S.ans[k];if(a===null)return;const id=qid(q),r=Array.isArray(qs[id])?qs[id]:(qs[id]=[0,0]);r[0]++;if(a===q.a)r[1]++;if(ex)track(q,a===q.a)});
  store.set(QK,qs);
  const h=store.get(HK),A=Array.isArray(h)?h:[],n=S.qs.length,c=score(),sk=n-answered();
  A.unshift({ts:Date.now(),lbl:S.lbl||NAME(S.topic),mode:S.mode,n,c,w:n-c-sk,sk,p:Math.round(c/n*100),el:S.el});store.set(HK,A.slice(0,40));
}
function statsView(){
  const m=mastery(),n=total(),p=Math.round(m.got/Math.max(1,n)*100),acc=m.a?Math.round(m.c/m.a*100):0,b=best(),sw=starQs().length,ww=wrongQs().length;
  const stat=(v,l,cl)=>`<div class="stat" style="--c:var(${cl})"><b>${v}</b>${l}</div>`;
  const rows=TIDS.filter(k=>k).map(k=>{const o=m.T[k]||{n:0,a:0,c:0,s:0},ac=o.a?Math.round(o.c/o.a*100):0;
    return `<div class="row" style="--c:var(${!o.a?'--mut':ac>=75?'--ok':ac>=50?'--warn':'--bad'})"><div><b dir="auto">${LB(k)}${isAI(k)?'':': '+esc(TOPICS[k])}</b><span>${o.a?ac+'% accuracy':'Not started'}</span></div><div class="prog"><i class="shim" data-w="${ac}"></i></div><div class="mm"><span>${o.a} attempts</span><span>${o.s}/${o.n} seen</span><span>${b[k]!=null?'Best '+(+b[k])+'%':'No best yet'}</span>${o.n?`<button class="lk" data-act="dlec" data-v="${k}">Drill</button>`:''}</div></div>`}).join('');
  const hist=m.h.slice(0,8).map(x=>{const pp=x.p|0;return `<li class="hs" style="--c:var(${pp>=75?'--ok':pp>=50?'--warn':'--bad'})"><span class="hd">${new Date(x.ts).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</span><span class="hl" dir="auto">${esc(String(x.lbl))}<small>${x.mode==='exam'?'Exam':'Practice'}, ${fmt(x.el|0)}</small></span><span class="hp">${x.c|0}/${x.n|0}<b>${pp}%</b></span></li>`}).join('');
  return `<div class="view results">
  <div><button class="btn sm bk" data-act="home">${icon('chev')}Back</button></div>
  <section class="glass panel"><div class="score">
    <div class="ring" role="img" aria-label="Mastery ${p} percent"><svg viewBox="0 0 160 160"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--acc)"/><stop offset="1" style="stop-color:var(--ok)"/></linearGradient></defs><circle class="tr" cx="80" cy="80" r="70"/><circle class="vg" cx="80" cy="80" r="70" style="stroke-dashoffset:439.82${p?'':';opacity:0'}"/><circle class="vl" cx="80" cy="80" r="70" data-p="${p}" style="stroke-dashoffset:439.82${p?'':';opacity:0'}"/></svg><b id="pct" aria-hidden="true">0%</b></div>
    <div style="flex:1;width:100%"><h2>Mastery</h2><p>${m.got} of ${n.toLocaleString('en-US')} questions answered correctly at least once</p>
      <div class="stats">${stat(m.a,'Attempts','--acc')}${stat(m.a?acc+'%':'–','Accuracy','--ok')}${stat(m.h.length,'Sessions logged','--acc2')}${stat(sw,'Starred','--gold')}${stat(ww,'In retry queue','--bad')}${stat(RECN.size,'Recurring','--gold')}</div></div>
  </div><div class="acts"><button class="btn p" data-act="dwrong" ${ww?'':'disabled'}>Drill retry queue</button><button class="btn" data-act="dstar" ${sw?'':'disabled'}>Starred drill</button><button class="btn" data-act="dweak" ${weakList(m).length?'':'disabled'}>Drill weakest lecture</button><button class="btn" data-act="search">Search the bank</button></div></section>
  ${weakSec(m)}
  <section class="glass panel"><h3>By lecture</h3><div class="mrows">${rows}</div></section>
  <section class="glass panel"><h3>Recent sessions</h3>${hist?`<ul class="hist">${hist}</ul>`:'<p class="empty">No finished quizzes yet. Complete one and it will show up here.</p>'}</section></div>`;
}
/* global search */
let SIDX=null;const sidx=()=>SIDX||(SIDX=Q.map(q=>[q.q,q.o.join('\n'),q.c,q.e].map(s=>String(s).toLowerCase())));
const hlm=(t,rx)=>rx?String(t).split(rx).map((p,i)=>i%2?`<mark>${esc(p)}</mark>`:esc(p)).join(''):esc(t);
async function openSearch(){
  if(!await withData(0)||closeOv&&$('.sx'))return;
  const w=overlay(`<div class="glass modal sx" role="dialog" aria-modal="true" aria-label="Search questions"><div class="sxh">${icon('search')}<input id="sq" class="sxi" type="search" role="combobox" aria-expanded="true" aria-controls="sl" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Search questions, options, code, explanations" aria-label="Search questions" data-focus><kbd>Esc</kbd></div><div class="sxm" id="sm" aria-live="polite"></div><div class="sxl" id="sl" role="listbox" aria-label="Results"></div><div class="sxf"><span class="keys"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> drill matches</span></span><button class="btn p sm" data-sgo disabled>Drill matches</button></div></div>`);
  w.classList.add('top');
  const g=s=>w.querySelector(s),inp=g('#sq'),box=g('#sl'),go=g('[data-sgo]');
  let HL=[],sel=0,rx=null,raw='';
  const nshow=()=>Math.min(HL.length,40);
  const sn=t=>{const s=WS(t),m=rx?rx.exec(s):null,a=m?Math.max(0,m.index-40):0;return(a?'…':'')+hlm(s.slice(a,a+130),rx)+(s.length>a+130?'…':'')};
  const where=q=>{if(!rx)return'';const j=q.o.findIndex(o=>rx.test(o));if(j>-1)return `<span class="st2" dir="auto"><em>Option ${L[j]}</em>${sn(q.o[j])}</span>`;if(q.c&&rx.test(q.c))return `<span class="st2"><em>Code</em>${sn(q.c)}</span>`;if(q.e&&rx.test(q.e))return `<span class="st2" dir="auto"><em>Explanation</em>${sn(q.e)}</span>`;return''};
  const draw=()=>{
    const n=nshow(),cnt={};HL.forEach(h=>{const t=Q[h.i].t;cnt[t]=(cnt[t]||0)+1});let out='',last=null;
    HL.slice(0,n).forEach((h,j)=>{const q=Q[h.i];if(q.t!==last){last=q.t;out+=`<div class="sg" role="presentation"><span dir="auto">${esc(LB(q.t))}${isAI(q.t)?'':' · '+esc(shortTitle(TOPICS[q.t]))}</span><span>${cnt[q.t]}</span></div>`}
      out+=`<button class="sr${j===sel?' on':''}" role="option" id="so${j}" aria-selected="${j===sel}" data-hit="${j}" tabindex="-1"><span class="st1" dir="auto">${isStar(q)?'<span class="gs">★</span> ':''}${sn(q.q)}</span>${where(q)}</button>`});
    box.innerHTML=out||(rx?`<div class="sxe">Nothing found for “${esc(raw)}”.</div>`:'<div class="sxe">Type to search. Try “override”, “ref” or “jagged”.</div>');
    const gr=Object.keys(cnt).length;
    g('#sm').textContent=rx?(HL.length?`${HL.length} match${HL.length===1?'':'es'} in ${gr} topic${gr===1?'':'s'}${HL.length>n?`, showing first ${n}`:''}`:'No matches'):`${total().toLocaleString('en-US')} questions: options, code and explanations`;
    go.disabled=!HL.length;go.textContent=HL.length?`Drill ${HL.length} match${HL.length===1?'':'es'}`:'Drill matches';
    if(HL.length)inp.setAttribute('aria-activedescendant','so'+sel);else inp.removeAttribute('aria-activedescendant');
  };
  const run=()=>{
    raw=inp.value.trim();const tk=[...new Set(raw.toLowerCase().split(/\s+/).filter(Boolean))].sort((a,b)=>b.length-a.length);HL=[];sel=0;rx=null;
    if(tk.length){rx=new RegExp('('+tk.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','i');const I=sidx(),by={};
      Q.forEach((q,i)=>{const f=I[i];let sc=0;for(const x of tk){const p=(f[0].includes(x)?4:0)+(f[1].includes(x)?2:0)+(f[2].includes(x)?2:0)+(f[3].includes(x)?1:0);if(!p){sc=0;break}sc+=p}if(sc)(by[q.t]||(by[q.t]=[])).push({i,sc})});
      [...TIDS.filter(k=>k),...Object.keys(by).map(Number).filter(k=>!TIDS.includes(k))].forEach(k=>by[k]&&by[k].sort((a,b)=>b.sc-a.sc||a.i-b.i).forEach(h=>HL.push(h)));
    }
    draw();
  };
  const setSel=(n,sc=1)=>{const m=nshow();if(!m)return;sel=Math.max(0,Math.min(m-1,n));box.querySelectorAll('.sr').forEach((e,j)=>{const on=j===sel;e.classList.toggle('on',on);e.setAttribute('aria-selected',on);if(on&&sc)e.scrollIntoView({block:'nearest'})});inp.setAttribute('aria-activedescendant','so'+sel)};
  const open=at=>{if(!HL.length)return;const l=HL.map(h=>Q[h.i]),t=raw.length>28?raw.slice(0,28)+'…':raw;closeOv&&closeOv();drill(l,'search','Search “'+t+'”',at)};
  w.addEventListener('input',e=>{if(e.target===inp)run()});
  w.addEventListener('keydown',e=>{const k=e.key,m=nshow();
    if(k==='ArrowDown'){e.preventDefault();m&&setSel(sel+1>=m?0:sel+1)}
    else if(k==='ArrowUp'){e.preventDefault();m&&setSel(sel<=0?m-1:sel-1)}
    else if(k==='PageDown'){e.preventDefault();setSel(sel+6)}
    else if(k==='PageUp'){e.preventDefault();setSel(sel-6)}
    else if(k==='Enter'){e.preventDefault();open(e.ctrlKey||e.metaKey?0:sel)}
  });
  w.addEventListener('click',e=>{const b=e.target.closest('[data-hit]');if(b)open(+b.dataset.hit);else if(e.target.closest('[data-sgo]'))open(0)});
  w.addEventListener('mouseover',e=>{const b=e.target.closest('[data-hit]');if(b&&+b.dataset.hit!==sel)setSel(+b.dataset.hit,0)});
  run();
}

/* ---------- round 3: lecture rail, HUD, performance, code viewer, shortcuts ---------- */
function lecStats(){
  const m=mastery(),qs=obj(QK),T={};
  TIDS.filter(k=>k).forEach(k=>{const o=m.T[k]||{n:0,a:0,c:0,s:0};T[k]={n:countOf(k),a:o.a,c:o.c,s:o.s}});
  if(S.view==='quiz'){const seen=new Set();S.qs.forEach((q,k)=>{const a=S.ans[k];if(a===null||!T[q.t])return;const id=qid(q),r=qs[id];T[q.t].a++;if(a===q.a)T[q.t].c++;if(!(Array.isArray(r)&&r[0]>0)&&!seen.has(id)){seen.add(id);T[q.t].s++}})}
  return T;
}
function moveInd(r){
  const i=r.querySelector('.rind'),c=r.querySelector('.rl.cur');if(!i)return;
  if(!c){i.style.opacity=0;return}
  i.style.opacity=1;i.style.height=c.offsetHeight+'px';i.style.transform=`translateY(${c.offsetTop}px)`;
  if(c.offsetTop<r.scrollTop+40||c.offsetTop+c.offsetHeight>r.scrollTop+r.clientHeight-20)r.scrollTop=c.offsetTop-r.clientHeight/2;
}
function syncRail(){
  const r=$('#rail');if(!r)return;const T=lecStats(),cur=curLec();
  r.querySelectorAll('.rl').forEach(b=>{const k=+b.dataset.v,o=T[k],pc=o.n?Math.min(100,Math.round(o.s/o.n*100)):0,ac=o.a?Math.round(o.c/o.a*100):null,on=k===cur;
    b.classList.toggle('cur',on);if(on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
    b.querySelector('em').textContent=ac==null?'–':ac+'%';b.querySelector('.rp2 i').style.width=pc+'%';b.querySelector('small').textContent=o.s+'/'+o.n+' seen'});
  moveInd(r);
}
addEventListener('resize',()=>{const r=$('#rail');if(r)moveInd(r)});
function ring(){const n=S.qs.length,a=answered(),p=Math.round(a/n*100);
  return `<span class="hr" id="hr" role="img" aria-label="${a} of ${n} answered, ${p} percent"><span class="rg"><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="t" cx="20" cy="20" r="16"/><circle class="v" cx="20" cy="20" r="16" style="stroke-dashoffset:${100.53*(1-a/n)}"/></svg><b>${p}%</b></span><span class="tx">${a} / ${n}</span></span>`}
function syncHud(){
  const n=S.qs.length,a=answered(),p=Math.round(a/n*100),h=$('#hr');
  if(h){h.setAttribute('aria-label',`${a} of ${n} answered, ${p} percent`);h.querySelector('.v').style.strokeDashoffset=100.53*(1-a/n);h.querySelector('b').textContent=p+'%';h.querySelector('.tx').textContent=a+' / '+n}
  const br=$('#bar');if(br)br.style.setProperty('--pos',(S.i+1)/n*100+'%');
}
const weakList=m=>TIDS.filter(k=>k&&m.T[k]&&m.T[k].a>0).map(k=>({k,a:m.T[k].a,ac:Math.round(m.T[k].c/m.T[k].a*100)})).sort((x,y)=>x.ac-y.ac||y.a-x.a);
function weakSec(m){
  const w=weakList(m).slice(0,3);
  return `<section class="glass panel"><div class="rh"><h3>Weakest lectures</h3><button class="btn p sm" data-act="dweak" ${w.length?'':'disabled'}>Drill my weakest lecture</button></div>${w.length?`<ol class="wk">${w.map((x,j)=>`<li style="--c:var(${x.ac>=75?'--ok':x.ac>=50?'--warn':'--bad'})"><span class="wn">${j+1}</span><span class="wl" dir="auto"><b>${esc(LB(x.k))}</b><small>${isAI(x.k)?'AI practice':esc(TOPICS[x.k])}</small></span><span class="wp"><b>${x.ac}%</b>${x.a} attempts</span><button class="btn sm" data-act="dlec" data-v="${x.k}">Drill</button></li>`).join('')}</ol>`:'<p class="empty">Finish a quiz to see which lectures need work.</p>'}</section>`;
}
const cvSync=()=>{const e=$('.cvb');if(!e)return;e.style.setProperty('--cvs',CS[U.cfs]+'px');const f=$('#cfv');if(f)f.textContent=CS[U.cfs]+'px';$$('[data-act=cfs]').forEach(b=>b.disabled=(+b.dataset.v<0&&U.cfs<=0)||(+b.dataset.v>0&&U.cfs>=CS.length-1))};
function openCode(c){
  overlay(`<div class="glass modal cvm" role="dialog" aria-modal="true" aria-label="Code focus view"><div class="cvh"><h2>Code</h2><div class="fs" role="group" aria-label="Code size"><button class="ib" data-act="cfs" data-v="-1" aria-label="Smaller code">A−</button><span class="fsv" id="cfv"></span><button class="ib" data-act="cfs" data-v="1" aria-label="Larger code">A+</button></div><button class="ib" data-act="cwrap" aria-pressed="${U.cwrap}" aria-label="Wrap lines" title="Wrap lines">${icon('wrap')}</button><button class="ib" data-act="copy" data-src=".cvb" aria-label="Copy code" title="Copy code">${icon('copy')}</button><button class="ib" data-close aria-label="Close code view" data-focus>${icon('x')}</button></div><div class="cvb cv${U.cwrap?' wl':''}"><pre class="code"><code>${hl(c).split('\n').map(l=>'<span class="cl"></span>'+l).join('\n')}</code></pre></div></div>`);
  SFX.tap();cvSync();
}
document.addEventListener('click',e=>{
  const p=e.target.closest('pre.code');
  if(!p||p.classList.contains('cfg')||closeOv||e.target.closest('[data-act]')||String(getSelection()).length)return;
  openCode(p.textContent);
});
const KEYS=[['1 2 3 4','Answer (or A–D)'],['← →','Previous / next question'],['F','Flag question'],['S','Star question'],['H','50:50 (practice)'],['V','Code focus view'],['/','Search the bank'],['Ctrl K','Search the bank'],['M','Mute sounds'],['?','This list'],['Esc','Close']];
function keysSheet(){
  overlay(`<div class="glass modal sheet" role="dialog" aria-modal="true" aria-labelledby="kt"><div class="head"><h2 id="kt">Keyboard shortcuts</h2><button class="ib" data-close aria-label="Close" data-focus>${icon('x')}</button></div><dl class="kl">${KEYS.map(([k,d])=>`<div><dt>${k.split(' ').map(x=>`<kbd>${x}</kbd>`).join('')}</dt><dd>${d}</dd></div>`).join('')}</dl></div>`);
}

/* ---------- round 4: motion helpers ---------- */
let rio=null;
function reveal(){
  if(rio){rio.disconnect();rio=null}
  if(!MO()||!('IntersectionObserver'in window))return;
  const els=$$('.intro .rule,.intro h1>*,.lede p,.links a,.folio,.qa .qt,.ixh,.lx.all,.grp,.lr,.sv,.launch>*,.saves,.results .panel,.results .hs,.results .stat,.results .row,.mrows .row,.wk li,.sps .chip,.nav>*');if(!els.length)return;
  const t0=performance.now();
  rio=new IntersectionObserver(es=>{
    const init=performance.now()-t0<250;let n=0;es.sort((x,y)=>x.target._ri-y.target._ri);
    es.forEach(en=>{if(!en.isIntersecting)return;const el=en.target;rio.unobserve(el);const d=init?Math.min(el._ri,30)*48:Math.min(n++,7)*55;el.style.setProperty('--rd',d+'ms');el.classList.add('rvi');setTimeout(()=>el.classList.remove('rvh','rvi'),d+900)});
  },{threshold:0,rootMargin:'0px 0px -4% 0px'});
  els.forEach((el,i)=>{el._ri=i;el.classList.add('rvh');rio.observe(el)});
}
function countUp(){
  if(!MO())return;
  $$('.stats .stat b').forEach(e=>{
    const m=/^(\d[\d,]*)(%?)$/.exec(e.textContent.trim());if(!m)return;
    const to=+m[1].replace(/,/g,''),sf=m[2],loc=m[1].includes(',');if(!to)return;
    const t0=performance.now()+(e.closest('.metric')?900:150),f=t=>{if(!e.isConnected)return;const x=Math.max(0,Math.min(1,(t-t0)/700)),v=Math.round(to*(1-Math.pow(1-x,3)));e.textContent=(loc?v.toLocaleString('en-US'):v)+sf;if(x<1)requestAnimationFrame(f)};
    e.textContent='0'+sf;requestAnimationFrame(f);
  });
}
document.addEventListener('pointerout',e=>{
  const c=e.target.closest&&e.target.closest('.card,.anchor,.launch');if(!c||(e.relatedTarget&&c.contains(e.relatedTarget)))return;
  c.style.removeProperty('--rx');c.style.removeProperty('--ry');
});

function savesView(){
  if(!SAVES.length)return'';
  return `<section class="glass saves" aria-label="Quizzes in progress"><div class="svh"><h3>Quizzes in progress</h3><span>${SAVES.length} of ${SVN}</span></div><ul>${SAVES.map((r,i)=>{const rd=r.ans.filter(a=>a!==null).length;return `<li class="sv"><span class="svn" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><div class="svt"><b dir="auto">${esc(r.lbl||NAME(r.topic))}</b><small>${r.mode==='exam'?'Exam':'Practice'} · ${rd} / ${r.qs.length} answered · ${fmt(r.el)}</small><span class="svb"><i style="width:${Math.round(rd/r.qs.length*100)}%"></i></span></div><button class="btn p sm" data-act="resume" data-v="${r.id}">Resume</button><button class="btn sm" data-act="discard" data-v="${r.id}">Discard</button></li>`}).join('')}</ul></section>`;
}
document.addEventListener('click',e=>{
  const p=$('#spop');if(p&&!p.hidden&&!e.target.closest('#spop,[data-act=hud]')){p.hidden=true;const b=$('[data-act=hud]');if(b)b.setAttribute('aria-expanded',false)}
},true);

const curLec=()=>S.view==='quiz'&&S.qs[S.i]?S.qs[S.i].t:(S.topic||-1);
/* ---------- top bar ---------- */
(function(){const bar=$('.bar');if(!bar)return;let r=0;let lk=null;const set=()=>{r=0;const v=MO()&&scrollY>40?'1':'0';if(v===lk)return;lk=v;bar.style.setProperty('--k',v)};
addEventListener('scroll',()=>{if(!r)r=requestAnimationFrame(set)},{passive:true});new MutationObserver(set).observe(document.documentElement,{attributes:true,attributeFilter:['class']});set();
bar.addEventListener('pointermove',rafEv(e=>{if(e.pointerType!=='mouse'||!MO())return;const bq=bar.getBoundingClientRect(),t=e.target.closest&&e.target.closest('.ib'),q=t&&t.getBoundingClientRect();bar.style.setProperty('--hx',e.clientX-bq.left+'px');if(t){t.style.setProperty('--mx',e.clientX-q.left+'px');t.style.setProperty('--my',e.clientY-q.top+'px')}}));
bar.addEventListener('pointerleave',()=>bar.style.setProperty('--hx','-40%'));
bar.addEventListener('click',e=>{const t=e.target.closest('.ib');if(!t||!MO())return;replay(t,'ping');setTimeout(()=>t.classList.remove('ping'),700)})})();

/* ---- motion layer ---- */
let ENG=0;
function ringAt(el,n){if(!MO()||!el)return;for(let i=0;i<n;i++){const r=document.createElement('i');r.className='pring';r.style.animationDelay=i*130+'ms';el.append(r);setTimeout(()=>r.remove(),900+i*130)}}
function flourish(t,tier){if(!MO())return;$$('.flo').forEach(e=>e.remove());const f=document.createElement('div');f.className='flo '+(tier||'');f.setAttribute('aria-hidden','true');f.innerHTML='<i></i><b></b><span></span><b></b><i></i>';f.querySelector('span').textContent=t;document.body.append(f);setTimeout(()=>f.remove(),1550)}
function milestone(m){if(!MO())return;const b=$('#bar');if(!b)return;replay(b,'bpulse');const r=b.getBoundingClientRect();if(!exam())confetti(r.left+r.width*m/100*.98,r.top+4,{25:10,50:16,75:24,100:36}[m],6+m/25);flourish(m+'% complete',m>=75?'f5':'')}
{const _p=pick;pick=function(k){const on=S.view==='quiz',had=on&&S.ans[S.i]!==null,pr=on?answered():0;_p(k);if(!on||S.view!=='quiz'||had||S.ans[S.i]===null)return;
  document.documentElement.style.setProperty('--eg',Math.min(1,++ENG/40));
  const q=S.qs[S.i],ok=k===q.a,o=$$('.opt')[k],key=o&&o.querySelector('.key');
  if(MO()&&ok&&key){ringAt(key,2);const r=key.getBoundingClientRect();confetti(r.left+r.width/2,r.top+r.height/2,exam()?30:12,exam()?7:5)}
  if(!exam()){const s=$('#stk'),n=S.streak;if(s){s.style.setProperty('--sg',1+Math.min(.45,n*.032));
    if(ok&&n>=3){ringAt(s,n>=10?3:n>=5?2:1);
      if(n===3)flourish('3 in a row');else if(n===5)flourish('5 in a row','f5');
      else if(n>=10&&n%5===0){flourish(n+' in a row','f10');confetti(innerWidth/2,innerHeight*.4,Math.min(90,30+n*3),10+Math.min(4,n/10));callout(n)}
      else if(n>5)flourish(n+' in a row','f5')}}}
  const t=S.qs.length,a=answered();[25,50,75,100].forEach(m=>{if(pr/t*100<m&&a/t*100>=m)milestone(m)})}}
function callout(n){if(!MO())return;const c=document.createElement('div');c.className='call';c.setAttribute('aria-hidden','true');c.innerHTML='<b></b><span>unbroken</span>';c.querySelector('b').textContent=n;document.body.append(c);setTimeout(()=>c.remove(),1900)}
{const _m=syncMap;syncMap=function(){_m();$$('.cells .cell').forEach((c,i)=>c.style.setProperty('--i',Math.min(i,40)))}}
{const _a=applyUI;applyUI=function(){const t=shownTheme(),f=U.fs,bg=getComputedStyle(document.body).backgroundColor,chg=t&&t!==U.theme;
  if(MO()&&chg&&document.startViewTransition){try{const el=document.activeElement&&document.activeElement!==document.body?document.activeElement:$('#thm'),r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    const vt=document.startViewTransition(()=>{_a()});vt.ready.then(()=>document.documentElement.animate({clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${R}px at ${x}px ${y}px)`]},{duration:700,easing:'cubic-bezier(.16,1,.3,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});applyUI._f=f;return}catch(e){}}
  _a();if(!MO())return;if(chg){const v=document.createElement('div');v.className='veil';v.style.background=bg;document.body.append(v);setTimeout(()=>v.remove(),700)}
  if(f!==applyUI._f&&applyUI._f!=null)$$('.fs').forEach(bump);applyUI._f=f}}
function moveIxm(first){const ix=$('.ix'),m=ix&&ix.querySelector('.ixm'),c=ix&&ix.querySelector('.lx.on');if(!m)return;if(!c){m.style.opacity=0;return}
  const a=ix.getBoundingClientRect(),r=c.getBoundingClientRect();if(first)m.style.transition='none';m.style.height=r.height+'px';m.style.transform=`translate(${r.left-a.left-14}px,${r.top-a.top}px)`;m.style.opacity=1;if(first){void m.offsetWidth;m.style.transition=''}}
{const _r=render;render=function(){_r();if(S.view==='home')requestAnimationFrame(()=>moveIxm(true));if(S.view==='result'&&S.record)setTimeout(()=>{if(S.view==='result')flourish('New best','f10')},700)};
 const _s=refreshSetup;refreshSetup=function(){_s();moveIxm()}}
let dq=0;addEventListener('scroll',()=>{if(dq||!MO())return;dq=requestAnimationFrame(()=>{dq=0;const l=$('.launch');if(l){const v=Math.max(-6,Math.min(6,(scrollY-300)*.012)).toFixed(2);if(l._dy!==v){l._dy=v;l.style.setProperty('--dy',v)}}})},{passive:true});addEventListener('resize',()=>moveIxm(true));if(document.fonts)document.fonts.ready.then(()=>moveIxm(true));requestAnimationFrame(()=>moveIxm(true));

/* ---- sliding selection ---- */
function syncThumbs(){if(look()!=='fusion'){$$('.sthumb').forEach(e=>e.remove());return}$$('.seg,.themes').forEach(g=>{let t=g.querySelector(':scope>.sthumb');if(!t){t=document.createElement('i');t.className='sthumb';t.setAttribute('aria-hidden','true');g.prepend(t)}
  const b=g.querySelector(':scope>button[aria-pressed=true],:scope>button[aria-checked=true]');if(!b||!b.offsetWidth){t.classList.remove('on');t._s=0;return}
  const first=!t._s;if(first||!MO())t.style.transition='none';
  t.style.width=b.offsetWidth+'px';t.style.height=b.offsetHeight+'px';t.style.transform=`translate(${b.offsetLeft}px,${b.offsetTop}px)`;t.classList.add('on');
  if(first||!MO()){void t.offsetWidth;t.style.transition=''}t._s=1})}
{let q=0;const go=()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;syncThumbs()})};
 const SEL='.seg,.themes',hit=n=>n.nodeType===1&&(n.matches(SEL)||!!n.querySelector(SEL)||!!n.closest(SEL));
 new MutationObserver(ms=>{for(const m of ms){if(hit(m.target)){go();return}for(const n of m.addedNodes)if(hit(n)){go();return}}}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-pressed','aria-checked','hidden']});
 addEventListener('resize',go);if(document.fonts)document.fonts.ready.then(go);go()}

/* ---- extra wow ---- */
const CROSS='<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
function odoSet(el,v,intro,base){const prev=el._v;el._v=v;if(!MO()){el.replaceChildren(document.createTextNode(v));el._cols=null;return}
  const ch=[...v],dg=c=>/\d/.test(c);
  if(!intro&&el._cols&&prev&&el._cols.length===ch.length&&ch.every((c,i)=>dg(c)===dg(prev[i]))){ch.forEach((c,i)=>{if(dg(c))el._cols[i].style.setProperty('--d',c)});el.setAttribute('aria-label',v);return}
  el.replaceChildren();el._cols=[];el.setAttribute('role','img');el.setAttribute('aria-label',v);el.dataset.od=1;
  ch.forEach((c,i)=>{if(dg(c)){const o=document.createElement('span');o.className='od';o.setAttribute('aria-hidden','true');const st=document.createElement('span');st.className='ods';for(let n=0;n<10;n++){const t=document.createElement('i');t.textContent=n;st.append(t)}
    st.style.setProperty('--d',intro?0:c);st.style.setProperty('--od',intro?(base||0)+i*80+'ms':'0ms');o.append(st);el.append(o);el._cols.push(st);if(intro)requestAnimationFrame(()=>requestAnimationFrame(()=>st.style.setProperty('--d',c)))}
    else{const t=document.createElement('span');t.setAttribute('aria-hidden','true');t.textContent=c;el.append(t);el._cols.push(t)}})}
function odo(el,intro,base){if(!el||el._od)return;el._od=1;const cur=el.textContent;Object.defineProperty(el,'textContent',{get(){return el._v},set(v){odoSet(el,String(v))},configurable:true});odoSet(el,cur,intro,base)}
function odoAll(){if(!MO())return;$$('#sc,#an,#tm,#tm2,#stk b').forEach(e=>odo(e));if(S.view==='home')odo($('.metric b'),1,650)}
function wordsIn(){if(!MO())return;const h=$('.qcard h2');if(!h||h.dataset.w)return;h.dataset.w=1;const ws=h.textContent.split(/(\s+)/);h.textContent='';let n=0;ws.forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){h.append(document.createTextNode(w));return}const m=document.createElement('span');m.className='wm';const i=document.createElement('span');i.className='wi';i.style.setProperty('--w',Math.min(n++,22));i.textContent=w;m.append(i);h.append(m)})}
function stampIn(){if(S.view!=='result'||!MO())return;const sc=$('.results .score');if(!sc||sc.querySelector('.stamp'))return;const n=S.qs.length,t=S.record?'NEW BEST':((S.kind==='lec'||S.topic>0)&&answered()===n&&score()/n>=.6?'LECTURE COMPLETE':null);if(!t)return;
  const w=t.split(' '),sz=Math.min(22,80/Math.max(w[0].length,w[1].length)*1.5),d=document.createElement('div');d.className='stamp';d.setAttribute('aria-hidden','true');
  d.innerHTML=`<svg viewBox="0 0 120 120"><defs><filter id="inkf" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.2 1.7" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter></defs><g filter="url(#inkf)"><circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="60" cy="60" r="48" fill="none" stroke="currentColor" stroke-width="1"/><text x="60" y="${60-sz*.12}" text-anchor="middle" font-size="${sz}">${w[0]}</text><text x="60" y="${60+sz*1.0}" text-anchor="middle" font-size="${sz}">${w[1]}</text></g></svg>`;sc.append(d)}
{const _p2=pick;pick=function(k){const on=S.view==='quiz'&&S.ans[S.i]===null;_p2(k);if(!on||S.view!=='quiz'||S.ans[S.i]===null||exam()||!MO())return;
  const q=S.qs[S.i],o=$$('.opt'),mk=(b,ok,dl)=>{const kk=b&&b.querySelector('.key');if(!kk)return;kk.innerHTML=ok?CK:CROSS;kk.classList.add('flipk');if(dl)kk.style.animationDelay=dl+'ms'};
  mk(o[q.a],1,k===q.a?0:260);if(k!==q.a)mk(o[k],0,0)}}
{const _p3=pick;pick=function(k){const on=S.view==='quiz'&&S.ans[S.i]===null;_p3(k);if(!on||S.view!=='quiz'||S.ans[S.i]===null||!MO())return;
  const q=S.qs[S.i];if(exam()){const b=$$('.opt')[k];if(b)b.classList.add('now');return}
  }}

{const _sh=show;show=function(d){_sh(d);wordsIn()}}
{const _ar=animateResult;animateResult=function(){_ar();if(!MO())return;const sv=$('.ring svg'),vl=$('.ring .vl');if(!sv||!vl||!+vl.dataset.p)return;const p=+vl.dataset.p,g=document.createElementNS('http://www.w3.org/2000/svg','g');g.style.cssText='transform-origin:80px 80px;transform:rotate(0deg);transition:transform 1.4s cubic-bezier(.2,.8,.2,1)';g.innerHTML='<circle cx="150" cy="80" r="5" style="fill:var(--accent);stroke:none"/>';sv.append(g);setTimeout(()=>{g.style.transform=`rotate(${p*3.6}deg)`},60)}}
let LV=null;
{const _r2=render;render=function(){let f=null;if(LV!==null&&LV!==S.view&&MO()&&tier()==='high'&&app.firstElementChild){const r=app.getBoundingClientRect();f=document.createElement('div');f.className='fold';f.setAttribute('aria-hidden','true');f.inert=true;f.style.cssText=`top:${r.top+scrollY}px;left:${r.left}px;width:${r.width}px`;f.append(app.firstElementChild.cloneNode(true))}
  _r2();LV=S.view;if(f){document.body.append(f);setTimeout(()=>f.remove(),620)}
  odoAll();if(S.view==='quiz')wordsIn();stampIn();
  if(S.view==='home'){const ix=$('.ix');if(ix&&!ix.querySelector('.spine')){const sp=document.createElement('i');sp.className='spine';sp.setAttribute('aria-hidden','true');sp.innerHTML='<i></i><b></b>';ix.prepend(sp)}requestAnimationFrame(()=>{lookIO();spineSync()})}}}
/* the row crossing the middle of the screen is reported by an IntersectionObserver, so scrolling no longer measures every row */
let LIO=null;
function lookIO(){if(LIO){LIO.disconnect();LIO=null}const ix=$('.ix');if(!ix||!MO()||!window.IntersectionObserver)return;
  const rows=[...ix.getElementsByClassName('lr')];
  LIO=new IntersectionObserver(es=>{for(const e of es)e.target._mid=e.isIntersecting;
    const best=rows.find(r=>r._mid),past=best?null:ix.getBoundingClientRect().top<innerHeight/2;let f=1;
    rows.forEach(l=>{l.classList.toggle('look',l===best);if(l===best)f=0;l.classList.toggle('past',best?!!f&&l!==best:!!past)})},{rootMargin:'-50% 0px -50% 0px'});
  rows.forEach(r=>LIO.observe(r))}
function spineSync(){const ix=$('.ix');if(!ix||!MO())return;const sp=ix.querySelector(':scope>.spine');if(!sp||getComputedStyle(sp).display==='none')return;
  const r=ix.getBoundingClientRect(),vh=innerHeight,p=Math.max(0,Math.min(1,(vh*.5-r.top)/r.height)),a=p.toFixed(3),y=(p*r.height).toFixed(1);
  if(sp._a!==a||sp._y!==y){sp._a=a;sp._y=y;sp.style.setProperty('--sp',a);sp.style.setProperty('--spy',y)}}
const SDA=!!(window.CSS&&CSS.supports&&CSS.supports('animation-timeline','scroll()'));
{const th=document.createElement('div');th.id='thread';th.setAttribute('aria-hidden','true');document.body.append(th);let q=0;
 addEventListener('scroll',()=>{if(q||!MO())return;q=requestAnimationFrame(()=>{q=0;if(!SDA){const m=document.documentElement.scrollHeight-innerHeight;const v=m>0?Math.min(1,scrollY/m).toFixed(3):0;if(th._v!==v){th._v=v;th.style.setProperty('--sc',v)}}if(S.view==='home')spineSync()})},{passive:true})}
let MG=null;
document.addEventListener('pointermove',rafEv(e=>{if(e.pointerType!=='mouse'||!MO())return;const t=e.target.closest?e.target:null;if(!t)return;
  const b=t.closest('.btn.p:not(:disabled)');if(MG&&MG!==b){MG.style.removeProperty('--tx');MG.style.removeProperty('--ty');MG=null}
  if(b){MG=b;const r=b.getBoundingClientRect();b.style.setProperty('--tx',((e.clientX-r.left)/r.width-.5)*8+'px');b.style.setProperty('--ty',((e.clientY-r.top)/r.height-.5)*6+'px')}
  const c=t.closest('.btn:not(.p),.qt,.opt,.stat');if(c){const r=c.getBoundingClientRect();c.style.setProperty('--mx',e.clientX-r.left+'px');c.style.setProperty('--my',e.clientY-r.top+'px')}}),{passive:true});
document.addEventListener('pointerdown',e=>{if(!MO())return;const b=e.target.closest&&e.target.closest('.btn.p:not(:disabled)');if(!b)return;const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height)*2,i=document.createElement('i');i.className='ink';i.style.cssText=`left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px;width:${d}px;height:${d}px`;b.append(i);setTimeout(()=>i.remove(),700)});
odoAll();
/* ---------- startup animations, with sound ---------- */
function noise(at,dur,from,to,vol){
  const c=audio();if(!c)return;
  const t=c.currentTime+at,len=Math.ceil(c.sampleRate*dur),buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=buf;f.type='bandpass';f.Q.value=1.1;
  f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+dur*.45);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(BUS||OUT);s.start(t);s.stop(t+dur+.02);
}
const keys=(at,n,gap)=>{for(let i=0;i<n;i++)tone(1500+Math.random()*900,at+i*gap,.025,'square',.018)};
const chime=at=>{[523,659,784,1047].forEach((f,i)=>tone(f,at+i*.07,.55,'sine',.12));tone(2093,at+.3,.5,'sine',.035);tone(131,at,.7,'sine',.12)};
const CHIME_AT=1.72;
const INTRO_SFX={
  /* classic splash: whoosh, three typed lines, loading sweep, chime */
  splash(){noise(0,.55,250,2600,.16);tone(98,.02,.5,'sine',.14,196);keys(.12,6,.036);keys(.38,8,.034);keys(.68,7,.034);tone(220,.15,1.55,'triangle',.045,880);chime(CHIME_AT)},
};
let INTRO=null;const INTRO_CBS=[];
function afterIntro(fn){if(INTRO)INTRO_CBS.push(fn);else setTimeout(fn,400)}
let INTRO_SND=null;
function startIntroSound(){
  const c=audio();if(!c)return;
  const bus=c.createGain();bus.connect(OUT);INTRO_SND={bus,t0:c.currentTime};
  BUS=bus;try{INTRO_SFX.splash()}finally{BUS=null}
}
/* skipping: fade the build-up out quickly and land on the closing chime. If the chime has already begun, let it ring. */
function skipIntroSound(){
  const s=INTRO_SND;INTRO_SND=null;
  if(!s||!AC||AC.currentTime-s.t0>=CHIME_AT)return;
  try{const g=s.bus.gain,t=AC.currentTime;g.setValueAtTime(1,t);g.linearRampToValueAtTime(0,t+.22);setTimeout(()=>s.bus.disconnect(),400)}catch(e){}
  chime(.08);
}
function playIntro(replay){
  if(INTRO)return;
  if(!replay){try{if(sessionStorage.getItem('csq-intro'))return;sessionStorage.setItem('csq-intro','1')}catch(e){}}
  const tpl=document.getElementById('tpl-splash');
  const el=tpl.content.firstElementChild.cloneNode(true);document.body.append(el);
  if(U.motion)document.documentElement.classList.remove('still');
  const timers=[],later=(f,ms)=>timers.push(setTimeout(f,ms));
  let done=false,started=false;
  const block=$$('.wrap,.dock');block.forEach(e=>e.inert=true);
  const dismiss=skipped=>{
    if(done)return;done=true;timers.forEach(clearTimeout);
    if(skipped)skipIntroSound();
    el.classList.remove('gated');el.classList.add('out');
    document.documentElement.classList.toggle('still',!MO());
    if(MO())burst(innerWidth/2,innerHeight/2,24,7);
    document.removeEventListener('keydown',onKey,true);
    setTimeout(()=>{el.remove();block.forEach(e=>e.inert=false);INTRO=null;INTRO_CBS.splice(0).forEach(f=>setTimeout(f,450))},560);
  };
  INTRO=dismiss;
  function onKey(e){
    e.stopPropagation();
    if(el.classList.contains('gated'))return;
    if(['Escape','Enter',' '].includes(e.key)){e.preventDefault();dismiss(true)}
  }
  document.addEventListener('keydown',onKey,true);
  function run(sound){
    if(started||done)return;started=true;
    el.classList.remove('gated');const g=el.querySelector('.gate');if(g)g.remove();
    INTRO_SND=null;if(sound)startIntroSound();
    setTimeout(()=>{if(!done)el.addEventListener('click',()=>dismiss(true))},60);
    later(()=>dismiss(false),U.motion?2500:500);
  }
  /* no tap needed: play with sound only if the browser already allows audio, otherwise start silently */
  if(!U.sound||!U.isound||!U.motion){run(false);return}
  const c=audio();
  run(!!c&&(replay||c.state==='running'));
}

/* ---------- adaptive graphics quality ---------- */
const TIERS=['lite','balanced','high'];
/* phones: the classic glass themes (Midnight, Daylight) run in Balanced graphics unless the user picked a Graphics mode by hand */
const GLASS=['midnight','daylight'];
const forceBal=()=>!!window.IS_PHONE&&GLASS.includes(U.theme)&&!U.qmUser;
function setTier(t){const d=document.documentElement;if(forceBal())t='balanced';else if(FLAT.includes(U.theme)&&U.qm!=='lite')t='high';if(d.dataset.q===t)return;d.dataset.q=t;applyUI();if(!MO())stopFx();BGC.sync()}
function hintTier(){const n=navigator,m=n.deviceMemory,p=n.hardwareConcurrency||4;
  const gp=window.csqGPU?csqGPU():0;
  return (m&&m<=2)||p<=2||gp===2?'lite':(n.connection&&n.connection.saveData)||(m&&m<=4)||p<=4||gp===1||matchMedia('(hover:none),(pointer:coarse)').matches?'balanced':'high'}
function applyQM(){const v=U.qm;if(v==='full')setTier('high');else if(v==='balanced')setTier('balanced');else if(v==='lite')setTier('lite');else{const c=store.get('csq-tier');setTier(c&&TIERS.includes(c.tier)?c.tier:hintTier());tune(true)}}
const gfxOn=v=>U.qm===v&&!forceBal();
const gfxNote=()=>forceBal()?'Balanced on phones for glass themes. Pick a mode to change it':U.qm==='balanced'?'Lighter effects, easier on battery':U.qm==='auto'?'Auto picked: '+({high:'Full',balanced:'Balanced',lite:'Lite'})[tier()]:'Auto adapts to this device';
function setQM(v,manual){U.qm=v;if(manual)U.qmUser=true;saveUI();applyQM()}
/* measure real frame times for ~1.6 s (during the intro or the first screen) and move one step up or down */
function probe(ms){return new Promise(done=>{const d=[];let prev=0,t0=0,bad=false;const vis=()=>{bad=true};document.addEventListener('visibilitychange',vis,{once:true});
  requestAnimationFrame(function f(t){if(!t0)t0=t;if(prev)d.push(t-prev);prev=t;if(t-t0<ms&&!bad)return requestAnimationFrame(f);
    document.removeEventListener('visibilitychange',vis);if(bad||d.length<20)return done(null);d.sort((a,b)=>a-b);const med=d[d.length>>1];
    done({med,slow:d.filter(x=>x>Math.max(med*1.8,25)).length/d.length})})})}
async function tune(force){if(U.qm!=='auto'||document.hidden)return;const c=store.get('csq-tier');if(!force&&c&&TIERS.includes(c.tier)&&Date.now()-c.ts<12096e5)return;
  await new Promise(r=>setTimeout(r,300));const m=await probe(1600);if(!m||U.qm!=='auto')return;
  let t=tier(),i=TIERS.indexOf(t);if(m.slow>.25&&i>0)t=TIERS[i-1];else if(m.slow<.05&&i<2)t=TIERS[i+1];
  store.set('csq-tier',{tier:t,ts:Date.now(),med:Math.round(m.med*10)/10});setTier(t)}
/* watchdog: sustained long frames (thermal throttling, battery saver) step the quality down once */
let JK=[],JD=0;const JT0=performance.now();
/* lag hint: after repeated slow frames, offer a flat, opaque theme (once a day at most) */
/* phones are offered the same flat theme they start on; desktops get Dark. Nothing is offered when a flat theme is already on, since no lighter one exists */
const LAGT=window.IS_PHONE?phoneDefault():'dark',LAGN=themeName(LAGT);let LK=[],LH=0;
function lagHint(n){if(LH||FLAT.includes(U.theme)||!THEMES.some(t=>t[0]===LAGT))return;
  const z=store.get('csq-lagask');if(z&&Date.now()-z<864e5)return;
  LK=LK.filter(x=>n-x<10000);LK.push(n);if(LK.length<5)return;LH=1;store.set('csq-lagask',Date.now());
  setTimeout(showLag,3000)}
function showLag(){if(FLAT.includes(U.theme))return;
  $$('.toast').forEach(e=>e.remove());const d=document.createElement('div');d.className='toast lagt';d.setAttribute('role','status');
  d.innerHTML='<span>The site seems to be lagging. Try the lightest theme.</span><button class="go" data-act="lagyes">Switch to '+LAGN+'</button><button data-act="lagno" aria-label="Dismiss">Not now</button>';
  document.body.append(d);setTimeout(()=>d.remove(),20000)}
function jank(){const n=performance.now();if(n-JT0>=6000)lagHint(n);if(n-JT0<6000||JD||U.qm!=='auto')return;JK=JK.filter(x=>n-x<10000);JK.push(n);
  if(JK.length>=6){const i=TIERS.indexOf(tier());if(i>0){JD=1;const t=TIERS[i-1];store.set('csq-tier',{tier:t,ts:Date.now()});setTier(t);toast('Switched to smoother graphics (Settings → Graphics)')}}}
try{if(PerformanceObserver.supportedEntryTypes&&PerformanceObserver.supportedEntryTypes.includes('long-animation-frame'))
  new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.duration>=80&&e.renderStart)jank()}).observe({type:'long-animation-frame'})}catch(e){}

/* ---------- data layer: manifest + lazy per-topic chunks ---------- */
const OFFLINE=(()=>{const e=document.getElementById('offline-bundle');return e?JSON.parse(e.textContent):null})();
let M=null;
const topicCache=new Map(),pending=new Map();
async function getJSON(url,opt){const r=await fetch(url,opt);if(!r.ok)throw new Error(url+' '+r.status);return r.json()}
function hydrate(rows,t){
  const str=v=>typeof v==='number'?M.strings[v]:v;
  return rows.map(r=>{const q={t,q:str(r[0]),c:r[1]||'',o:r[2].map(str),a:r[3],e:r[4]||'',s:(r[5]||[]).map(i=>M.tags[i]),l:r[6]|0};if(r[7]>1)RECN.set(rk(q),r[7]);return q});
}
/* Q and everything derived from it is rebuilt whenever a topic arrives */
function rebuild(){Q.length=0;for(const k of TIDS)if(topicCache.has(k))for(const q of topicCache.get(k))Q.push(q);BANK=null;SIDX=null;STV++}
function loadTopic(id,priority){
  if(topicCache.has(id))return Promise.resolve();
  let p=pending.get(id);if(p)return p;
  const t=M.topics.find(x=>x.id===id);if(!t)return Promise.reject(new Error('unknown topic '+id));
  p=(OFFLINE?Promise.resolve(OFFLINE.topics[id]):getJSON(t.file+'?v='+t.v,priority?{priority}:undefined))
    .then(rows=>{topicCache.set(id,hydrate(rows,id));rebuild()}).finally(()=>pending.delete(id));
  pending.set(id,p);return p;
}
const loadAll=()=>Promise.all(M.topics.map(t=>loadTopic(t.id)));
const prefetch=id=>{const c=navigator.connection;if(M&&!(c&&c.saveData))loadTopic(id,'low').catch(()=>{})};
document.addEventListener('pointerover',e=>{const c=e.pointerType==='mouse'&&e.target.closest&&e.target.closest('.card');if(c&&+c.dataset.v)prefetch(+c.dataset.v)},{passive:true});

/* saved quizzes, stars and history refer to questions anywhere in the bank, so a returning user needs all topics */
let restoring=null,restored=false;
const hasUserData=()=>{const some=k=>{const v=store.get(k);return !!v&&Object.keys(v).length>0};return [SVK,PK,SK,WK,QK].some(some)};
function restore(){
  if(restored)return Promise.resolve();
  return restoring||(restoring=(hasUserData()?loadAll():Promise.resolve()).then(()=>{
    /* only now is it safe to read and rewrite the saves: doing it with a partial bank would drop them */
    SAVES=loadSaves();persistSaves();store.del(PK);restored=true;refreshHome();
  }).catch(e=>{restoring=null;throw e}));
}
function refreshHome(){
  if(S.view!=='home')return;
  const a=$('.qa'),b=$('#savesbox');if(a){const d=document.createElement('div');d.innerHTML=tiles();a.replaceWith(d.firstElementChild)}if(b)b.innerHTML=savesView();
}
/* resolves true once topic k (0 = every topic) is in memory and the user is still on the same screen */
async function withData(k){
  if(!M)return false;
  const view=S.view,slow=setTimeout(()=>toast('Loading questions…'),350);
  try{await restore();await(k?loadTopic(k):loadAll());return S.view===view}
  catch(e){console.error(e);toast('Could not load questions. Check your connection and try again.');return false}
  finally{clearTimeout(slow)}
}
const cssReady=new Promise(done=>{const l=document.getElementById(document.documentElement.dataset.look==='fusion'?'cssfx':'appcss');if(!l||l.media==='all'||l.sheet)return done();l.addEventListener('load',done);l.addEventListener('error',done);setTimeout(done,4000)});

/* ---------- start ---------- */
async function boot(){
  $('#srch').innerHTML=icon('search');$('#set').innerHTML=icon('gear');$('#thm').innerHTML=icon('palette');
  try{
    const[m]=await Promise.all([OFFLINE?OFFLINE.manifest:getJSON('data/manifest.json',{cache:'no-cache'}),cssReady]);
    M=m;
  }catch(e){
    console.error(e);
    app.innerHTML=`<p style="padding:32px 8px;text-align:center">${location.protocol==='file:'?'This copy needs a web server. To open the quiz straight from disk, use dist/cs-quiz-offline.html.':'Could not load the question bank. <button class="btn p sm" onclick="location.reload()">Retry</button>'}</p>`;
    return;
  }
  for(const t of M.topics){TOPICS[t.id]=t.title;TIDS.push(t.id);if(t.ai||t.bank)AIS.add(t.id);if(t.bank)SFS.add(t.id);if(t.lec)LECN[t.id]=t.lec}
  loadPrefs();applyUI();render();odoAll();playIntro(false);afterIntro(()=>chooseLanguage(()=>startTour(false)));
  restore().catch(e=>{console.error(e);toast('Could not load your saved progress. Reload to try again.')});
  if(S.topic)prefetch(S.topic);
  /* GPU detection waits for an idle moment, then can only lower the tier picked before first paint */
  const idle=window.requestIdleCallback||(f=>setTimeout(f,200));
  idle(()=>{if(U.qm==='auto'){const c=store.get('csq-tier');if(!(c&&TIERS.includes(c.tier)&&Date.now()-c.ts<12096e5)){const t=hintTier();if(TIERS.indexOf(t)<TIERS.indexOf(tier()))setTier(t)}}BGC.sync();tune()},{timeout:2000});
}
/* ---------- reset all progress (confirmation dialog, keeps theme / graphics / text size / tutorial flag) ---------- */
const RESET_KEYS=['csq-progress','csq-saves','csq-best','csq-wrong','csq-stars','csq-qstat','csq-hist'];
async function resetAll(){
  const ok=await ask('⚠️ Reset All Progress?','This will permanently erase your saved quizzes, best scores, weak-question history, stars and stats. Your theme, graphics mode and text-size settings will be kept. This action cannot be undone.','Reset everything');
  if(!ok)return;
  clearInterval(S.tm);clearTimeout(S.at);S.prog=null;S.qs=[];S.ans=[];S.flags=[];S.view='home';
  RESET_KEYS.forEach(k=>store.del(k));
  location.reload();
}

/* ---------- factory reset: back to the very first visit (settings, progress, tutorial flag, intro, offline cache) ----------
   Only this site's own 'csq-' entries are removed: on github.io other projects share the same origin and must not be touched. */
async function factoryReset(){
  const ok=await ask('⚠️ Factory reset?','This erases everything this site has saved on this device: saved quizzes, best scores, stars, history and stats, plus your theme, graphics, text-size and sound settings and the tutorial. It reloads as if you were opening it for the first time. This action cannot be undone.','Factory reset');
  if(!ok)return;
  FACTORY=true; /* from here nothing may save: pagehide/visibilitychange autosave would otherwise write progress back */
  clearInterval(S.tm);clearTimeout(S.at);S.prog=null;S.qs=[];S.ans=[];S.flags=[];S.view='home';
  const wipe=st=>{try{Object.keys(st).filter(k=>k.startsWith('csq-')).forEach(k=>st.removeItem(k))}catch(e){}};
  wipe(localStorage);wipe(sessionStorage);
  /* offline copy: only dropped while online, otherwise the reload could not fetch the site again */
  if(navigator.onLine!==false){
    try{if('caches'in window)for(const k of await caches.keys())if(k.startsWith('csq-'))await caches.delete(k)}catch(e){}
    try{if(navigator.serviceWorker)for(const r of await navigator.serviceWorker.getRegistrations())if(location.href.startsWith(r.scope))await r.unregister()}catch(e){}
  }
  wipe(localStorage);wipe(sessionStorage);
  location.replace(location.pathname);
}

/* ---------- first-visit spotlight tutorial (skippable, replayable from Settings) ---------- */
const TOUR_STEPS=[
  {sel:['#lng'],t:'Change the language',d:'Use this button any time to switch between English and العربية. You can also do it in Settings. Questions, code and answers stay as written.'},
  {sel:['#app .topics .card','#app .card'],t:'Pick a topic',d:'Choose a lecture, All Lectures, or one of the extra practice tabs. Your best score shows on each card.'},
  {sel:['#app .seg:has([data-act="mode"])'],up:1,t:'Practice or Exam',d:'Practice shows each answer straight away. Exam saves them for the end, but with animations on, a right first pick still sets off confetti.'},
  {sel:['#app [data-act="start"]'],t:'Start your quiz',d:'Questions keep their original order unless you switch shuffle on. You can also pick past final-exam questions only. Keys: 1–4 answer, ← → move, F flag.'},
  {modal:1,sel:['.modal .themes'],up:1,t:'Switch themes',d:'Pick Fusion, Fusion Dark, Midnight, Daylight, or the flat Light, Dark and AMOLED Black.'},
  {modal:1,sel:['.modal .hue'],t:'Accent colour',d:'Drag around the wheel to change the accent colour in every theme. Original blue switches to blue.'},
  {modal:1,sel:['.modal .themes .topt'],t:'Performance tip',d:'Glass themes like this one look great but cost more power.',w:'⚠️ Themes other than the flat ones (Light, Dark, AMOLED Black) use heavier visual effects that may reduce frame rates or increase battery usage on mobile and low-end devices. Dark (Full graphics) is recommended for best performance.'},
  {modal:1,sel:['.modal .fs'],up:1,t:'Text size',d:'Use A− and A+ to resize all text, including settings and code blocks. Code views also have their own size buttons.'},
  {modal:1,sel:['.modal .pwa'],t:'Install it like an app',d:'Tap Install App here to add it to your PC or phone home screen (or use the install icon in the Chrome/Edge address bar). On iPhone: Share, then Add to Home Screen. It then works offline.'},
];
let TOUR=null;
const seenTour=()=>{try{return localStorage.getItem('csq-onboarded')==='1'}catch(e){return false}};
const markTour=()=>{try{localStorage.setItem('csq-onboarded','1')}catch(e){}};
function startTour(force){
  if(TOUR||document.getElementById('tour-layer'))return;
  if(!force&&(seenTour()||S.view!=='home'||closeOv))return;
  const resolve=s=>{let e=s.sel.map(q=>[...document.querySelectorAll(q)].find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&!e.closest('#dock')})).find(Boolean);return e&&s.up?e.parentElement:e};
  const steps=TOUR_STEPS.map(s=>({...s,el:s.modal?null:resolve(s)}));
  const L=document.createElement('div');L.id='tour-layer';
  L.innerHTML=`<div id="tour-spotlight"></div><div id="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-t" aria-describedby="tour-d"><svg id="tour-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3 15h6v6h6v-6h6z" fill="currentColor"/></svg><div class="tc-n" id="tour-n"></div><h3 id="tour-t"></h3><p id="tour-d"></p><p id="tour-w" class="tc-warn" hidden></p><div class="tc-a"><button type="button" class="btn sm" data-act="tour-skip">Skip tutorial</button><span class="sp"></span><button type="button" class="btn sm" data-act="tour-back">Back</button><button type="button" class="btn p sm" data-act="tour-next"></button></div></div>`;
  document.body.append(L);
  const sp=L.querySelector('#tour-spotlight'),card=L.querySelector('#tour-card'),arrow=L.querySelector('#tour-arrow');
  const prev=document.activeElement;let i=-1,first=true;
  const idx=()=>steps.map((s,k)=>s.modal||(s.el&&s.el.isConnected)?k:-1).filter(k=>k>=0);
  function place(){
    const s=steps[i];if(!s||!s.el)return;
    const r=s.el.getBoundingClientRect(),p=6,vw=innerWidth,vh=innerHeight;
    const x=Math.max(2,r.left-p),y=Math.max(2,r.top-p),w=Math.min(vw-4,r.width+p*2);
    const cw=card.offsetWidth,ch=card.offsetHeight,gap=20;
    let h=Math.min(vh-4,r.height+p*2);
    /* target taller than the space left beside the card: dock the card at the bottom and clip the spotlight to what stays visible above it */
    const tall=r.height+p*2+gap+ch>vh-16;
    if(tall)h=Math.max(48,Math.min(h,vh-ch-16-y));
    sp.style.width=w+'px';sp.style.height=h+'px';sp.style.transform=`translate(${x}px,${y}px)`;
    let below=y+h+gap+ch<=vh-8,top=below?y+h+gap:y-gap-ch;
    if(tall){top=Math.max(8,vh-ch-8);below=true}
    else if(!below&&top<8){top=Math.max(8,vh-ch-8);below=true}
    const left=Math.min(Math.max(8,x+w/2-cw/2),vw-cw-8);
    card.style.transform=`translate(${left}px,${top}px)`;
    const ax=Math.min(Math.max(12,x+w/2-left-12),cw-36);
    arrow.style.left=ax+'px';arrow.style.top=below?'-1.35rem':'auto';arrow.style.bottom=below?'auto':'-1.35rem';arrow.style.transform=below?'none':'rotate(180deg)';
    arrow.style.display=(!tall&&(top>y+h||top+ch<y))?'':'none';
  }
  function show(n){
    const ok=idx();if(!ok.length)return end(true);
    i=n;const pos=ok.indexOf(i),s=steps[i];
    card.querySelector('#tour-n').textContent=(pos+1)+' / '+ok.length;
    card.querySelector('#tour-t').textContent=s.t;card.querySelector('#tour-d').textContent=s.d;
    card.querySelector('[data-act="tour-back"]').hidden=pos===0;
    const nx=card.querySelector('[data-act="tour-next"]');nx.textContent=pos===ok.length-1?'Got it':'Next';
    if(s.modal&&!document.querySelector('.modal'))settings();
    else if(!s.modal&&document.querySelector('.modal')&&closeOv)closeOv();
    if(s.modal){s.el=resolve(s);if(!s.el)return go(1)}
    card.querySelector('#tour-w').hidden=!s.w;card.querySelector('#tour-w').textContent=s.w||'';
    const tok=++showTok;
    /* scroll the target into view and outline it. 'instant' ignores the page's CSS scroll-behavior:smooth, which otherwise animates the scroll after we have already measured */
    const align=()=>{if(tok!==showTok||!s.el||!s.el.isConnected)return;s.el.scrollIntoView({block:s.el.getBoundingClientRect().height+card.offsetHeight+60>innerHeight?'start':'center',behavior:'instant'});place()};
    if(first){sp.style.transition=card.style.transition='none'}
    requestAnimationFrame(()=>{align();if(first){first=false;requestAnimationFrame(()=>{sp.style.transition=card.style.transition=''})}nx.focus({preventScroll:true});settle(tok,align)});
  }
  /* The Settings modal zooms in (overshooting) for ~0.4s, so its rects are wrong when first measured. Re-align once its animations finish, then keep re-measuring every frame until the target has stopped moving (also covers fonts/layout shifting). */
  let showTok=0,raf=0;
  function settle(tok,align){
    cancelAnimationFrame(raf);
    const m=document.querySelector('.modal');
    if(m){const an=[m,m.parentElement].filter(Boolean).flatMap(e=>e.getAnimations?e.getAnimations():[]);if(an.length)Promise.allSettled(an.map(a=>a.finished)).then(()=>{if(tok===showTok&&L.isConnected)align()})}
    const t0=performance.now();let last='',still=0;
    const tick=()=>{
      if(tok!==showTok||!L.isConnected)return;
      const s=steps[i],r=s&&s.el&&s.el.isConnected?s.el.getBoundingClientRect():null;
      const key=r?[r.left,r.top,r.width,r.height].map(v=>v.toFixed(1)).join():'';
      if(key!==last){last=key;still=0;place()}else still++;
      if(still<10&&performance.now()-t0<1500)raf=requestAnimationFrame(tick);else if(r)align();
    };
    raf=requestAnimationFrame(tick);
  }
  const go=d=>{const ok=idx(),p=ok.indexOf(i)+d;if(p>=ok.length)end(true);else if(p>=0)show(ok[p])};
  function end(){markTour();if(document.querySelector('.modal')&&closeOv)closeOv();document.removeEventListener('keydown',onKey,true);removeEventListener('resize',place);removeEventListener('scroll',place,true);cancelAnimationFrame(raf);showTok++;L.remove();TOUR=null;if(prev&&prev.isConnected)try{prev.focus({preventScroll:true})}catch(e){}}
  function onKey(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation()}
    else if(e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();go(1)}
    else if(e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();go(-1)}
    else if(e.key==='Tab'){const f=[...card.querySelectorAll('button:not([hidden])')];if(!f.length)return;const a=f.indexOf(document.activeElement);e.preventDefault();e.stopPropagation();f[(a+(e.shiftKey?-1:1)+f.length)%f.length].focus()}
    else if(!(e.key==='Enter'||e.key===' ')){if(/^(PageUp|PageDown|Home|End|ArrowUp|ArrowDown)$/.test(e.key))e.preventDefault();e.stopPropagation()}
  }
  L.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;if(a==='tour-skip')end();else if(a==='tour-next')go(1);else if(a==='tour-back')go(-1)});
  /* the page and Settings must not scroll behind the tutorial, or the outline drifts away from its target */
  const noScroll=e=>{e.preventDefault()};
  L.addEventListener('wheel',noScroll,{passive:false});L.addEventListener('touchmove',noScroll,{passive:false});
  document.addEventListener('keydown',onKey,true);addEventListener('resize',place);addEventListener('scroll',place,true);
  TOUR={end};
  const ok=idx();if(!ok.length){end();return}show(ok[0]);
}

/* ---------- first visit: pick a language (after the startup animation, before the tutorial) ---------- */
/* i18n.js handles the data-lang click and saves the choice, so this only has to close itself */
function chooseLanguage(then){
  let chosen=true;try{chosen=localStorage.getItem('csq-lang')!==null}catch(e){}
  if(chosen||S.view!=='home'||closeOv){then();return}
  const w=document.createElement('div');w.className='ov';w.id='lang-pick';
  w.innerHTML=`<div class="glass modal" role="dialog" aria-modal="true" aria-labelledby="lp-en lp-ar"><h2 id="lp-ar" lang="ar" dir="rtl">اختر لغتك</h2><h2 id="lp-en" lang="en" dir="ltr">Choose your language</h2><div class="lp-btns"><button type="button" class="btn" data-lang="ar" lang="ar" dir="rtl">العربية</button><button type="button" class="btn" data-lang="en" lang="en" dir="ltr">English</button></div></div>`;
  document.body.append(w);
  const block=$$('.wrap,.dock'),btns=[...w.querySelectorAll('button')];block.forEach(e=>e.inert=true);
  /* a choice is required, so Escape and the page shortcuts do nothing here */
  function onKey(e){
    e.stopPropagation();
    if(e.key==='Tab'||/^Arrow/.test(e.key)){e.preventDefault();btns[(btns.indexOf(document.activeElement)+1)%btns.length].focus()}
    else if(e.key!=='Enter'&&e.key!==' ')e.preventDefault();
  }
  document.addEventListener('keydown',onKey,true);
  w.addEventListener('click',e=>{if(!e.target.closest('[data-lang]'))return;
    document.removeEventListener('keydown',onKey,true);block.forEach(e=>e.inert=false);w.remove();setTimeout(then,300)});
  btns[0].focus({preventScroll:true});
}

/* ---------- installable app (PWA): offline shell + install button ---------- */
let deferredInstallPrompt=null;
const isInstalledStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIosSafari=()=>{const ua=navigator.userAgent;return /iP(hone|ad|od)/.test(ua)&&/WebKit/.test(ua)&&!/CriOS|FxiOS|OPiOS/.test(ua)};
function updateInstallUI(){
  const btn=document.getElementById('install-btn'),tip=document.getElementById('ios-install-tip'),bd=document.getElementById('installed-badge'),sa=isInstalledStandalone();
  if(btn)btn.hidden=sa||!deferredInstallPrompt;if(tip)tip.hidden=sa||!isIosSafari();if(bd)bd.hidden=!sa;
}
async function promptAppInstall(){if(!deferredInstallPrompt)return;deferredInstallPrompt.prompt();try{await deferredInstallPrompt.userChoice}catch(e){}deferredInstallPrompt=null;updateInstallUI()}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;updateInstallUI()});
addEventListener('appinstalled',()=>{deferredInstallPrompt=null;updateInstallUI()});
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)){addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(()=>{})})}

boot();

/* a phone on the default theme keeps following the system's light/dark switch */
if(DARK_MQ.addEventListener)DARK_MQ.addEventListener('change',()=>{if(window.IS_PHONE&&!U.themeUser){U.theme=phoneDefault();applyUI();setTier('high')}});
