/* art.js — 资料库的程序化图形：人物画像、各类条目的徽记图标、首页山水。
   人物画像按 FR.looks 里从原文读出的外貌字段来画；没有外貌记录的人物只画示意像。 */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function hash(s){ let h=2166136261; s=String(s||''); for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function rng(seed){ let s=seed>>>0||1; return ()=>((s=Math.imul(s^(s>>>15),2246822507)^Math.imul(s^(s>>>13),3266489909),(s^=s>>>16)>>>0)/4294967296); }
function hex(c){ c=c.replace('#',''); return [parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)]; }
function mix(a,b,t){ const x=hex(a),y=hex(b.length===4?'#'+b[1]+b[1]+b[2]+b[2]+b[3]+b[3]:b); return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join(''); }
function luma(c){ const x=hex(c); return .3*x[0]+.59*x[1]+.11*x[2]; }

/* ================= 人物画像 ================= */
const SKIN={常:'#f0d0b0',白:'#f8e5d6',黑:'#c69570',黄:'#e3c888',红:'#e2a48c',青:'#a9bdaf',苍白:'#ece8e0'};
const HAIR={黑:'#23272a',白:'#f1f3f2',灰:'#a6aeae',红:'#a8432f',金:'#c9a441',银:'#d3dbe1',紫:'#6d4f8f',绿:'#4f7f5d',蓝:'#46698f'};
const ROBE={白:'#f4f2e9',青:'#5b9c96',蓝:'#3f6ea5',黑:'#2c2f35',红:'#b0413a',黄:'#d6ad3e',紫:'#7a548f',绿:'#4f8f5f',灰:'#8f9797',银:'#c6cfd5',金:'#c79a2e',褐:'#8a6a4a',粉:'#dfa3ad',彩:'#d98a5a'};
const LINE='#2a2622';
const REGION_HUE={天南:150,乱星海:205,大晋:36,慕兰草原:84,天澜草原:84,阴冥之地:280,极西之地:22,无边海:195,其他:175};
const BG={
  天南:'<path d="M0 72L16 50l10 11 13-22 13 19 12-15 14 21 22-18v54H0z"/>',
  乱星海:'<path d="M0 60q8-6 16 0t16 0 16 0 16 0 16 0 16 0 16 0v40H0z"/><path d="M0 70q8-6 16 0t16 0 16 0 16 0 16 0 16 0 16 0v30H0z"/>',
  大晋:'<path d="M0 64h10v-6h8v6h10v-6h8v6h10v-12h8v12h10v-6h8v6h10v-6h8v6h10v36H0z"/>',
  草原:'<path d="M0 68q25-12 50-4t50-6v42H0z"/>',
};
function tierOf(realm){ realm=String(realm||''); if(/化神/.test(realm)) return 5; if(/元婴|大修士/.test(realm)) return 4; if(/结丹|金丹/.test(realm)) return 3; if(/筑基/.test(realm)) return 2; if(/炼气|练气/.test(realm)) return 1; return 0; }

/* 把条目 + 原文外貌记录合成画像参数；没有记录时只按性别、称呼里的字给出示意 */
function traitsOf(e,look,ctx){
  const t={g:e.gender==='女'?'女':e.gender==='男'?'男':'?',tier:tierOf(e.realm),verified:false};
  const nm=e.name+' '+(e.alias||[]).join(' ');
  if(look&&(look.evidence||[]).length){ t.verified=true;
    t.age=look.age; t.build=look.build; t.skin=look.skin; t.hair=look.hair; t.hs=look.hairstyle; t.beard=look.beard; t.hw=look.headwear;
    t.robe=look.robe; t.garb=look.garb; t.kind=look.kind; t.mood=look.mood; t.marks=look.marks||[]; if(t.g==='?'&&look.headwear==='面纱') t.g='女'; }
  else {
    if(/童子|小童|童儿/.test(nm)) t.age='童';
    else if(/老者|老头|老怪|老魔|老祖|老妪|婆婆|上人|祖师|翁|叟|老人|老道|居士|真人/.test(nm)) t.age='老';
    else if(/夫人|氏$|大汉|中年|妇人/.test(nm)) t.age='中';
    else if(/少年|少女|青年|仙子|姑娘|丫头|公子/.test(nm)) t.age='青';
    if(/和尚|禅师|僧|大师$|佛/.test(nm)) t.hw='僧';
    else if(/道士|道长|道人|真人|老道|散人/.test(nm)) t.hw='道冠';
    else if(/儒生|书生|先生/.test(nm)) t.hw='儒巾';
    if(t.g==='?') t.hw='斗篷';
    t.marks=[];
  }
  const h=hash(e.faction||e.name);
  t.region=(ctx&&ctx.region)||'';
  t.hue=REGION_HUE[t.region]!=null?REGION_HUE[t.region]:[150,205,36,84,280,22][h%6];
  if(!t.robe){ t.robeAuto=true; t.robe=['青','蓝','灰','褐','绿','紫','白','黑'][h%8]; }
  return t;
}

