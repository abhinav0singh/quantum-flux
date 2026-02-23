'use strict';


function renderEnergy(){
  const c=document.getElementById('ecells');c.innerHTML='';
  for(let i=0;i<5;i++){const d=document.createElement('div');d.className='ecell'+(i<GS.energy?'':' empty');c.appendChild(d);}
}
function renderStreak(){
  const sb=document.getElementById('streak-badge');
  const sn=document.getElementById('streak-num');
  sb.style.display=GS.streak>0?'flex':'none';
  sn.textContent=GS.streak;
}

function log(msg,cls='',id='play-log'){
  const a=document.getElementById(id);if(!a)return;
  const ts=new Date().toTimeString().slice(0,8);
  const d=document.createElement('div');d.className='le '+cls;
  d.innerHTML='<span class="ts">['+ts+']</span>'+msg;
  a.appendChild(d);a.scrollTop=a.scrollHeight;
}


// ═══════════════════════════════════════════════════════════════
// CAMPAIGN RENDER
// ═══════════════════════════════════════════════════════════════
function renderCampaign(){
  const g=document.getElementById('lvl-grid');g.innerHTML='';
  const totalStars=Object.values(GS.stars).reduce((a,v)=>a+v,0);
  const done=GS.done.length;
  document.getElementById('stat-stars').textContent='★ '+totalStars;
  document.getElementById('stat-done').textContent=done+' / '+LEVELS.length;
  document.getElementById('stat-streak').textContent=GS.bestStreak+' 🔥';
  document.getElementById('stat-score').textContent=GS.totalScore.toLocaleString();

  const dailyDone=isDailyDone();
  document.getElementById('daily-title').textContent=getDailyChallengeTitle();
  const dbtn=document.getElementById('daily-btn');
  if(dailyDone){dbtn.className='btn-daily done-today';dbtn.textContent='✓ COMPLETED';}
  else{dbtn.className='btn-daily';dbtn.textContent='ENGAGE →';}
  updateDailyCountdown();

  LEVELS.forEach((lvl,i)=>{
    const isDone=GS.done.includes(i),locked=i>0&&!GS.done.includes(i-1);
    const myStars=GS.stars[i]||0;
    const card=document.createElement('div');
    card.className='lvl-card fu'+(isDone?' done':'')+(locked?' locked':'');
    card.style.animationDelay=i*0.05+'s';
    const starsHtml=isDone?[0,1,2].map(j=>'<span class="star">'+(j<myStars?'★':'☆')+'</span>').join(''):'';
    card.innerHTML=(isDone?'<div class="stars-display">'+starsHtml+'</div>':'')
      +(lvl.boss?'<div class="boss-banner" style="margin-bottom:8px;font-size:.6rem;padding:6px 10px;">⚔ BOSS LEVEL — DEUTSCH-JOZSA</div>':'')
      +'<div class="lnum">MISSION '+String(i+1).padStart(2,'0')+' — '+lvl.sys.toUpperCase()+'</div>'
      +'<div class="ltitle">'+lvl.title+'</div>'
      +'<div class="ldesc">'+lvl.desc+'</div>'
      +'<div class="ltags">'+lvl.tags.map(([t,c])=>'<span class="tag '+c+'">'+t+'</span>').join('')
      +(lvl.gateLimit?'<span class="tag tZ">⚡'+lvl.gateLimit+' CELLS</span>':'')
      +(lvl.chaos?'<span class="tag tE">CHAOS</span>':'')+(lvl.noise?'<span class="tag tE">T₁T₂ NOISE</span>':'')
      +(lvl.twoQubit?'<span class="tag t2">2-QUBIT</span>':'')+(lvl.boss?'<span class="tag tB">BOSS</span>':'')
      +'</div>'
      +(isDone?'<div class="best-score">Best: ★'+myStars+'/3</div>':'');
    if(!locked)card.onclick=()=>{haptic([10]);startLevel(i);};
    g.appendChild(card);
  });
}

// ═══════════════════════════════════════════════════════════════
// START LEVEL