function avatar(t,opt){ t=t||{}; opt=opt||{};
  const fem=t.g==='女', child=t.age==='童', old=t.age==='老', young=t.age==='少'||t.age==='青'||(!t.age&&fem);
  const kind=t.kind||'人'; let line=LINE;
  let skin=SKIN[t.skin]||SKIN['常'], hair=HAIR[t.hair]||(old?HAIR['灰']:HAIR['黑']), robe=ROBE[t.robe]||ROBE['灰'], op=1, eyeC=LINE;
  if(kind==='鬼') skin=t.skin?skin:'#bccbc0';
  if(kind==='尸') skin=t.skin?skin:'#9db0a5';
  if(kind==='魔'){ skin=t.skin?skin:'#9a86a6'; eyeC='#b5271f'; }
  if(kind==='傀儡') skin=t.skin?skin:'#d2ad74';
  if(kind==='魂'){ skin='#dcebf0'; hair='#8fb3c4'; robe='#a9cad6'; line='#4d7488'; eyeC=line; op=.84; }
  const skinSh=mix(skin,'#6b4632',.2), trim=luma(robe)>150?mix(robe,'#3c3c3c',.38):mix(robe,'#ffffff',.55), robeDk=mix(robe,'#000000',.3);
  const st=`stroke="${line}" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"`;
  const bald=t.hw==='僧'||t.hair==='无'||t.hs==='光头';
  let hs=t.hs||''; if(bald) hs='光头'; else if(!hs||!/束髻|披发|长发|发髻|双髻|辫|乱发/.test(hs)) hs=fem?(child||t.age==='少'?'双髻':'发髻'):(child?'双髻':'束髻');
  if(fem&&hs==='束髻') hs='发髻';
  const build=t.build||(fem||child?'瘦':'常');
  const BODY={瘦:'M17 100C19 84 34 76 50 76s31 8 33 24z',常:'M11 100C13 81 31 73 50 73s37 8 39 27z',壮:'M4 100C6 77 28 70 50 70s44 7 46 30z',胖:'M2 100C3 75 26 71 50 71s47 4 48 29z'}[build];
  const HEAD=build==='胖'?'M32.5 43C32.5 27 67.5 27 67.5 44c0 12-8 21-17.5 21S32.5 56 32.5 44z':fem?'M35 43C35 28 65 28 65 43c0 10-7.5 20.5-15 20.5S35 53 35 43z':build==='瘦'?'M35 43C35 27 65 27 65 43c0 9.5-5.500 21.5-15 21.5S35 52.5 35 43z':'M34 43C34 27 66 27 66 43c0 11-7 21.5-16 21.5S34 54 34 43z';
  const hood=t.hw==='斗篷', mask=t.hw==='面具';
  let back='', body='', face='', front='', over='';

  /* —— 身后：斗篷兜帽、披散的长发、儒巾飘带 —— */
  if(hood) back+=`<path d="M24 80C17 37 33 11 50 11s33 26 26 69q-12-8-26-8t-26 8z" fill="${robe}" ${st}/>`;
  else if(!bald){
    if(fem||hs==='披发'||hs==='长发'||hs==='乱发') back+=fem?`<path d="M30 46C26 16 74 16 70 46l3.5 36q-11-9-23.5-9t-23.5 9z" fill="${hair}" ${st}/>`:`<path d="M31 46C27 17 73 17 69 46l2.5 27q-10-6-21.500-6t-21.500 6z" fill="${hair}" ${st}/>`;
    if(t.hw==='儒巾') back+=`<path d="M41 28l-7 33 4.500 1 6-32zM59 28l7 33-4.500 1-6-32z" fill="#3b4654" ${st}/>`;
  }
  /* —— 身体与衣领 —— */
  body+=`<path d="${BODY}" fill="${robe}" ${st}/>`;
  if(t.garb==='甲'){ body+=`<path d="M8 100q2-16 14-22 8 4 6 22zM92 100q-2-16-14-22-8 4-6 22z" fill="${mix(robe,'#ffffff',.25)}" ${st}/><path d="M36 78h28M38 86h24M40 94h20" fill="none" stroke="${line}" stroke-width=".8" opacity=".55"/>`; }
  else if(t.garb==='兽皮'){ body+=`<path d="M28 77l4 5 4-4 4 6 5-5 5 6 5-6 5 5 4-6 4 4 4-5q-22-9-44 0z" fill="${mix(robe,'#f3ead8',.6)}" ${st}/>`; }
  else if(t.garb==='僧衣'){ body+=`<path d="M30 76q20 16 42 24H40q-10-10-10-24z" fill="${trim}" ${st}/>`; }
  body+=`<path d="M44.5 58h11v13.500q-5.500 5-11 0z" fill="${skinSh}" ${st}/>`;
  if(t.garb!=='兽皮'&&t.garb!=='僧衣'){
    body+=`<path d="M42 71.500L50 86.500l8-15q-8 4-16 0z" fill="#f6f3ea" ${st}/>`;
    body+=`<path d="M56.5 70.500l4 2L51 88l-2.800-3.800z" fill="${trim}" ${st}/><path d="M43.500 70.500L57 93l-3.500 3L39.500 72.500z" fill="${trim}" ${st}/>`;
    if(t.garb==='宫装'||t.garb==='锦衣') body+=`<path d="M22 92q4-10 10-13M78 92q-4-10-10-13" fill="none" stroke="#d3a733" stroke-width="1.6"/><circle cx="50" cy="93" r="2.200" fill="#d3a733" stroke="${line}" stroke-width=".6"/>`;
    if(t.garb==='道袍') body+=`<path d="M30 100q2-14 9-22M70 100q-2-14-9-22" fill="none" stroke="${robeDk}" stroke-width="2.400"/>`;
    if(t.garb==='粗布') body+=`<path d="M66 86h8v7h-8z" fill="${mix(robe,'#000000',.15)}" stroke="${line}" stroke-width=".7" stroke-dasharray="1.5 1.5"/>`;
  }
  /* —— 头 —— */
  face+=`<ellipse cx="33.600" cy="46" rx="2.700" ry="3.700" fill="${skin}" ${st}/><ellipse cx="66.400" cy="46" rx="2.700" ry="3.700" fill="${skin}" ${st}/>`;
  face+=`<path d="${HEAD}" fill="${mask?'#ebe6d8':skin}" ${st}/>`;
  const mood=t.mood||''; const stern=/冷|厉|阴|威/.test(mood), smile=/笑|憨/.test(mood)||(child&&!stern);
  const browC=(old&&luma(hair)>150)?hair:line;
  if(mask){
    face+=`<path d="M39.500 46h7.500M53 46h7.500" fill="none" stroke="${line}" stroke-width="2.200" stroke-linecap="round"/><path d="M50 31.500v8" stroke="#b5372b" stroke-width="1.800" stroke-linecap="round"/><path d="M45 57h10" stroke="${line}" stroke-width="1" opacity=".5"/>`;
  } else {
    /* 眉 */
    if(old) face+=`<path d="M38.600 41.800q3-2.800 8-1.300M61.400 41.800q-3-2.800-8-1.300" fill="none" stroke="${browC}" stroke-width="2" stroke-linecap="round"/>`+(browC!==line?`<path d="M38.600 41.800q3-2.800 8-1.300M61.400 41.800q-3-2.800-8-1.300" fill="none" stroke="${line}" stroke-width=".5" opacity=".5"/>`:'');
    else if(stern) face+=`<path d="M39.400 39.600l7.200 2M60.600 39.600l-7.200 2" fill="none" stroke="${line}" stroke-width="${fem?1.3:1.9}" stroke-linecap="round"/>`;
    else face+=`<path d="M39.600 41q3.500-${fem?1.6:1.2} 7 0M53.400 41q3.500-${fem?1.6:1.2} 7 0" fill="none" stroke="${line}" stroke-width="${fem?1.1:1.7}" stroke-linecap="round"/>`;
    /* 眼 */
    if(kind==='鬼'||kind==='尸') face+=`<circle cx="43.200" cy="46.200" r="3.300" fill="#232a27" opacity=".6"/><circle cx="56.800" cy="46.200" r="3.300" fill="#232a27" opacity=".6"/><circle cx="43.200" cy="46.200" r="1" fill="${kind==='尸'?'#f3f3ee':'#cfe9d6'}"/><circle cx="56.800" cy="46.200" r="1" fill="${kind==='尸'?'#f3f3ee':'#cfe9d6'}"/>`;
    else if(kind==='傀儡') face+=`<circle cx="43.200" cy="46.200" r="2.300" fill="#fbf8ee" ${st}/><circle cx="56.800" cy="46.200" r="2.300" fill="#fbf8ee" ${st}/>`;
    else if(smile&&!fem) face+=`<path d="M40.400 46.800q2.800-3 5.600 0M54 46.800q2.800-3 5.600 0" fill="none" stroke="${eyeC}" stroke-width="1.500" stroke-linecap="round"/>`;
    else if(fem) face+=`<path d="M39.800 46.400q3.400-3.400 6.800 0M53.400 46.400q3.400-3.400 6.800 0" fill="none" stroke="${eyeC}" stroke-width="1.400" stroke-linecap="round"/><circle cx="43.200" cy="46.500" r="1.500" fill="${eyeC}"/><circle cx="56.800" cy="46.500" r="1.500" fill="${eyeC}"/><path d="M39.800 46.400l-1.500-1M60.200 46.400l1.500-1" stroke="${eyeC}" stroke-width="1" stroke-linecap="round"/>`+(mood==='媚'?`<path d="M38.600 47.500q4.500 1.500 8 0M53.400 47.500q4.500 1.500 8 0" fill="none" stroke="#c9605a" stroke-width="1.200" opacity=".6"/>`:'');
    else if(stern) face+=`<path d="M40.200 45.200l6 1.300M59.800 45.200l-6 1.300" fill="none" stroke="${eyeC}" stroke-width="1.900" stroke-linecap="round"/>`;
    else face+=`<ellipse cx="43.200" cy="46" rx="1.700" ry="2.100" fill="${eyeC}"/><ellipse cx="56.800" cy="46" rx="1.700" ry="2.100" fill="${eyeC}"/>`;
    /* 鼻、口、腮 */
    face+=`<path d="M50 47.800v3.800q0 1.200-1.600 1.200" fill="none" stroke="${line}" stroke-width=".9" opacity=".45" stroke-linecap="round"/>`;
    if(fem) face+=`<path d="M47.500 57q2.500 ${stern?.4:1.7} 5 0" fill="none" stroke="#b5483e" stroke-width="1.700" stroke-linecap="round"/>`;
    else if(smile) face+=`<path d="M46.200 56.400q3.800 2.800 7.600 0" fill="none" stroke="${line}" stroke-width="1.300" stroke-linecap="round"/>`;
    else if(stern) face+=`<path d="M46.800 57.600q3.200-1.300 6.400 0" fill="none" stroke="${line}" stroke-width="1.300" stroke-linecap="round"/>`;
    else face+=`<path d="M47 57h6" fill="none" stroke="${line}" stroke-width="1.300" stroke-linecap="round"/>`;
    if((fem&&!old)||child) face+=`<circle cx="40.400" cy="52.500" r="2.800" fill="#e58f8f" opacity=".32"/><circle cx="59.600" cy="52.500" r="2.800" fill="#e58f8f" opacity=".32"/>`;
    if(old||(t.marks||[]).some(m=>/皱纹/.test(m))) face+=`<path d="M43 34.600q7-1.600 14 0M44.500 37.300q5.500-1.200 11 0M44.800 52q-1.200 3 .4 5.500M55.200 52q1.200 3-.4 5.500" fill="none" stroke="${line}" stroke-width=".8" opacity=".32" stroke-linecap="round"/>`;
    if(kind==='妖') face+=`<path d="M50 32.500l1.700 2.800-1.700 2.800-1.700-2.800z" fill="#b5372b"/>`;
    if(kind==='傀儡') face+=`<path d="M45.500 57.500v7M54.500 57.500v7M50 28v6" fill="none" stroke="${line}" stroke-width=".9" opacity=".7"/>`;
    if(kind==='尸') face+=`<path d="M56 52l6 3.500M57.800 51.200l.8 3.600M60.300 52.600l.8 3.600" fill="none" stroke="${line}" stroke-width=".8" opacity=".7"/>`;
    for(const m of (t.marks||[])){
      if(/疤/.test(m)) face+=`<path d="M55.500 49.500l6.500 7M57 52.500l2-1.800M59.300 55l2-1.800" fill="none" stroke="#8a3b30" stroke-width="1.100" stroke-linecap="round"/>`;
      if(/独眼|独目/.test(m)) face+=`<ellipse cx="56.800" cy="46" rx="4.200" ry="3.600" fill="${line}"/><path d="M34.500 40l31 9" stroke="${line}" stroke-width="1.100"/>`;
      if(/獠牙/.test(m)) face+=`<path d="M46.500 57l1 3.600 1-3.600zM51.500 57l1 3.600 1-3.600z" fill="#fbf8ee" stroke="${line}" stroke-width=".5"/>`;
    }
  }
  /* —— 发 —— */
  if(!hood&&!bald){
    const cap=hs==='乱发'?'M32 46l-2-9 4 2-1-10 5 3 2-8 5 5 5-7 5 7 5-5 2 8 5-3-1 10 4-2-2 9C65 37 58 32.500 50 32.500S35 37 32 46z'
      :(fem||hs==='披发'||hs==='长发')?'M33.200 46C30 21 70 21 66.800 46C65 38 58 33.500 50 34.800C42 33.500 35 38 33.200 46z'
      :old?'M33.400 45C30.500 21 69.500 21 66.600 45c-1.600-10-6-15.800-16.600-15.800S35 35 33.400 45z'
      :'M33.400 45C30.500 21 69.500 21 66.600 45c-1.600-8-6-13-16.600-13S35 37 33.400 45z';
    front+=`<path d="${cap}" fill="${hair}" ${st}/>`;
    if(fem||hs==='披发'||hs==='长发') front+=`<path d="M50 34.800V25" stroke="${luma(hair)>120?line:'#ffffff'}" stroke-width=".7" opacity=".4"/>`;
    if(hs==='束髻'&&t.hw!=='头盔'&&t.hw!=='斗笠'&&t.hw!=='儒巾'){
      front+=`<ellipse cx="50" cy="20.500" rx="6.400" ry="5.700" fill="${hair}" ${st}/>`;
      if(t.hw==='道冠') front+=`<path d="M45 13.500h10l-1.500 9.500h-7z" fill="${t.tier>=4?'#d3a733':'#3a3f45'}" ${st}/><path d="M39.500 19h21" stroke="${t.tier>=4?'#8a6a2a':'#8a6a3a'}" stroke-width="1.700" stroke-linecap="round"/>`;
      else front+=`<path d="M45.500 24.300h9v2.700h-9z" fill="${old?'#7d8686':'#a5372b'}" ${st}/><path d="M40.500 20.500h19" stroke="${t.tier>=4?'#c79a2e':'#8a6a3a'}" stroke-width="1.700" stroke-linecap="round"/>`;
    }
    if(hs==='发髻'){
      front+=`<ellipse cx="50" cy="18.500" rx="10.500" ry="6.800" fill="${hair}" ${st}/><path d="M33.200 45q-2.800 10-.6 20l3.300-.4q-1.700-9-.2-17zM66.800 45q2.800 10 .6 20l-3.300-.4q1.700-9 .2-17z" fill="${hair}" ${st}/>`;
      if(t.hw!=='凤冠') front+=`<path d="M57 15.500l11-4.800" stroke="#c79a2e" stroke-width="1.700" stroke-linecap="round"/><circle cx="68.800" cy="10.200" r="1.900" fill="#b5372b" stroke="${line}" stroke-width=".6"/><path d="M65.500 12.200v5.500" stroke="#c79a2e" stroke-width=".9"/><circle cx="65.500" cy="18.600" r="1.100" fill="#c79a2e"/>`;
    }
    if(hs==='长发'||hs==='披发'){ if(fem) front+=`<path d="M33 46Q28.500 66 32.500 88l6.500-1Q35.500 68 36.600 50zM67 46Q71.500 66 67.500 88l-6.500-1Q64.500 68 63.400 50z" fill="${hair}" ${st}/><path d="M63 31l5-3 1 5z" fill="#dfa3ad" stroke="${line}" stroke-width=".6"/>`; }
    if(hs==='双髻') front+=`<circle cx="37.500" cy="22.500" r="6.600" fill="${hair}" ${st}/><circle cx="62.500" cy="22.500" r="6.600" fill="${hair}" ${st}/><path d="M35.500 28.500l-3 6M64.500 28.500l3 6" stroke="#a5372b" stroke-width="1.800" stroke-linecap="round"/>`;
    if(hs==='辫') front+=`<path d="M34 48q-3.500 5 0 10t0 10 0 10M66 48q3.500 5 0 10t0 10 0 10" fill="none" stroke="${hair}" stroke-width="4.600" stroke-linecap="round"/><path d="M34 48q-3.500 5 0 10t0 10 0 10M66 48q3.500 5 0 10t0 10 0 10" fill="none" stroke="${luma(hair)>120?line:'#ffffff'}" stroke-width=".8" stroke-dasharray="1 4" opacity=".6"/>`;
  }
  if(bald&&!hood){ front+=`<path d="M40 31.500q4-4.500 9.500-5" fill="none" stroke="#ffffff" stroke-width="1.400" opacity=".5" stroke-linecap="round"/>`;
    if(t.hw==='僧') front+=`<g fill="${mix(skin,'#6b4632',.45)}"><circle cx="46" cy="31" r=".9"/><circle cx="50" cy="30.500" r=".9"/><circle cx="54" cy="31" r=".9"/><circle cx="46" cy="34.300" r=".9"/><circle cx="50" cy="33.800" r=".9"/><circle cx="54" cy="34.300" r=".9"/></g>`; }
  /* —— 头上的东西 —— */
  if(t.hw==='儒巾') front+=`<path d="M34.500 34C33.500 16 66.500 16 65.500 34q-15.500-5.500-31 0z" fill="#3b4654" ${st}/><path d="M38 23q12-6 24 0" fill="none" stroke="${line}" stroke-width=".8" opacity=".6"/>`;
  if(t.hw==='斗笠') front+=`<path d="M34.500 41q15.500-6 31 0v5q-15.500-5-31 0z" fill="#000000" opacity=".16"/><path d="M13 37Q50 1 87 37Q50 29.500 13 37z" fill="#c8a86a" ${st}/><path d="M50 8.500v22M34 20l6.500 12M66 20l-6.500 12" fill="none" stroke="${line}" stroke-width=".7" opacity=".4"/>`;
  if(t.hw==='头巾') front+=`<path d="M33.600 39q16.400-7.500 32.800 0v-4.400q-16.400-7.500-32.800 0z" fill="#a5372b" ${st}/><path d="M66 36l6.500 5-1.200 3-6-4z" fill="#a5372b" ${st}/>`;
  if(t.hw==='头盔') front+=`<path d="M32.500 45C30 19 70 19 67.500 45l-3-7q-14.500-7-29 0z" fill="#9aa2a7" ${st}/><path d="M50 21v-9" stroke="#a5372b" stroke-width="3" stroke-linecap="round"/><path d="M36 35q14-6 28 0" fill="none" stroke="#ffffff" stroke-width="1" opacity=".5"/>`;
  if(t.hw==='凤冠') front+=`<path d="M38.500 27l3-11 4 6.500 4.500-10 4.500 10 4-6.500 3 11q-11.500-4.500-23 0z" fill="#d3a733" ${st}/><circle cx="50" cy="20.500" r="1.800" fill="#b5372b"/><circle cx="43" cy="23.500" r="1.200" fill="#b5372b"/><circle cx="57" cy="23.500" r="1.200" fill="#b5372b"/><path d="M36.500 30v9M63.500 30v9" stroke="#d3a733" stroke-width="1"/><circle cx="36.500" cy="40" r="1.300" fill="#d3a733"/><circle cx="63.500" cy="40" r="1.300" fill="#d3a733"/>`;
  if(t.hw==='发簪'&&hs!=='发髻') front+=`<path d="M56 19l12-6" stroke="#c79a2e" stroke-width="1.800" stroke-linecap="round"/><circle cx="69" cy="12.500" r="2" fill="#4f8f8a" stroke="${line}" stroke-width=".6"/>`;
  if(hood) front+=`<path d="${HEAD}" fill="#000000" opacity=".2"/><path d="M33 47C31 26 69 26 67 47C64 35 57 30.500 50 30.500S36 35 33 47z" fill="${robe}" ${st}/>`;
  if(t.hw==='面纱') over+=`<path d="M35 49.500q15-4.500 30 0l2 15q-3 4-5.500 1.500-3 5-6 2-2.500 4.500-5.500 2-3 3-5.500-1.500-3 3-6-2-2.500 2-5.500-1.500z" fill="#ffffff" opacity=".66" stroke="${line}" stroke-width=".6" stroke-opacity=".5"/>`;
  /* —— 须 —— */
  if(!fem&&!mask&&t.beard&&t.beard!=='无'){ const bc=hair, bs=`fill="${bc}" ${st}`;
    if(t.beard==='长须') over+=`<path d="M43 58q7 3 14 0 1.500 15-7 27-8.500-12-7-27z" ${bs}/><path d="M44 54.800q3-2 6 0 3-2 6 0-3 2.500-6 1-3 1.500-6-1z" ${bs}/>`;
    if(t.beard==='短须') over+=`<path d="M39.500 55.500q10.500 11.500 21 0-1 7-10.500 8.800-9.500-1.800-10.500-8.800z" fill="${bc}" opacity=".7"/><path d="M44.500 54.800q5.500-2.500 11 0" fill="none" stroke="${bc===HAIR['黑']?line:bc}" stroke-width="1.700" stroke-linecap="round"/>`;
    if(t.beard==='山羊胡') over+=`<path d="M47 60.500q3 1.200 6 0l-3 10.500z" ${bs}/><path d="M44.500 54.800q5.500-2 11 0" fill="none" stroke="${luma(bc)>150?bc:line}" stroke-width="1.300" stroke-linecap="round"/>`;
    if(t.beard==='络腮') over+=`<path d="M34.600 47q1.400 13 9.400 17 6 2.500 12 0 8-4 9.400-17-3.400 9.500-9.400 9.500-6-2-12 0-6 0-9.400-9.500z" ${bs}/>`;
    if(t.beard==='八字胡') over+=`<path d="M49.500 54.500q-4-1.500-6.500 3.500M50.500 54.500q4-1.500 6.500 3.500" fill="none" stroke="${luma(bc)>150?bc:line}" stroke-width="1.700" stroke-linecap="round"/>`;
  }
  /* —— 角 —— */
  if(kind==='魔'||(t.marks||[]).some(m=>/角/.test(m))) over+=`<path d="M40 27q-5.500-8-3.500-15.500 5.500 5 8.500 12.500zM60 27q5.500-8 3.500-15.500-5.500 5-8.500 12.500z" fill="#ddd6bc" ${st}/>`;
  /* —— 修为：下缘的菱形小点 —— */
  let pips=''; const n=t.tier||0; for(let i=0;i<n;i++){ const a=(90+(i-(n-1)/2)*13)*Math.PI/180, x=50+42.500*Math.cos(a), y=50+42.500*Math.sin(a); pips+=`<path d="M${x.toFixed(1)} ${(y-3).toFixed(1)}l2.500 3-2.500 3-2.500-3z" fill="#e2b93b" stroke="${LINE}" stroke-width=".7"/>`; }
  const bgk=/乱星海|无边海/.test(t.region)?'乱星海':/大晋/.test(t.region)?'大晋':/草原/.test(t.region)?'草原':'天南';
  const soul=kind==='魂'?`<circle cx="50" cy="48" r="38" fill="#ffffff" opacity=".28"/><path d="M14 78q6-8 3-16M86 76q-6-7-2-15M24 24q5 3 4 9M78 22q-5 4-3 9" fill="none" stroke="#ffffff" stroke-width="1.600" opacity=".6" stroke-linecap="round"/>`:'';
  return `<svg class="av${opt.cls?' '+opt.cls:''}" viewBox="0 0 100 100" style="--h:${t.hue==null?150:t.hue}" ${opt.label?`role="img" aria-label="${esc(opt.label)}"`:'aria-hidden="true"'}><g class="av-deco">${BG[bgk]}</g>${soul}<g opacity="${op}">${back}${body}${face}${front}${over}</g>${pips}</svg>`;
}

/* ================= 徽记图标 ================= */
const I={
sword:'<g transform="rotate(42 24 24)"><path d="M24 2l4 6v22h-8V8z"/><path class="n" d="M24 9v19"/><path class="s" d="M15 30h18v3.500H15z"/><path d="M22 33.500h4V42h-4z"/><circle class="s" cx="24" cy="44" r="2.400"/></g>',
saber:'<g transform="rotate(38 24 24)"><path d="M21 31V9c0-3 2-5 5-7 5 8 5 20 2 29z"/><path class="s" d="M16 31h16v3.400H16z"/><path d="M22 34.400h4V43h-4z"/></g>',
axe:'<path class="n" d="M20 5v39"/><path d="M20 9c12-3 20 4 19 15-6-3-12-3-19 0z"/><path class="s" d="M18 42h4v4h-4z"/>',
spear:'<g transform="rotate(35 24 24)"><path class="n" d="M24 14v32"/><path d="M24 1l5.500 12h-11z"/><path class="s" d="M20 13h8v3h-8z"/></g>',
trident:'<g transform="rotate(35 24 24)"><path class="n" d="M24 17v29M14 4v8q0 5 10 5t10-5V4M24 2v15"/></g>',
hammer:'<g transform="rotate(-35 24 24)"><path d="M11 6h26v13H11z"/><path class="n" d="M17 6v13M31 6v13"/><path d="M22 19h4v26h-4z"/></g>',
needle:'<path class="n" d="M8 40L36 12M15 44l23-23"/><path class="s" d="M36 12l6-6-2 8zM38 21l5-5-1.500 7z"/><circle class="n" cx="10" cy="38" r="2.200"/>',
ring:'<circle cx="24" cy="24" r="16"/><circle class="w" cx="24" cy="24" r="9.500"/><path class="n" d="M12 16q4-6 10-7"/>',
bead:'<circle cx="24" cy="26" r="13"/><path class="n" d="M16 22q2-6 8-7M24 4v4M9 10l3 3M39 10l-3 3M4 26h3M41 26h3"/>',
mirror:'<circle cx="24" cy="19" r="14"/><circle class="w" cx="24" cy="19" r="9"/><path class="n" d="M19 17q2-4 6-4"/><path d="M21.500 33h5v11h-5z"/>',
banner:'<path class="n" d="M11 4v41"/><path d="M11 7h28l-6 9.500 6 9.500H11z"/><path class="n" d="M17 13h10M17 19.500h8"/><circle class="s" cx="11" cy="4" r="2"/>',
bell:'<path d="M10 37c2-4 3-9 3-16 0-8 4-13 11-13s11 5 11 13c0 7 1 12 3 16z"/><path class="n" d="M20 8a4 4 0 0 1 8 0M13 27h22"/><circle class="s" cx="24" cy="41.500" r="2.600"/>',
cauldron:'<path class="n" d="M13 17v-7h5v7M30 17v-7h5v7"/><path d="M8 17h32c0 13-6 20-16 20S8 30 8 17z"/><path class="n" d="M8 22h32M16 34l-4 10M32 34l4 10M24 37v7"/>',
tower:'<path class="n" d="M24 2v6"/><path d="M17 8h14l3 7H14z"/><path d="M15 15h18v7H15z"/><path d="M12 22h24l3 7H9z"/><path d="M12 29h24v8H12z"/><path d="M8 37h32l3 7H5z"/>',
fan:'<path d="M24 42L4 19a28 28 0 0 1 40 0z"/><path class="n" d="M24 42L14 11M24 42V8M24 42l10-31"/><circle class="s" cx="24" cy="42" r="2.400"/>',
umbrella:'<path d="M4 24a20 18 0 0 1 40 0q-5-4-10 0-5-4-10 0-5-4-10 0-5-4-10 0z"/><path class="n" d="M24 6V3M24 24v16q0 4-4 4t-4-4"/>',
shield:'<path d="M24 4l15 6v13c0 10-6 17-15 21C15 40 9 33 9 23V10z"/><path class="n" d="M24 4v40M9 20h30"/><circle class="s" cx="24" cy="20" r="3.400"/>',
robe:'<path d="M17 6l7 5 7-5 13 12-6 7-5-5v24H15V20l-5 5-6-7z"/><path class="n" d="M17 6l9 16M31 6l-7 12M15 33h18"/>',
talisman:'<path d="M14 4h20v40H14z"/><path class="n" d="M19 10h10M24 10v7M19 17h10l-10 8h10l-5 6v6"/><circle class="s" cx="24" cy="40" r="1.600"/>',
scroll:'<path d="M10 11h28v26H10z"/><path class="n" d="M16 18h16M16 24h16M16 30h10"/><path class="s" d="M6 8h5v32H6zM37 8h5v32h-5z"/>',
book:'<path d="M9 8h30v32H9z"/><path class="s" d="M9 8h6v32H9z"/><path class="w" d="M22 13h11v18H22z"/><path class="n" d="M27.500 16.500v11"/>',
seal:'<path d="M17 26V16a7 7 0 0 1 14 0v10z"/><path d="M11 26h26v13H11z"/><path class="s" d="M11 39h26v4H11z"/>',
gourd:'<circle cx="24" cy="31" r="12"/><circle cx="24" cy="14" r="6.500"/><path class="n" d="M24 7.500V3h4M19 20h10M17 27q2-5 6-6"/>',
bottle:'<path d="M19 6h10v7c5 3 8 8 8 15 0 9-5 15-13 15S11 37 11 28c0-7 3-12 8-15z"/><path class="s" d="M18 3h12v4H18z"/><path class="n" d="M16 26q2-6 6-8"/>',
boat:'<path d="M4 29h40l-7 11H11z"/><path class="n" d="M24 5v24M24 11L13 25h11"/><path d="M24 7l14 18H24z"/>',
ruler:'<g transform="rotate(40 24 24)"><path d="M20 2h8v44h-8z"/><path class="n" d="M20 10h4M20 18h4M20 26h4M20 34h4"/></g>',
staff:'<path class="n" d="M24 16v30M17 17q7 5 14 0"/><circle cx="24" cy="10" r="6.500"/>',
rope:'<path class="n" d="M8 32C8 14 40 12 40 27c0 11-23 11-22 1 .6-6 12-6 12 0M8 32q2 8 9 10"/>',
lamp:'<path d="M24 5c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 2-7 7-13z"/><path d="M14 30h20l-4 8H18z"/><path class="n" d="M24 25v5M12 42h24"/><path class="s" d="M20 38h8v4h-8z"/>',
zither:'<path d="M6 30L38 8l5 6-32 23z"/><path class="n" d="M12 31L39 12M15 34l27-19"/>',
puppet:'<circle cx="24" cy="9" r="5.500"/><path d="M18 16h12l2 13H16z"/><path class="n" d="M18 18L9 27M30 18l9 9M20 29l-3 15M28 29l3 15"/><circle class="s" cx="9" cy="27" r="1.800"/><circle class="s" cx="39" cy="27" r="1.800"/><circle class="s" cx="18.500" cy="36" r="1.800"/><circle class="s" cx="29.500" cy="36" r="1.800"/>',
array:'<circle cx="24" cy="24" r="19"/><path class="n" d="M24 5l16.500 28.500h-33zM24 43L7.500 14.500h33z"/><circle class="s" cx="24" cy="24" r="3"/>',
pouch:'<path d="M15 15C7 24 6 43 24 43s17-19 9-28z"/><path class="s" d="M14 12h20v4H14z"/><path class="n" d="M17 12l-3-7M31 12l3-7M24 12V5M19 28h10"/>',
token:'<path d="M16 4h16l5 6v34H11V10z"/><circle class="w" cx="24" cy="12" r="2.600"/><path class="n" d="M18 21h12M18 27h12M18 33h8"/>',
box:'<path d="M7 18h34v24H7z"/><path d="M5 10h38v8H5z"/><path class="s" d="M21 15h6v7h-6z"/>',
sand:'<path d="M4 41q20-34 40 0z"/><path class="s" d="M14 14h2.600v2.600H14zM24 8h2.600v2.600H24zM33 15h2.600v2.600H33zM20 20h2.200v2.200H20zM29 23h2.200v2.200H29z"/>',
wing:'<path d="M6 40C8 22 20 8 42 6c-2 8-6 13-12 16 4 0 7-1 9-2-3 8-9 12-16 14 3 1 5 1 7 0-6 6-14 8-24 6z"/>',
gem:'<path d="M14 8h20l9 11-19 23L5 19z"/><path class="n" d="M5 19h38M14 8l5 11 5 23 5-23 5-11M19 19l5-11 5 11"/>',
crystal:'<path d="M20 4l10 8v24l-10 8-8-8V12z"/><path class="n" d="M20 4v40M12 12l8 6 10-6"/><path d="M33 20l7 5v12l-7 5-5-5V25z"/>',
ingot:'<path d="M13 15h22l9 20H4z"/><path class="n" d="M13 15l4 20M35 15l-4 20M9 35l3 6h24l3-6"/>',
herb:'<path class="n" d="M24 45V18"/><path d="M24 30C12 30 7 22 7 14c9 0 17 5 17 16z"/><path d="M24 22c0-9 6-15 15-16 0 9-5 16-15 16z"/><path class="n" d="M24 30q-7-8-13-12M24 22q5-8 11-12"/>',
flower:'<circle cx="24" cy="12" r="6.500"/><circle cx="12.500" cy="20.500" r="6.500"/><circle cx="35.500" cy="20.500" r="6.500"/><circle cx="17" cy="33.500" r="6.500"/><circle cx="31" cy="33.500" r="6.500"/><circle class="s" cx="24" cy="23" r="4.500"/>',
mushroom:'<path d="M4 24C4 12 13 5 24 5s20 7 20 19z"/><path class="w" d="M19 24h10l2 20H17z"/><path class="n" d="M12 16q3-5 8-6"/>',
root:'<path d="M19 12h10c3 8 2 16-1 22l-4 10-4-10c-3-6-4-14-1-22z"/><path class="n" d="M19 22l-9 7M29 22l9 7M21 33l-6 8M27 33l6 8M24 12V6M24 6l-6-3M24 6l6-3"/>',
fruit:'<circle cx="24" cy="29" r="15"/><path class="n" d="M24 14V7M15 25q2-6 7-7"/><path d="M24 9c5-7 12-6 15-3-4 6-10 7-15 3z"/>',
bamboo:'<path d="M11 4h9v40h-9zM27 4h9v40h-9z"/><path class="n" d="M11 16h9M11 30h9M27 22h9M27 36h9M20 20q5-3 7-9"/>',
tree:'<path d="M24 3l14 17h-8l11 14H7l11-14h-8z"/><path d="M21 34h6v11h-6z"/>',
drop:'<path d="M24 4c8 12 14 19 14 27a14 14 0 0 1-28 0c0-8 6-15 14-27z"/><path class="n" d="M17 30q0 6 6 8"/>',
horn:'<path d="M9 42C9 24 20 10 41 5c-6 10-9 22-10 37z"/><path class="n" d="M13 32l17-3M18 22l14-5M25 14l10-5"/>',
bone:'<g class="s" transform="rotate(-38 24 24)"><circle cx="9" cy="19" r="5"/><circle cx="9" cy="29" r="5"/><circle cx="39" cy="19" r="5"/><circle cx="39" cy="29" r="5"/><path d="M9 20h30v8H9z"/></g>',
scale:'<path d="M24 4l16 9v14c0 9-7 14-16 18C15 41 8 36 8 27V13z"/><path class="n" d="M8 20q8 6 16 0t16 0M10 31q7 6 14 0t14 0"/>',
feather:'<path d="M40 4C22 6 10 18 10 36l-5 8 3 1 5-8c17 0 27-13 27-33z"/><path class="n" d="M13 37L34 12M18 25h9M22 19h9M17 31h7"/>',
flame:'<path d="M24 3c2 9 14 14 14 27a14 14 0 0 1-28 0c0-6 3-10 6-14 1 4 2 6 5 7-2-8 0-14 3-20z"/><path class="w" d="M24 27c4 4 6 7 6 10.500a6 6 0 0 1-12 0c0-3.500 3-6.500 6-10.500z"/>',
bolt:'<path d="M29 2L10 27h11l-4 19 21-27H26z"/>',
eye:'<path d="M3 24q21-22 42 0-21 22-42 0z"/><circle class="w" cx="24" cy="24" r="8"/><circle class="s" cx="24" cy="24" r="3.600"/>',
wind:'<path class="n" d="M4 16h24a6 6 0 1 0-6-6M4 25h34a6 6 0 1 1-6 6M4 34h17a5 5 0 1 1-5 5"/>',
body:'<circle cx="24" cy="8" r="5"/><path d="M12 16h24l-3 13h-5l2 16h-5l-1-12-1 12h-5l2-16h-5z"/><path class="n" d="M5 20q-3 8 2 15M43 20q3 8-2 15"/>',
swords:'<path class="n" d="M8 6l30 32M40 6L10 38M30 40l10-10M18 40L8 30"/><path class="s" d="M34 32l8 8-3 3-8-8zM14 32l-8 8 3 3 8-8z"/>',
spark:'<path d="M24 3c2 12 6 17 19 21-13 4-17 9-19 21-2-12-6-17-19-21 13-4 17-9 19-21z"/><circle class="w" cx="24" cy="24" r="3.500"/>',
snow:'<path class="n" d="M24 3v42M6 13.500l36 21M42 13.500l-36 21M19 7l5 5 5-5M19 41l5-5 5 5M6 21l6-2-1-6M42 27l-6 2 1 6M6 27l6 2-1 6M42 21l-6-2 1-6"/>',
skull:'<path d="M8 22C8 11 15 4 24 4s16 7 16 18c0 6-3 10-6 12v8H14v-8c-3-2-6-6-6-12z"/><circle class="s" cx="17.500" cy="22" r="4"/><circle class="s" cx="30.500" cy="22" r="4"/><path class="n" d="M24 28v4M20 37v5M24 37v5M28 37v5"/>',
pill:'<circle cx="22" cy="24" r="14"/><path class="n" d="M13 19q3-7 10-8M12 29q10 6 20 0"/><circle cx="38" cy="38" r="5.500"/><circle class="s" cx="37" cy="10" r="2"/>',
powder:'<path d="M8 12l16-7 16 7v24l-16 7-16-7z"/><path class="n" d="M8 12l16 8 16-8M24 20v23"/>',
recipe:'<path d="M10 4h20l8 8v32H10z"/><path class="n" d="M30 4v8h8M16 20h16M16 27h16M16 34h9"/>',
serpent:'<path class="k" d="M10 42c22 3 28-8 16-14S16 12 33 10"/><path class="s" d="M31 4l12 5-10 6z"/><path class="n" d="M43 9l4-2M43 9l4 2"/>',
bird:'<path d="M2 18q13-9 22 6 9-15 22-6-9 1-15 11l-7 13-7-13C11 19 2 18 2 18z"/><circle class="s" cx="24" cy="27" r="1.600"/>',
bug:'<ellipse cx="24" cy="28" rx="10" ry="13"/><circle cx="24" cy="11" r="5"/><path class="n" d="M24 16v25M14 22L5 17M14 29H4M15 36l-8 6M34 22l9-5M34 29h10M33 36l8 6M21 7l-4-5M27 7l4-5"/>',
moth:'<path d="M24 14C18 4 6 4 6 14c0 7 6 10 12 10-5 2-9 6-7 12 2 5 10 4 13-6 3 10 11 11 13 6 2-6-2-10-7-12 6 0 12-3 12-10 0-10-12-10-18 0z"/><path class="n" d="M24 12v26M24 12l-4-7M24 12l4-7"/>',
beast:'<path d="M9 5l10 9h10l10-9-2 20c0 10-6 18-13 18S11 35 11 25z"/><path class="s" d="M16 22l6 2-5 3zM32 22l-6 2 5 3zM21 34h6l-3 4z"/>',
turtle:'<path d="M6 31C6 17 14 10 23 10s17 7 17 21z"/><path class="n" d="M14 31l4-10h10l4 10M18 21l-4-6M28 21l4-6M23 10v11M10 31v8M17 31v9M29 31v9M36 31v8"/><circle cx="43" cy="27" r="4"/>',
fish:'<path d="M4 24c8-13 22-13 30-4l10-9v26l-10-9c-8 9-22 9-30-4z"/><circle class="s" cx="13" cy="22" r="2"/><path class="n" d="M21 15q4 9 0 18"/>',
ghost:'<path d="M10 44V22a14 14 0 0 1 28 0v22l-5-5-4.500 5-4.500-5-4.500 5-4.500-5z"/><circle class="s" cx="19" cy="22" r="3"/><circle class="s" cx="29" cy="22" r="3"/><path class="n" d="M20 31q4 3 8 0"/>',
demon:'<path d="M10 4q2 10 8 12h12q6-2 8-12 4 10-1 18c0 12-6 21-13 21S11 34 11 22C6 14 10 4 10 4z"/><path class="s" d="M16 24l7 2-6 3zM32 24l-7 2 6 3z"/><path class="n" d="M19 36q5 3 10 0M21 36v3M27 36v3"/>',
mountain:'<path d="M2 42L17 12l7 12 6-16 16 34z"/><path class="n" d="M17 12l-4 9 4-2 3 4M30 8l-3 9 4-3 4 5"/>',
island:'<path d="M7 32q17-22 34 0z"/><path class="n" d="M2 37q5-4 10 0t10 0 10 0 10 0M6 43q5-4 10 0t10 0 10 0M24 19V8M24 9q-6-4-9 1M24 9q6-4 9 1"/>',
city:'<path d="M5 44V18h5v-5h5v5h6v-5h6v5h6v-5h5v5h5v26z"/><path class="w" d="M19 44V34a5 5 0 0 1 10 0v10z"/><path class="n" d="M5 26h38"/>',
village:'<path d="M4 24L24 6l20 18h-5v19H9V24z"/><path class="w" d="M20 43V31h8v12z"/><path class="n" d="M33 14V7h4v11"/>',
pavilion:'<path d="M2 21q13-2 22-16 9 14 22 16l-5 5H7z"/><path d="M10 26h28v14H10z"/><path class="n" d="M17 26v14M31 26v14"/><path class="s" d="M6 40h36v4H6z"/><path class="w" d="M21 30h6v10h-6z"/>',
sea:'<path class="n" d="M2 14q5.500-6 11 0t11 0 11 0 11 0M2 25q5.500-6 11 0t11 0 11 0 11 0M2 36q5.500-6 11 0t11 0 11 0 11 0"/>',
cave:'<path d="M3 43C3 16 45 16 45 43z"/><path class="s" d="M16 43c0-14 16-14 16 0z"/><path class="n" d="M10 26q3-5 8-7"/>',
portal:'<circle class="n" cx="24" cy="24" r="20" stroke-dasharray="5 4"/><circle cx="24" cy="24" r="13"/><path class="n" d="M24 15a9 9 0 0 1 9 9 6 6 0 0 1-6 6 4 4 0 0 1-4-4"/>',
land:'<path d="M4 12l13-5 14 5 13-5v29l-13 5-14-5-13 5z"/><path class="n" d="M17 7v29M31 12v29"/>',
lantern:'<path class="n" d="M24 2v6M24 36v10M20 44h8"/><path d="M12 12c0-3 5-4 12-4s12 1 12 4v20c0 3-5 4-12 4s-12-1-12-4z"/><path class="n" d="M18 9v26M30 9v26M12 22h24"/>',
yinyang:'<circle class="w" cx="24" cy="24" r="20"/><path class="s" d="M24 4a20 20 0 0 1 0 40 10 10 0 0 1 0-20 10 10 0 0 0 0-20z"/><circle class="s" cx="24" cy="14" r="3"/><circle class="w" cx="24" cy="34" r="3"/><circle class="n" cx="24" cy="24" r="20"/>',
rings:'<circle class="n" cx="24" cy="24" r="20"/><circle class="n" cx="24" cy="24" r="14"/><circle cx="24" cy="24" r="8"/>',
play:'<path d="M5 9h38v26H5z"/><path class="s" d="M20 15l11 7-11 7z"/><path class="n" d="M14 43h20M24 35v8"/>',
map:'<path d="M4 12l13-5 14 5 13-5v29l-13 5-14-5-13 5z"/><path class="n" d="M17 7v29M31 12v29"/><path class="s" d="M24 16a4 4 0 0 1 4 4c0 3-4 7-4 7s-4-4-4-7a4 4 0 0 1 4-4z"/>',
volumes:'<path d="M6 8h9v34H6zM17 8h9v34h-9zM30 10l8-2 6 32-8 2z"/><path class="n" d="M6 15h9M17 15h9M6 35h9M17 35h9"/>',
check:'<path d="M9 4h22l8 8v32H9z"/><path class="n" d="M31 4v8h8M15 27l6 6 12-13"/>',
chat:'<path d="M5 8h38v26H22l-9 9v-9H5z"/><circle class="s" cx="16" cy="21" r="2.200"/><circle class="s" cx="24" cy="21" r="2.200"/><circle class="s" cx="32" cy="21" r="2.200"/>',
};
/* 名字里的字 → 图标。先看结尾的字，再看全名 */
const KEYS=[
 ['剑','sword'],['刀|刃|匕|镰','saber'],['斧|钺','axe'],['叉|戟','trident'],['枪|矛|戈|锥|刺|箭|弓|矢','spear'],['锤|杵|锏|棒|杖$|棍','hammer'],['针|钉|梭|刺','needle'],
 ['环|圈|戒|镯|轮|钹|盘$','ring'],['珠|球|丹珠|卵|蛋','bead'],['镜|鉴','mirror'],['旗|幡|幢|帜','banner'],['钟|铃|铛','bell'],['鼎|炉|釜|钵|盂|碗|杯|盏','cauldron'],['塔|楼$|碑','tower'],
 ['扇','fan'],['伞|盖$','umbrella'],['盾|甲|罩|铠|壁|牌楼','shield'],['衣|袍|衫|披风|斗篷|裙|帕|巾|绫|纱|靴|履','robe'],['符|箓|咒','talisman'],['图|卷|经|诀|录|典|书|谱|篇|法$','scroll'],
 ['印|玺','seal'],['葫芦|酒','gourd'],['瓶|壶|罐|坛|瓮','bottle'],['舟|船|车|舫|辇|梭舟','boat'],['尺|笔|箫|笛|简$|玉简','ruler'],['索|绳|鞭|网|丝|带|链|绦','rope'],['灯|烛','lamp'],['琴|瑟|鼓|锣|筝','zither'],
 ['傀儡|人偶|尸|魔$','puppet'],['阵|禁制|结界','array'],['袋|囊|镯袋','pouch'],['牌|令|简|符牌|帖|札','token'],['盒|匣|箱|函|柜|棺','box'],['砂|沙|粉|尘|灰','sand'],['翅|翼','wing'],['羽|翎','feather'],
];
const KEYS_MAT=[['铁|铜|钢|金$|银$|锡|铅|汞|精金|母$|锭','ingot'],['石|晶|矿|玉|砂|岩|钻|珀|璃|髓石','crystal'],['芝|菇|菌|蕈','mushroom'],['参|根|藤|蔓|薯|姜|术$','root'],['花|莲|兰|菊|梅|蕊|昙','flower'],['果|桃|枣|实$|子$|莲子|核','fruit'],['竹|笋','bamboo'],['木|树|枝|松|柏|檀|桐|柳','tree'],['草|叶|苗|茶|艾|蒿|苔|藻','herb'],['液|水|露|乳|髓|血|泉|浆|涎|泪|汁|油|酒','drop'],['角|牙|爪|骨刺|喙','horn'],['骨','bone'],['鳞|甲|壳|皮|蜕','scale'],['羽|翎|翅','feather'],['丝|筋|须|毛|茧|线','rope'],['丹|核|珠|卵|胆|心|眼|晶核','bead'],['火|焰|炎','flame'],['雷|电','bolt'],['冰|雪|霜|寒','snow'],['砂|沙|粉|土|泥|尘','sand'],['气|风|雾|烟|光|精|元','spark']];
const KEYS_BEAST=[['蛟|龙|蛇|蟒|虬|蚓|蜥|鳄|蝎尾','serpent'],['凤|鸟|鹰|雕|鹏|雀|鸦|鹤|鸾|枭|禽|隼|鸠|鹫|鹃|燕|蝠','bird'],['蛾|蝶|蝉|蜻','moth'],['虫|蚁|蜂|蚕|蛛|蜈|蚣|螂|蝎|蛊|蚊|蝇|蝗|蜥|蚤|蛭|蜗','bug'],['龟|鳖|鼋|蟾|蛙|蛤','turtle'],['鱼|鲤|鲨|鲸|鳗|蟹|虾|蚌|章|鳌|鲛|鳐|水母|乌贼','fish'],['夜叉|魔|罗刹|修罗','demon'],['鬼|魂|尸|魈|煞|阴|幽|骷|僵|怨','ghost'],['狐|狼|虎|狮|豹|猿|猴|熊|牛|马|鹿|犬|猫|鼠|兔|貂|猪|象|犀|麟|兽|羊|獒|貘|猊','beast'],['花|草|藤|树|木|妖植','herb']];
const KEYS_PLACE=[['岛|屿|礁|洲$','island'],['山|峰|岭|崖|岗|岳|脉|丘','mountain'],['城|都$|京|镇|关$|堡|庄|村|寨|集$','city'],['殿|宫|阁|楼|观$|寺|庙|府|院|堂|塔|门$|宗$|派$|坛|台$','pavilion'],['海|洋|湖|河|江|潭|池|渊|泽|湾|溪|泉|瀑','sea'],['洞|窟|穴|室$|密室','cave'],['谷|禁地|秘境|节点|空间|界$|阵|幻境|试炼|裂缝|之地$|地$','portal'],['坊|市$|店|铺|会$|行$','lantern'],['国|州|郡|原|域|漠|林|野|疆|境','land']];
const KEYS_ART=[['火|焰|炎|阳','flame'],['雷|电|霆','bolt'],['冰|寒|雪|霜','snow'],['遁|步|身法|行$|影|风','wind'],['眼|目|瞳|神识|神念|魂|念|识','eye'],['剑','sword'],['刀','saber'],['体|身$|躯|骨|血|拳|掌|指|爪|腿|劲|罡|甲','body'],['针','needle'],['阵','array'],['符|咒|印|箓','talisman'],['丝|线|缚|索','rope'],['毒|蛊','skull'],['水|雨|潮|海','drop'],['木|藤|青|春','herb'],['土|石|山|岩','mountain'],['光|芒|霞|辉|星|月','spark'],['诀|经|功|法|典|录|大法|真经','book']];
function pick(name,keys){ const end=name.slice(-2); for(const [k,ic] of keys){ const r=new RegExp(k); if(r.test(end)) return ic; } for(const [k,ic] of keys){ if(new RegExp(k).test(name)) return ic; } return ''; }
const DEF={items:{法器:'gem',古宝:'gem',法宝:'gem',阵法阵盘:'array',符箓:'talisman',傀儡:'puppet',仿制灵宝:'gem',符宝:'talisman',通天灵宝:'gem',飞行法器:'boat','储物灵兽袋等':'pouch',天然异宝:'gem',其他:'gem'},
  pills:{丹药:'pill',丸散:'powder',毒药:'skull',丹方:'recipe',灵液药液:'bottle',灵酒:'gourd',其他:'pill'},
  materials:{灵草灵药:'herb',矿石金属:'crystal',妖兽材料:'horn',天地灵物:'spark',灵木:'tree',灵果:'fruit',灵液灵水:'drop',其他:'gem'},
  arts:{秘术:'eye',功法:'book',法术:'spark',神通:'bolt',灵火异火:'flame',炼体术:'body',凡俗武功:'swords',遁术:'wind',其他:'scroll'},
  beasts:{妖兽:'beast',鬼物阴兽:'ghost',灵兽:'beast',灵虫:'bug',古兽:'beast',异族:'demon',其他:'beast'},
  places:{岛屿:'island',秘境禁地:'portal',州郡:'land',山脉:'mountain',国家:'land',城池:'city',宗门驻地:'pavilion',海域:'sea',凡俗地点:'village',坊市:'lantern',洞府:'cave',其他:'land'},
  realms:{境界:'rings',体系:'yinyang'}};