// START LEVEL
// ═══════════════════════════════════════════════════════════════
function startLevel(id){
  const lvl=LEVELS[id];
  GS.lid=id;GS.twoQ=!!lvl.twoQubit;
  GS.circuit=[];GS.stateHistory=[];GS.gateLimit=lvl.gateLimit||null;GS.isChaos=!!lvl.chaos;GS.isNoise=!!lvl.noise;
  GS.gatesUsed=0;GS.resets=0;GS.hintsUsed=0;GS.finalProb=0;GS.startTime=Date.now();
  GS.noiseLevel=0;GS.showDMPlay=false;
  
  // Deutsch-Jozsa: randomly assign oracle type
  if(lvl.boss && lvl.target==='deutschJozsa') {
    GS.djOracle = Math.random() < 0.5 ? 'constant' : 'balanced';
    log('🎲 Oracle type hidden — apply H → Oracle → H to determine!', 'info');
  }
  
  const it=(GS.isDailyChallenge&&GS.dcOverride)?GS.dcOverride.it:lvl.it;
  const ip=(GS.isDailyChallenge&&GS.dcOverride)?GS.dcOverride.ip:lvl.ip;
  const timeScale=(GS.isDailyChallenge&&GS.dcOverride)?GS.dcOverride.timeMultiplier:1;
  GS.s1=mkS1(it,ip);GS.s2=mkS2();

  // Reset DM toggle
  const dmToggle = document.getElementById('dm-toggle-play');
  if(dmToggle) dmToggle.checked = false;
  document.getElementById('dm-panel-play').classList.remove('show');

  showScreen('play');
  document.getElementById('mis-text').innerHTML='<p>'+lvl.desc+'</p>'
    +(GS.isDailyChallenge?'<p style="margin-top:6px;font-size:.74rem;color:var(--orange)">⚡ DAILY CHALLENGE: randomized start, reduced time, no hints.</p>':'')
    +(lvl.boss&&lvl.target==='deutschJozsa'?'<div class="oracle-viz"><div>Oracle type: <span class="oracle-quantum">???</span> (hidden)</div><div>Classical queries needed: <span class="oracle-classical">2</span></div><div>Quantum queries needed: <span class="oracle-quantum">1</span></div><div style="font-size:.62rem;margin-top:4px;color:var(--dim)">Hint: Z gate = balanced oracle, no gate = constant oracle</div></div>':'');
  if(lvl.boss)document.getElementById('mis-text').insertAdjacentHTML('afterbegin','<div class="boss-banner" style="margin-bottom:8px;">⚔ BOSS BATTLE — DEUTSCH-JOZSA ALGORITHM</div>');
  document.getElementById('tgt-lbl').textContent=lvl.tlbl;
  renderStarChallenges(lvl);
  buildPalette('play-gates',lvl.gates,applyGate,'gate-hint');
  document.getElementById('cells-panel').style.display=lvl.gateLimit?'block':'none';
  updateCellsLeft();
  document.getElementById('chaos-panel').style.display=lvl.chaos?'block':'none';
  document.getElementById('chaos-fill').style.width='0%';
  document.getElementById('chaos-res').textContent='';
  document.getElementById('ent-banner').style.display='none';
  document.getElementById('hint-btn').style.display=(GS.isDailyChallenge&&GS.dcOverride?.noHints)?'none':'flex';
  
  // Noise UI
  const nw=document.getElementById('noise-wrap');
  nw.style.display=GS.isNoise?'block':'none';
  document.getElementById('nc-t1').classList.remove('active');
  document.getElementById('nc-t2').classList.remove('active');
  
  clearInterval(GS.noiseInt);
  if(GS.isNoise){
    GS.noiseInt=setInterval(()=>{
      GS.noiseLevel=Math.min(1,GS.noiseLevel+0.004);
      
      // Mix T₁ and T₂ noise — both increase over time
      const doT2=Math.random()<GS.noiseLevel*0.3;
      const doT1=Math.random()<GS.noiseLevel*0.15; // T₁ less frequent but more impactful
      
      if(doT2){
        GS.s1=normalize1(applyDephasing(GS.s1, GS.noiseLevel));
        document.getElementById('nc-t2').classList.add('active');
        setTimeout(()=>document.getElementById('nc-t2')?.classList.remove('active'),400);
        log('⚡ T₂ dephasing — phase drift!','noise');
      }
      if(doT1){
        GS.s1=normalize1(applyAmplitudeDamping(GS.s1, 0.03));
        document.getElementById('nc-t1').classList.add('active');
        setTimeout(()=>document.getElementById('nc-t1')?.classList.remove('active'),400);
        log('☢ T₁ relaxation — amplitude decay toward |0⟩','noise');
        sfxNoise();haptic([5]);
        document.getElementById('bloch-panel').classList.add('noise-flash');
        setTimeout(()=>document.getElementById('bloch-panel').classList.remove('noise-flash'),350);
      } else if(doT2) {
        sfxNoise();
      }
      
      document.getElementById('noise-bar').style.width=(GS.noiseLevel*100)+'%';
      document.getElementById('noise-pct').textContent=((1-GS.noiseLevel)*100).toFixed(0)+'%';
      updatePlayUI();
    },500);
  }
  clearInterval(GS.timerInt);
  GS.timerSec=Math.floor(lvl.time*timeScale);updateTimer();
  GS.timerInt=setInterval(()=>{GS.timerSec--;updateTimer();if(GS.timerSec<=0){clearInterval(GS.timerInt);clearInterval(GS.noiseInt);haptic([50,30,50]);sfxBad();showResult(false,"TIME'S UP!","The reactor went critical.");}},1000);
  document.getElementById('play-log').innerHTML='';
  log('System ['+lvl.sys+'] offline.'+(GS.isDailyChallenge?' [DAILY CHALLENGE]':'')+(GS.isNoise?' ⚠️ T₁/T₂ NOISE ACTIVE':'')+(lvl.boss?' ⚔ BOSS LEVEL LOADED':''),'info');
  updateScoreDisplay();
  updatePlayUI();
}

function renderStarChallenges(lvl){
  const el=document.getElementById('star-chal');
  el.innerHTML='<div class="sc-title">★ STAR CHALLENGES</div>'
    +lvl.stars.map((s,i)=>'<div class="sc-row"><span class="sc-star locked">☆</span><span class="sc-text" id="sc-'+i+'">'+s.label+'</span></div>').join('');
}

function updateStarChallengesDisplay(lvl,gs_state){
  lvl.stars.forEach((s,i)=>{
    const met=s.check(gs_state);
    const star=document.querySelector('.star-challenges .sc-row:nth-child('+(i+2)+') .sc-star');
    const text=document.getElementById('sc-'+i);
    if(star){star.textContent=met?'★':'☆';star.className='sc-star'+(met?'':' locked');}
    if(text){text.className='sc-text'+(met?' met':'');}
  });
}