function iconOf(e,cat){ const nm=e.name||'';
  if(cat==='items'){ if(e.kind==='符箓'||e.kind==='符宝') return 'talisman'; if(e.kind==='傀儡') return 'puppet'; return pick(nm,KEYS)||DEF.items[e.kind]||'gem'; }
  if(cat==='pills'){ if(e.kind==='毒药') return 'skull'; if(e.kind==='丹方') return 'recipe'; if(/液|露|乳|水|浆|汁/.test(nm)) return 'bottle'; if(/酒/.test(nm)) return 'gourd'; if(/散|粉|膏/.test(nm)) return 'powder'; return DEF.pills[e.kind]||'pill'; }
  if(cat==='materials') return pick(nm,KEYS_MAT)||DEF.materials[e.sub]||'gem';
  if(cat==='arts'){ if(e.kind==='灵火异火') return 'flame'; return pick(nm,KEYS_ART)||DEF.arts[e.kind]||'scroll'; }
  if(cat==='beasts'){ if(/袋|丹$|级别|雷劫/.test(nm)) return /袋/.test(nm)?'pouch':/丹$/.test(nm)?'bead':/雷劫/.test(nm)?'bolt':'rings'; return pick(nm,KEYS_BEAST)||DEF.beasts[e.kind]||'beast'; }
  if(cat==='places'){ const byKind=DEF.places[e.kind]; if(e.kind&&e.kind!=='其他') return byKind; return pick(nm,KEYS_PLACE)||byKind||'land'; }
  if(cat==='realms') return /灵石/.test(nm)?'crystal':/坊市/.test(nm)?'lantern':/妖兽/.test(nm)?'beast':/神识/.test(nm)?'eye':/炼体/.test(nm)?'body':/节点/.test(nm)?'portal':/灵根/.test(nm)?'root':/夺舍/.test(nm)?'ghost':DEF.realms[e.kind]||'rings';
  return 'gem'; }