function buildPalette(cid,allowed,handler,hid){
  const c=document.getElementById(cid);c.innerHTML='';
  ['X','Y','Z','H','S','T','CNOT','CZ'].forEach(g=>{
    if(!allowed.includes(g))return;
    const info=GATES[g];const btn=document.createElement('button');
    btn.className='gbtn '+info.cls;btn.id='gate-btn-'+g;
    btn.innerHTML=info.label+'<div class="gsub">'+info.sub+'</div>';
    btn.addEventListener('pointerenter',()=>{const h=document.getElementById(hid);if(h)h.textContent=info.desc;});
    btn.addEventListener('click',()=>handler(g));
    c.appendChild(btn);
  });
}

function applyGate(g){
  if(GS.gateLimit&&GS.circuit.length>=GS.gateLimit)return;
  
  // Save state snapshot for undo
  GS.stateHistory.push({
    s1:[{...GS.s1[0]},{...GS.s1[1]}],
    s2:GS.s2.map(c=>({...c})),
    circuit:[...GS.circuit],
    gatesUsed:GS.gatesUsed
  });
  
  if(g==='CNOT'){
    if(!GS.twoQ)return;
    GS.s2=applyM4(GS.s2,CNOT4);GS.circuit.push('CNOT');GS.gatesUsed++;
    const p=probs2(GS.s2);
    document.getElementById('ent-banner').style.display='block';
    log('CNOT → P(|00⟩)='+(p[0]*100).toFixed(0)+'% P(|11⟩)='+(p[3]*100).toFixed(0)+'%','info');
    sfxEnt();haptic([15,10,15]);
  } else if(g==='CZ'){
    if(!GS.twoQ)return;
    GS.s2=applyM4(GS.s2,CZ4);GS.circuit.push('CZ');GS.gatesUsed++;
    const p=probs2(GS.s2);
    document.getElementById('ent-banner').style.display='block';
    log('CZ → phase entanglement, |11⟩ phase flipped. P(|00⟩)='+(p[0]*100).toFixed(0)+'%','info');
    sfxEnt();haptic([10,5,10]);
  } else {
    const m=MATS[g];
    if(GS.twoQ)GS.s2=applyG0_2Q(GS.s2,m);
    GS.s1=applyM2(GS.s1,m);
    GS.circuit.push(g);GS.gatesUsed++;
    log(GATES[g].label+' → '+sLabel(GS.s1));sfxGate();haptic([10]);
  }
  if(GS.gateLimit)updateCellsLeft();
  const lvl=LEVELS[GS.lid];
  const gs_state={gatesUsed:GS.gatesUsed,resets:GS.resets,hintsUsed:GS.hintsUsed,timeElapsed:(Date.now()-GS.startTime)/1000,noiseLevel:GS.noiseLevel,timerSec:GS.timerSec,finalProb:GS.finalProb};
  updateStarChallengesDisplay(lvl,gs_state);
  updateScoreDisplay();
  updatePlayUI();
}

function undoGate(){
  if(GS.stateHistory.length===0){log('Nothing to undo.','info');return;}
  const snap=GS.stateHistory.pop();
  GS.s1=snap.s1;GS.s2=snap.s2;GS.circuit=snap.circuit;GS.gatesUsed=snap.gatesUsed;
  if(GS.circuit.length===0){document.getElementById('ent-banner').style.display='none';}
  if(GS.gateLimit)updateCellsLeft();
  log('↩ Undo — circuit: '+(GS.circuit.join('→')||'empty'),'info');
  updatePlayUI();updateScoreDisplay();
}

function updateCellsLeft(){
  const used=GS.circuit.length,rem=GS.gateLimit?GS.gateLimit-used:'∞';
  document.getElementById('cells-left').textContent=rem;
  document.querySelectorAll('#play-gates .gbtn').forEach(b=>b.classList.toggle('off',!!(GS.gateLimit&&used>=GS.gateLimit)));
}

function toggleDM(ctx) {
  if(ctx==='play'){
    GS.showDMPlay=!GS.showDMPlay;
    document.getElementById('dm-panel-play').classList.toggle('show',GS.showDMPlay);
    if(GS.showDMPlay) renderDensityMatrix('dm-grid-play','purity-play',GS.s1,GS.twoQ);
  }
}

function updateBlochCoords(id, s, twoQ){
  const el=document.getElementById(id);
  if(!el||twoQ) return;
  const{x,y,z}=blochXYZ(s);
  const spans=el.querySelectorAll('span span');
  if(spans.length===3){
    spans[0].textContent=x.toFixed(3);
    spans[1].textContent=y.toFixed(3);
    spans[2].textContent=z.toFixed(3);
  }
}

function updatePlayUI(){
  const s=GS.twoQ?GS.s2:GS.s1;
  drawBloch('bloch-cv',s,GS.twoQ);
  document.getElementById('state-lbl').textContent=GS.twoQ?'2-qubit state':sLabel(GS.s1);
  updateBlochCoords('bloch-coords',GS.s1,GS.twoQ);
  drawCircuit('cir-cv',GS.circuit,GS.twoQ);
  renderSV('play-sv',s,GS.twoQ);
  if(GS.showDMPlay) renderDensityMatrix('dm-grid-play','purity-play',GS.s1,GS.twoQ);
  if(!GS.twoQ){
    const[p0,p1]=probs1(GS.s1);const pb=document.getElementById('prob-big');
    const lvl=LEVELS[GS.lid];
    const targetProb=lvl.target==='one'?p1:p0;
    pb.textContent=(targetProb*100).toFixed(1)+'%';
    pb.style.color=targetProb>0.72?'var(--green)':targetProb<0.28?'var(--red)':'var(--cyan)';
  } else {
    const p=probs2(GS.s2);const pb=document.getElementById('prob-big');
    pb.textContent=((p[0]+p[3])*100).toFixed(1)+'%';
    pb.style.color=(p[0]+p[3])>0.8?'var(--green)':'var(--cyan)';
  }
}

function updateScoreDisplay(){
  const lvl=LEVELS[GS.lid];
  const timeElapsed=(Date.now()-GS.startTime)/1000;
  const gs_state={gatesUsed:GS.gatesUsed,resets:GS.resets,hintsUsed:GS.hintsUsed,timeElapsed,noiseLevel:GS.noiseLevel,timerSec:GS.timerSec,finalProb:GS.finalProb};
  const stars=calcStars(lvl,gs_state);
  const score=calcScore(lvl,gs_state,stars);
  document.getElementById('score-display').innerHTML=
    row('Gates used',GS.gatesUsed+' / optimal '+lvl.optimalGates)
    +row('Solve time',timeElapsed.toFixed(1)+'s','')
    +row('Resets',GS.resets?'-'+(GS.resets*150)+'pts':'✓','')
    +row('Hints',GS.hintsUsed?'-'+(GS.hintsUsed*100)+'pts':'✓','')
    +row('Estimate','∼'+score+'pts','bonus');
}
function row(k,v,cls=''){return'<div class="score-row"><span class="score-key">'+k+'</span><span class="score-val'+(cls?' '+cls:'')+'">' +v+'</span></div>';}

function updateTimer(){
  const s=GS.timerSec,m=Math.floor(s/60),sec=s%60;
  const el=document.getElementById('timer-el');
  el.textContent=m+':'+String(sec).padStart(2,'0');
  el.className='timer '+(s<10?'crit':s<25?'warn':'ok');
}

// ═══════════════════════════════════════════════════════════════
// OBSERVE
// ═══════════════════════════════════════════════════════════════
function runCircuit(){
  const lvl=LEVELS[GS.lid];
  if(GS.circuit.length===0){log('⚠ Apply at least one gate first.');return;}
  const s=GS.twoQ?GS.s2:GS.s1;
  GS.timeElapsed=(Date.now()-GS.startTime)/1000;
  if(!GS.twoQ){const[p0,p1]=probs1(s);GS.finalProb=lvl.target==='one'?p1:p0;}
  else{const p=probs2(s);GS.finalProb=p[0]+p[3];}
  if(GS.isChaos){runChaos(lvl,s);return;}
  const win=checkTarget(s,lvl.target,GS.twoQ);
  clearInterval(GS.timerInt);clearInterval(GS.noiseInt);
  if(win){
    const gs_state={gatesUsed:GS.gatesUsed,resets:GS.resets,hintsUsed:GS.hintsUsed,timeElapsed:GS.timeElapsed,noiseLevel:GS.noiseLevel,timerSec:GS.timerSec,finalProb:GS.finalProb};
    const stars=calcStars(lvl,gs_state);
    const score=calcScore(lvl,gs_state,stars);
    let successMsg='';
    if(lvl.target==='deutschJozsa'){
      const isConst=GS.djOracle==='constant';
      successMsg=`Oracle was: ${GS.djOracle.toUpperCase()}\nYou measured ${isConst?'|0⟩':'|1⟩'} — CORRECT!\nClassical: 2 queries. You: 1 query. Quantum supremacy!`;
    }
    log('✓ System stabilized! Stars: '+stars+'/3 Score: '+score,'ok');
    markDone(stars,score);sfxOk();if(stars>0)sfxStar();haptic([30,20,30,20,50]);spawnConfetti(stars);
    GS.streak++;GS.bestStreak=Math.max(GS.bestStreak,GS.streak);saveG();renderStreak();
    if(GS.isDailyChallenge){markDailyDone();GS.isDailyChallenge=false;}
    const subMsg=successMsg||(lvl.sys+' online.\nCircuit: '+GS.circuit.join(' → '));
    setTimeout(()=>showResult(true,'SYSTEM STABILIZED!',subMsg,stars,score),350);
  } else {
    const cur=GS.twoQ?'2-qubit state':sLabel(GS.s1);
    let failMsg='Current: '+cur+'\nTarget: '+lvl.tlbl;
    if(lvl.target==='deutschJozsa'){
      failMsg=`Oracle was ${GS.djOracle.toUpperCase()}\nExpected: ${GS.djOracle==='constant'?'|0⟩':'|1⟩'}\nGot: ${cur}\n\nApply H → (Z for balanced, nothing for constant) → H`;
    }
    log('✗ Got: '+cur+' | Need: '+lvl.tlbl,'bad');sfxBad();haptic([50,30,50]);
    GS.streak=0;saveG();renderStreak();
    showResult(false,'SYSTEM FAILURE',failMsg+'\n\nThe '+lvl.sys+' remains unstable.',0,0);
  }
}