/* 颜色：先看名字里的五行与颜色字，再按类别 */
const ELEM=[[/火|焰|炎|赤|红|朱|阳|血/,8],[/冰|寒|雪|霜|水|海|蓝|渊/,205],[/雷|电|紫/,268],[/金|黄|铜|土/,42],[/木|竹|青|翠|绿|碧|草|叶/,140],[/鬼|阴|冥|魔|黑|墨|煞|尸|幽|暗/,285],[/银|白|玉|月|云|风/,195]];
const KIND_HUE={通天灵宝:44,仿制灵宝:38,古宝:28,法宝:160,法器:190,符宝:8,符箓:8,阵法阵盘:220,傀儡:30,飞行法器:200,毒药:285,丹方:40,灵火异火:12,神通:268,秘术:285,功法:160,法术:205,炼体术:22,凡俗武功:30,遁术:195,鬼物阴兽:285,灵虫:95,古兽:36,灵兽:160,妖兽:18,异族:300,矿石金属:215,灵草灵药:135,妖兽材料:18,天地灵物:44,灵木:120,灵果:350,灵液灵水:200};
const STANCE_HUE=[[/魔|邪/,300],[/正道/,8],[/道门/,190],[/佛/,42],[/儒/,222],[/妖/,95]];
function hueOf(e,cat){ const nm=e.name||'';
  if(cat==='places') return REGION_HUE[e.region]!=null?REGION_HUE[e.region]:175;
  if(cat==='factions'){ for(const [r,h] of STANCE_HUE) if(r.test(e.stance||'')||(cat==='factions'&&r.test(e.kind||''))) return h; return REGION_HUE[e.region]!=null?REGION_HUE[e.region]:8; }
  if(cat==='realms') return 44;
  for(const [r,h] of ELEM) if(r.test(nm)) return h;
  const k=cat==='materials'?e.sub:e.kind; if(KIND_HUE[k]!=null) return KIND_HUE[k];
  return {items:160,pills:350,materials:135,arts:160,beasts:18}[cat]||160; }