function runChaos(lvl,s){
  clearInterval(GS.timerInt);
  const prob=probs1(s)[1];
  log('⚡ CHAOS: '+(prob*100).toFixed(1)+'% chance...','info');
  GS.finalProb=prob;
  const fill=document.getElementById('chaos-fill'),res=document.getElementById('chaos-res');
  fill.style.width='0%';res.textContent='Collapsing...';res.style.color='var(--dim)';
  tone(220,'triangle',2.4,0.055);
  let p=0;const iv=setInterval(()=>{
    p+=1.5+Math.random()*3.5;fill.style.width=Math.min(p,100)+'%';
    if(p>=100){
      clearInterval(iv);clearInterval(GS.timerInt);clearInterval(GS.noiseInt);
      const win=Math.random()<prob;
      GS.timeElapsed=(Date.now()-GS.startTime)/1000;
      if(win){
        res.textContent='✓ WAVEFUNCTION → TARGET!';res.style.color='var(--green)';
        const gs_state={gatesUsed:GS.gatesUsed,resets:GS.resets,hintsUsed:GS.hintsUsed,timeElapsed:GS.timeElapsed,noiseLevel:GS.noiseLevel,timerSec:GS.timerSec,finalProb:GS.finalProb};
        const stars=calcStars(lvl,gs_state),score=calcScore(lvl,gs_state,stars);
        log('✓ Quantum collapse succeeded! P='+(prob*100).toFixed(0)+'%','ok');
        markDone(stars,score);sfxOk();haptic([30,20,50]);spawnConfetti(stars);
        GS.streak++;GS.bestStreak=Math.max(GS.bestStreak,GS.streak);saveG();renderStreak();
        setTimeout(()=>showResult(true,'REACTOR STABLE!','Probability: '+(prob*100).toFixed(0)+'%\nGates: '+GS.circuit.join(' → '),stars,score),700);
      } else {
        res.textContent='✗ DECOHERENCE!';res.style.color='var(--red)';
        log('✗ Collapsed to wrong state.','bad');sfxBad();haptic([50,30,50]);
        GS.streak=0;saveG();renderStreak();
        setTimeout(()=>showResult(false,'DECOHERENCE!','Probability was '+(prob*100).toFixed(0)+'%\nHint: Use X gate → P(|1⟩)=100%',0,0),700);
      }
    }
  },27);
}

function clearCircuit(){
  const lvl=LEVELS[GS.lid];
  GS.circuit=[];GS.stateHistory=[];GS.s1=mkS1(lvl.it,lvl.ip);GS.s2=mkS2();GS.twoQ=!!lvl.twoQubit;GS.resets++;
  document.getElementById('ent-banner').style.display='none';
  document.getElementById('chaos-fill').style.width='0%';
  document.getElementById('chaos-res').textContent='';
  if(GS.gateLimit)updateCellsLeft();
  log('Circuit reset. (Resets: '+GS.resets+')','info');
  updateScoreDisplay();updatePlayUI();
}

function showHint(){
  GS.hintsUsed++;
  const lvl=LEVELS[GS.lid];
  const hp=document.getElementById('hint-popup');
  hp.textContent='💡 '+lvl.hint;hp.classList.add('show');
  log('Hint used (-100 pts)','info');updateScoreDisplay();
  setTimeout(()=>hp.classList.remove('show'),5000);
}

function markDone(stars,score){
  if(!GS.done.includes(GS.lid))GS.done.push(GS.lid);
  const prevStars=GS.stars[GS.lid]||0;
  if(stars>prevStars)GS.stars[GS.lid]=stars;
  GS.energy=Math.min(5,GS.energy+1);
  GS.totalScore+=score;
  addToLeaderboard({name:'YOU',score,stars:Object.values(GS.stars).reduce((a,v)=>a+v,0),level:GS.lid+1,date:new Date().toLocaleDateString()});
  saveG();renderEnergy();
}

// ═══════════════════════════════════════════════════════════════


// ═══════════════════════════════════════════════════════════════
// RESULT OVERLAY
// ═══════════════════════════════════════════════════════════════
function showResult(win,title,sub,stars,score){
  document.getElementById('ov-icon').textContent=win?'⚡':'💥';
  document.getElementById('ov-title').textContent=title;
  document.getElementById('ov-title').style.color=win?'var(--green)':'var(--red)';
  document.getElementById('ov-sub').textContent=sub;
  const oss=document.getElementById('ov-stars');
  oss.innerHTML='';
  if(win&&stars>0){
    for(let i=0;i<3;i++){
      const s=document.createElement('span');
      s.textContent=i<stars?'★':'☆';
      s.style.cssText='font-size:2.2rem;color:'+(i<stars?'var(--gold)':'rgba(255,215,0,.2)')+';animation-delay:'+(0.3+i*.15)+'s;filter:'+(i<stars?'drop-shadow(0 0 6px var(--gold))':'none');
      s.className='ov-star';oss.appendChild(s);
    }
  }
  const osb=document.getElementById('ov-score-box');
  if(win&&score>0){
    const lvl=LEVELS[GS.lid];
    const timebonus=Math.max(0,Math.floor((lvl.time-GS.timeElapsed)/lvl.time*500));
    osb.style.display='block';
    osb.innerHTML='<div class="ov-score-title">SCORE BREAKDOWN</div>'
      +'<div class="score-row"><span class="score-key">Base score</span><span class="score-val">1000</span></div>'
      +'<div class="score-row"><span class="score-key">Time bonus (solve speed)</span><span class="score-val bonus">+'+timebonus+'</span></div>'
      +'<div class="score-row"><span class="score-key">Star bonus</span><span class="score-val bonus">+'+(stars*200)+'</span></div>'
      +'<div class="score-row"><span class="score-key">Total</span><span class="score-val" style="font-size:1.1rem;color:var(--gold)">'+score+'</span></div>';
  } else osb.style.display='none';
  document.getElementById('ov-next').style.display=(win&&GS.lid<LEVELS.length-1)?'block':'none';
  document.getElementById('overlay').classList.add('show');
  document.body.style.overflow='hidden';
}
function retryLevel(){document.getElementById('overlay').classList.remove('show');document.body.style.overflow='';GS.isDailyChallenge=false;startLevel(GS.lid);}
function nextLevel(){document.getElementById('overlay').classList.remove('show');document.body.style.overflow='';GS.isDailyChallenge=false;startLevel(GS.lid+1);}