const FRAME={
  items:'<path class="fr" d="M19 3h26l16 16v26L45 61H19L3 45V19z"/>',
  pills:'<circle class="fr" cx="32" cy="32" r="29"/><circle class="fr2" cx="32" cy="32" r="24.500"/>',
  materials:'<path class="fr" d="M32 2l26 15v30L32 62 6 47V17z"/>',
  arts:'<path class="fr" d="M11 7h42v50H11z"/><path class="frk" d="M7 3h50v6H7zM7 55h50v6H7z"/>',
  beasts:'<path class="fr" d="M32 3a15 15 0 0 1 14.500 14.500 15 15 0 0 1 0 29A15 15 0 0 1 32 61a15 15 0 0 1-14.500-14.500 15 15 0 0 1 0-29A15 15 0 0 1 32 3z"/>',
  places:'<path class="fr" d="M6 61V29a26 26 0 0 1 52 0v32z"/>',
  realms:'<circle class="fr" cx="32" cy="32" r="29"/>',
  page:'<path class="fr" d="M5 5h54v54H5z"/>',
};
function emblem(e,cat,opt){ opt=opt||{}; cat=cat||e._cat;
  if(cat==='chars') return '';
  if(cat==='factions') return sealOf(e,opt);
  const hue=hueOf(e,cat), ic=iconOf(e,cat), sc=(cat==='materials'||cat==='beasts'||cat==='places')?.74:(cat==='arts')?.7:.8;
  const off=(64-48*sc)/2, dy=cat==='places'?3:0;
  let extra=''; if(cat==='realms'&&e.kind==='境界'){ const n=tierOf(e.name); for(let i=0;i<n;i++){ const a=(90+(i-(n-1)/2)*16)*Math.PI/180; extra+=`<circle class="pip" cx="${(32+25*Math.cos(a)).toFixed(1)}" cy="${(32+25*Math.sin(a)).toFixed(1)}" r="2.600"/>`; } }
  return `<svg class="em${opt.cls?' '+opt.cls:''}" viewBox="0 0 64 64" style="--h:${hue}" aria-hidden="true">${FRAME[cat]||FRAME.page}<g class="ic" transform="translate(${off} ${off+dy}) scale(${sc})">${I[ic]||I.gem}</g>${extra}</svg>`; }