function spawnConfetti(stars){
  const ov=document.getElementById('overlay');
  const cols=['var(--cyan)','var(--green)','var(--gold)','var(--purple)','var(--orange)'];
  const count=stars>2?32:stars>1?20:10;
  for(let i=0;i<count;i++){
    const d=document.createElement('div');d.className='confetti';
    d.style.cssText='left:'+(10+Math.random()*80)+'%;top:'+(30+Math.random()*40)+'%;background:'+cols[i%5]+';animation-delay:'+(Math.random()*0.5)+'s;animation-duration:'+(0.9+Math.random()*.7)+'s;';
    ov.appendChild(d);setTimeout(()=>d.remove(),2200);
  }
}

// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// GLOSSARY
// ═══════════════════════════════════════════════════════════════
function renderGlossary(){
  const c=document.getElementById('glos-content');c.innerHTML='';
  Object.values(GATES).forEach((g,i)=>{
    const card=document.createElement('div');card.className='glos-card fu';card.style.animationDelay=i*0.06+'s';
    card.innerHTML='<div class="gc-name" style="color:'+g.color+'">'+g.label+' — '+g.sub+'</div><div class="gc-mat">'+g.matrix+'</div><div class="gc-desc">'+g.desc+'</div><div class="gc-ana">'+g.analogy+'</div><div class="gc-qk">Qiskit: '+g.qiskit+'</div>';
    c.appendChild(card);
  });
  [
    ['Bloch Sphere','var(--cyan)','|ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)sin(θ/2)|1⟩','Every qubit lives on a sphere. North=|0⟩, South=|1⟩, equator=superposition. Every gate rotates the needle.','🧭 Gates are rotations. Understanding this makes you a quantum programmer.\nCoords shown below the sphere: (x,y,z) = (sinθcosφ, sinθsinφ, cosθ)'],
    ['T₁ / T₂ Noise','var(--orange)','T₁: amplitude damping (relaxation)\nT₂: dephasing (phase randomization)','T₁ (longitudinal): qubit relaxes toward |0⟩ over time. T₂ (transverse): phase coherence decays. Both are simulated in Level 5 using physical Kraus operators.','☢ Level 5 simulates BOTH channels. T₁ pulls the Bloch vector toward the north pole. T₂ rotates it randomly on the equatorial plane.'],
    ['Deutsch-Jozsa','var(--red)','Classical: O(2^n) queries\nQuantum: O(1) query','Given an oracle f:{0,1}→{0,1}, determine if f is constant or balanced. Classically needs 2 queries. One quantum query suffices via: H → U_f → H → measure.','⚡ The Boss Level implements a REAL randomized oracle! The algorithm: |0⟩ → H → (Z if balanced) → H → measure. |0⟩ = constant, |1⟩ = balanced.'],
    ['Density Matrix','var(--purple)','ρ = |ψ⟩⟨ψ|  (pure state)\nTr(ρ) = 1,  Tr(ρ²) = 1','The density matrix ρ describes both pure and mixed states. For a pure state |ψ⟩ = α|0⟩+β|1⟩, the off-diagonal elements ρ₀₁ = α·β* encode quantum coherence.','💎 Purity Tr(ρ²) = 1 for pure states, 0.5 for maximally mixed. Noise reduces purity — watch it drop in Level 5!'],
    ['Bell States & CZ','var(--purple)','|Φ+⟩ = (|00⟩+|11⟩)/√2  via H+CNOT\n|Φ−⟩ = (|00⟩−|11⟩)/√2  via H+CZ','H+CNOT creates |Φ+⟩ (positive correlation). H+CZ creates |Φ−⟩ (negative correlation — the |11⟩ term gets a −1 phase).','💠 CZ gate: controlled phase flip. diag(1,1,1,−1). Level 8 explores phase entanglement via CZ.'],
  ].forEach(([n,col,mat,desc,ana],i)=>{
    const card=document.createElement('div');card.className='glos-card fu';card.style.animationDelay=(Object.keys(GATES).length+i)*0.06+'s';
    card.innerHTML='<div class="gc-name" style="color:'+col+'">'+n+'</div><div class="gc-mat">'+mat+'</div><div class="gc-desc">'+desc+'</div><div class="gc-ana">'+ana+'</div>';
    c.appendChild(card);
  });
}

// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// BLOCH SPHERE RENDERER
// ═══════════════════════════════════════════════════════════════
function drawBloch(id,state,twoQ){
  const cv=document.getElementById(id);if(!cv)return;
  const ctx=cv.getContext('2d'),W=cv.width,H=cv.height,cx=W/2,cy=H/2,R=Math.min(W,H)*0.37;
  ctx.clearRect(0,0,W,H);
  const bg=ctx.createRadialGradient(cx,cy,0,cx,cy,R*1.3);bg.addColorStop(0,'rgba(0,80,200,0.05)');bg.addColorStop(1,'transparent');ctx.fillStyle=bg;ctx.beginPath();ctx.arc(cx,cy,R*1.4,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.strokeStyle='rgba(0,180,255,0.16)';ctx.lineWidth=1.3;ctx.stroke();
  ctx.save();ctx.setLineDash([3,7]);ctx.beginPath();ctx.ellipse(cx,cy,R,R*0.3,0,0,Math.PI*2);ctx.strokeStyle='rgba(0,180,255,0.11)';ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([]);ctx.restore();
  ctx.save();ctx.setLineDash([2,9]);ctx.beginPath();ctx.ellipse(cx,cy,R*0.25,R,0,0,Math.PI*2);ctx.strokeStyle='rgba(0,180,255,0.07)';ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([]);ctx.restore();
  ctx.beginPath();ctx.moveTo(cx,cy-R-3);ctx.lineTo(cx,cy+R+3);ctx.strokeStyle='rgba(0,255,136,0.17)';ctx.lineWidth=1;ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx-R-3,cy);ctx.lineTo(cx+R+3,cy);ctx.strokeStyle='rgba(0,212,255,0.14)';ctx.lineWidth=1;ctx.stroke();
  ctx.font='bold 9px Share Tech Mono';ctx.textAlign='center';
  ctx.fillStyle='rgba(0,255,136,0.62)';ctx.fillText('|0⟩',cx,cy-R-8);
  ctx.fillStyle='rgba(255,34,68,0.62)';ctx.fillText('|1⟩',cx,cy+R+17);
  ctx.fillStyle='rgba(0,212,255,0.42)';ctx.fillText('+X',cx+R+13,cy+4);ctx.textAlign='left';
  if(twoQ){
    const p=probs2(state),bell=p[0]>0.4&&p[3]>0.4&&p[1]<0.07&&p[2]<0.07,rr=R*0.27,t=Date.now()*.003;
    const lx=cx-R*0.5,ly=cy,rx2=cx+R*0.5,ry2=cy;
    if(bell){const grd=ctx.createLinearGradient(lx,ly,rx2,ry2);grd.addColorStop(0,'rgba(155,0,255,0.8)');grd.addColorStop(.5+.2*Math.sin(t),'rgba(0,212,255,0.9)');grd.addColorStop(1,'rgba(155,0,255,0.8)');ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(rx2,ry2);ctx.strokeStyle=grd;ctx.lineWidth=2.5;ctx.stroke();}
    [[lx,ly],[rx2,ry2]].forEach(([xx,yy])=>{ctx.beginPath();ctx.arc(xx,yy,rr,0,Math.PI*2);ctx.strokeStyle=bell?'rgba(155,0,255,0.72)':'rgba(0,212,255,0.38)';ctx.lineWidth=1.4;ctx.stroke();if(bell){const g2=ctx.createRadialGradient(xx,yy,0,xx,yy,rr*.65);g2.addColorStop(0,'rgba(155,0,255,0.42)');g2.addColorStop(1,'transparent');ctx.fillStyle=g2;ctx.beginPath();ctx.arc(xx,yy,rr*.65,0,Math.PI*2);ctx.fill();}});
    ctx.font='9px Share Tech Mono';ctx.textAlign='center';ctx.fillStyle='rgba(0,212,255,0.52)';ctx.fillText('q₀',lx,ly+rr+11);ctx.fillText('q₁',rx2,ry2+rr+11);ctx.textAlign='left';return;
  }
  const{theta,phi}=toBloch(state);
  const x=Math.sin(theta)*Math.cos(phi),y=Math.sin(theta)*Math.sin(phi),z=Math.cos(theta);
  const px=cx+R*(x*0.88+y*0.12),py=cy-R*z;
  const isS=Math.abs(theta-Math.PI/2)<0.32;
  const col=isS?'rgba(155,0,255,0.95)':(z>0.1?'rgba(0,255,136,0.95)':'rgba(255,34,68,0.95)');
  ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(px,py);ctx.strokeStyle=col;ctx.lineWidth=2.4;ctx.stroke();
  const gw=ctx.createRadialGradient(px,py,0,px,py,13);gw.addColorStop(0,col);gw.addColorStop(1,'transparent');ctx.fillStyle=gw;ctx.beginPath();ctx.arc(px,py,13,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(px,py,3.8,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();
  if(isS){const gpx=cx-R*(x*0.88+y*0.12),gpy=cy+R*z;ctx.save();ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(gpx,gpy);ctx.strokeStyle='rgba(155,0,255,0.18)';ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);ctx.restore();ctx.beginPath();ctx.arc(gpx,gpy,3,0,Math.PI*2);ctx.fillStyle='rgba(155,0,255,0.26)';ctx.fill();}
  ctx.beginPath();ctx.arc(cx,cy,2.3,0,Math.PI*2);ctx.fillStyle='rgba(0,180,255,0.38)';ctx.fill();
  // T₁/T₂ noise shimmer visualization
  if(GS.isNoise&&GS.noiseLevel>0.1){
    const shimmer=GS.noiseLevel*14;
    ctx.beginPath();ctx.arc(px,py,shimmer,0,Math.PI*2);ctx.strokeStyle='rgba(255,119,0,'+(GS.noiseLevel*0.4)+')';ctx.lineWidth=1;ctx.stroke();
    // T₁ shows downward drift arrow hint at low purity
    if(GS.noiseLevel>0.4){
      ctx.save();ctx.globalAlpha=GS.noiseLevel*0.4;ctx.strokeStyle='rgba(255,119,0,0.8)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(cx,py+5);ctx.lineTo(cx,cy-R*0.5);ctx.stroke();ctx.restore();
    }
  }
}

// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// CIRCUIT RENDERER — with CZ support
// ═══════════════════════════════════════════════════════════════
const cw={};
function drawCircuit(id,circuit,twoQ){
  const cv=document.getElementById(id);if(!cv)return;
  const pw=cv.parentElement.clientWidth;if(cw[id]!==pw){cv.width=pw;cw[id]=pw;}
  const ctx=cv.getContext('2d'),W=cv.width,H=cv.height;ctx.clearRect(0,0,W,H);
  const y1=H*(twoQ?0.36:0.5),y2=H*0.72,sx=40,gW=36,gSp=46;
  function wire(y){ctx.beginPath();ctx.moveTo(5,y);ctx.lineTo(W-5,y);ctx.strokeStyle='rgba(0,212,255,0.27)';ctx.lineWidth=1.6;ctx.stroke();}
  wire(y1);if(twoQ)wire(y2);
  ctx.fillStyle='rgba(0,212,255,0.58)';ctx.font='11px Share Tech Mono';
  ctx.fillText(twoQ?'q₀':'|ψ⟩',2,y1+4);if(twoQ)ctx.fillText('q₁',2,y2+4);
  circuit.forEach((g,i)=>{
    const info=GATES[g];if(!info)return;const gx=sx+i*gSp;
    if(g==='CNOT'&&twoQ){
      ctx.beginPath();ctx.arc(gx+gW/2,y1,5.5,0,Math.PI*2);ctx.fillStyle=info.color;ctx.fill();
      ctx.beginPath();ctx.moveTo(gx+gW/2,y1);ctx.lineTo(gx+gW/2,y2);ctx.strokeStyle=info.color;ctx.lineWidth=1.7;ctx.stroke();
      ctx.beginPath();ctx.arc(gx+gW/2,y2,8.5,0,Math.PI*2);ctx.strokeStyle=info.color;ctx.lineWidth=1.6;ctx.stroke();
      ctx.beginPath();ctx.moveTo(gx+gW/2-8.5,y2);ctx.lineTo(gx+gW/2+8.5,y2);ctx.moveTo(gx+gW/2,y2-8.5);ctx.lineTo(gx+gW/2,y2+8.5);ctx.strokeStyle=info.color;ctx.lineWidth=1.3;ctx.stroke();return;
    }
    if(g==='CZ'&&twoQ){
      // CZ: dot on both qubits
      ctx.beginPath();ctx.arc(gx+gW/2,y1,5.5,0,Math.PI*2);ctx.fillStyle=info.color;ctx.fill();
      ctx.beginPath();ctx.moveTo(gx+gW/2,y1);ctx.lineTo(gx+gW/2,y2);ctx.strokeStyle=info.color;ctx.lineWidth=1.7;ctx.stroke();
      ctx.beginPath();ctx.arc(gx+gW/2,y2,5.5,0,Math.PI*2);ctx.fillStyle=info.color;ctx.fill();return;
    }
    ctx.shadowColor=info.color;ctx.shadowBlur=7;ctx.fillStyle='rgba(2,10,34,0.96)';ctx.fillRect(gx,y1-gW/2,gW,gW);ctx.strokeStyle=info.color;ctx.lineWidth=1.2;ctx.strokeRect(gx,y1-gW/2,gW,gW);ctx.shadowBlur=0;
    ctx.fillStyle=info.color;ctx.font='bold 11px Orbitron';ctx.textAlign='center';ctx.fillText(g==='CNOT'?'CX':g,gx+gW/2,y1+4);ctx.textAlign='left';
  });
  if(circuit.length>0){const mx=sx+circuit.length*gSp+7;if(mx+18<W){ctx.beginPath();ctx.arc(mx+10,y1,11,0,Math.PI*2);ctx.fillStyle='rgba(0,255,136,0.07)';ctx.fill();ctx.strokeStyle='rgba(0,255,136,0.4)';ctx.lineWidth=1.1;ctx.stroke();ctx.fillStyle='rgba(0,255,136,0.78)';ctx.font='9px Share Tech Mono';ctx.textAlign='center';ctx.fillText('M',mx+10,y1+3);ctx.textAlign='left';}}
}


// ═══════════════════════════════════════════════════════════════
// STATE VECTOR
// ═══════════════════════════════════════════════════════════════
function renderSV(id,state,twoQ){
  const el=document.getElementById(id);if(!el)return;
  if(!twoQ){const[p0,p1]=probs1(state);el.innerHTML=svr('|0⟩',p0,'var(--green)')+svr('|1⟩',p1,'var(--red)');}
  else{const p=probs2(state),l=['|00⟩','|01⟩','|10⟩','|11⟩'],cols=['var(--green)','var(--cyan)','var(--orange)','var(--purple)'];el.innerHTML=l.map((lb,i)=>svr(lb,p[i],cols[i])).join('');}
}
function svr(lb,prob,col){return'<div class="sv-row"><div class="sv-lbl">'+lb+'</div><div class="sv-track"><div class="sv-fill" style="width:'+(prob*100)+'%;background:'+col+';"></div></div><div class="sv-pct" style="color:'+col+'">'+(prob*100).toFixed(1)+'%</div></div>';}


// ═══════════════════════════════════════════════════════════════
// SCREEN MANAGEMENT
// ═══════════════════════════════════════════════════════════════
function showScreen(name){
  if(name!=='play'){GS.isDailyChallenge=false;GS.dcOverride=null;}
  clearInterval(GS.timerInt);clearInterval(GS.noiseInt);
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.ntab').forEach(t=>t.classList.remove('active'));
  document.getElementById('sc-'+name)?.classList.add('active');
  document.querySelector('.ntab[data-screen="'+name+'"]')?.classList.add('active');
  if(name==='campaign')renderCampaign();
  if(name==='sandbox')initSandbox();
  if(name==='glossary')renderGlossary();
  if(name==='leaderboard')renderLeaderboard();
  if(name==='play')setTimeout(()=>{drawCircuit('cir-cv',GS.circuit,GS.twoQ);updatePlayUI();},60);
}

// ═══════════════════════════════════════════════════════════════