/* 势力：印章。宗门白文方印，家族朱文方印，联盟圆印，帮派八角，异族菱形 */
function sealOf(e,opt){ opt=opt||{}; const hue=hueOf(e,'factions'); const k=e.kind||''; const nm=(e.name||'').replace(/[（(].*$/,'');
  const chars=[...nm].slice(0,nm.length>=4?4:2); const solid=!/家族|帮派/.test(k);
  const shape=/联盟|商盟/.test(k)?'<circle class="sl" cx="32" cy="32" r="28"/>':/帮派/.test(k)?'<path class="sl" d="M20 4h24l16 16v24L44 60H20L4 44V20z"/>':/异族|妖族/.test(k)?'<path class="sl" d="M32 2l30 30-30 30L2 32z"/>':'<path class="sl" d="M5 5h54v54H5z"/>';
  const small=/异族|妖族/.test(k); let txt='';
  if(chars.length===1) txt=`<text x="32" y="44" font-size="34">${esc(chars[0])}</text>`;
  else if(chars.length===2) txt=`<text x="32" y="${small?30:29}" font-size="${small?17:23}">${esc(chars[0])}</text><text x="32" y="${small?47:53}" font-size="${small?17:23}">${esc(chars[1])}</text>`;
  else { const fs=/联盟|商盟/.test(k)?17:21, a=/联盟|商盟/.test(k)?[41,22]:[44,20]; txt=`<text x="${a[0]}" y="${28}" font-size="${fs}">${esc(chars[0])}</text><text x="${a[0]}" y="${50}" font-size="${fs}">${esc(chars[1])}</text><text x="${a[1]}" y="${28}" font-size="${fs}">${esc(chars[2])}</text><text x="${a[1]}" y="${50}" font-size="${fs}">${esc(chars[3])}</text>`; }
  return `<svg class="em seal${solid?' solid':''}${opt.cls?' '+opt.cls:''}" viewBox="0 0 64 64" style="--h:${hue}" aria-hidden="true">${shape}<g class="st" text-anchor="middle">${txt}</g></svg>`; }
function icon(name,hue,cls){ return `<svg class="em${cls?' '+cls:''}" viewBox="0 0 64 64" style="--h:${hue==null?150:hue}" aria-hidden="true">${FRAME.page}<g class="ic" transform="translate(9.600 9.600) scale(.933)">${I[name]||I.gem}</g></svg>`; }
function glyph(name){ return `<svg class="gl" viewBox="0 0 48 48" aria-hidden="true"><g class="ic">${I[name]||I.gem}</g></svg>`; }

/* ================= 首页山水 ================= */
function ridge(r,w,base,amp,n){ let pts=[[0,base],[w,base+(r()-.5)*amp*.4]];
  for(let it=0;it<n;it++){ const out=[]; for(let i=0;i<pts.length-1;i++){ const a=pts[i],b=pts[i+1]; out.push(a,[(a[0]+b[0])/2,(a[1]+b[1])/2+(r()-.5)*amp/Math.pow(1.7,it)]); } out.push(pts[pts.length-1]); pts=out; }
  return pts; }
function scene(seed,w,h){ w=w||1200; h=h||360; const r=rng(seed||7); let s='';
  s+=`<circle class="sc-sun" cx="${w*.8}" cy="${h*.3}" r="${h*.16}"/>`;
  const birds=[[.62,.2,1],[.66,.26,.7],[.58,.28,.6]]; for(const [x,y,k] of birds) s+=`<path class="sc-bird" d="M${w*x} ${h*y}q${7*k}-${6*k} ${12*k} 0q${5*k}-${6*k} ${12*k} 0"/>`;
  const L=[[.5,.52,.36],[.62,.4,.26],[.74,.3,.18],[.86,.2,.1]];
  L.forEach(([b,a,o],i)=>{ const pts=ridge(r,w,h*b,h*a,6); const d='M0 '+h+'L'+pts.map(p=>p[0].toFixed(1)+' '+Math.min(h,p[1]).toFixed(1)).join('L')+`L${w} ${h}Z`; s+=`<path class="sc-m sc-m${i}" d="${d}"/>`;
    if(i===1){ const p=pts[Math.floor(pts.length*.66)]; s+=`<g class="sc-pg" transform="translate(${p[0].toFixed(1)} ${(p[1]-2).toFixed(1)})"><path d="M-9 0h18l-2-5h-14zM-7-5h14l-2-5H-5zM-5-10h10l-2-5h-6zM0-15v-7"/></g>`; }
    if(i<3) s+=`<path class="sc-mist" d="M0 ${h*(b+.1)}q${w*.25}-${h*.05} ${w*.5} 0t${w*.5} 0v${h*.07}H0z"/>`; });
  s+=`<g class="sc-fly" transform="translate(${w*.57} ${h*.4})"><path d="M-60 16L46 -6" /><circle cx="6" cy="-10" r="3.200"/><path d="M6-7q-7 4-10 12l8-2 5-6z"/><path class="tr" d="M-60 16q-40 10-80 6"/></g>`;
  return `<svg class="scene" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${s}</svg>`; }

window.ART={avatar,traitsOf,emblem,icon,glyph,scene,tierOf,hueOf,iconOf,hash,rng,ICONS:I,REGION_HUE};
})();
