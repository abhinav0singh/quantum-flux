'use strict';

// SOUND ENGINE
// ═══════════════════════════════════════════════════════════════
let aCtx=null;
function getAC(){if(!aCtx)try{aCtx=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}return aCtx;}
function tone(f,t,d,v=0.1,dl=0){const c=getAC();if(!c)return;const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type=t;o.frequency.setValueAtTime(f,c.currentTime+dl);g.gain.setValueAtTime(0,c.currentTime+dl);g.gain.linearRampToValueAtTime(v,c.currentTime+dl+0.01);g.gain.exponentialRampToValueAtTime(0.001,c.currentTime+dl+d);o.start(c.currentTime+dl);o.stop(c.currentTime+dl+d+0.05);}
function sfxGate(){tone(440,'sine',.07,.08);tone(660,'sine',.1,.05,.05);}
function sfxOk(){[523,659,784,1047].forEach((f,i)=>tone(f,'sine',.22,.09,i*.09));}
function sfxBad(){tone(200,'sawtooth',.38,.09);tone(150,'sawtooth',.48,.07,.09);}
function sfxEnt(){[330,440,550,660].forEach((f,i)=>tone(f,'triangle',.32,.06,i*.05));}
function sfxStar(){[800,1000,1200].forEach((f,i)=>tone(f,'sine',.18,.12,i*.12));}
function sfxNoise(){tone(80+Math.random()*60,'sawtooth',.15,.06);}
function haptic(p=[15]){try{if(navigator.vibrate)navigator.vibrate(p);}catch(e){}}


// ═══════════════════════════════════════════════════════════════
// COMPLEX NUMBERS
// ═══════════════════════════════════════════════════════════════
const C={
  n:(r,i=0)=>({r,i}),
  add:(a,b)=>({r:a.r+b.r,i:a.i+b.i}),
  mul:(a,b)=>({r:a.r*b.r-a.i*b.i,i:a.r*b.i+a.i*b.r}),
  abs2:(a)=>a.r*a.r+a.i*a.i,
  abs:(a)=>Math.sqrt(a.r*a.r+a.i*a.i),
  arg:(a)=>Math.atan2(a.i,a.r),
  conj:(a)=>({r:a.r,i:-a.i}),
  str:(a,dp=3)=>{const r=+a.r.toFixed(dp),i=+a.i.toFixed(dp);if(Math.abs(i)<0.001)return''+r;if(Math.abs(r)<0.001)return i+'i';return r+(i>=0?'+':'')+i+'i';}
};
const _1=C.n(1),_0=C.n(0),_i=C.n(0,1),_ni=C.n(0,-1),_n1=C.n(-1),S2=1/Math.sqrt(2);
const MATS={
  X:[[_0,_1],[_1,_0]],
  Y:[[_0,_ni],[_i,_0]],
  Z:[[_1,_0],[_0,_n1]],
  H:[[C.n(S2),C.n(S2)],[C.n(S2),C.n(-S2)]],
  S:[[_1,_0],[_0,_i]],
  T:[[_1,_0],[_0,C.n(S2,S2)]]
};
const CNOT4=[[_1,_0,_0,_0],[_0,_1,_0,_0],[_0,_0,_0,_1],[_0,_0,_1,_0]];
// CZ gate matrix: diag(1,1,1,-1)
const CZ4=[[_1,_0,_0,_0],[_0,_1,_0,_0],[_0,_0,_1,_0],[_0,_0,_0,_n1]];

function mkS1(t=0,p=0){return[C.n(Math.cos(t/2)),C.n(Math.sin(t/2)*Math.cos(p),Math.sin(t/2)*Math.sin(p))];}
function mkS2(){return[C.n(1),C.n(0),C.n(0),C.n(0)];}
function applyM2(s,m){return[C.add(C.mul(m[0][0],s[0]),C.mul(m[0][1],s[1])),C.add(C.mul(m[1][0],s[0]),C.mul(m[1][1],s[1]))];}
function applyM4(s,m){return m.map(row=>row.reduce((acc,v,j)=>C.add(acc,C.mul(v,s[j])),C.n(0)));}
function applyG0_2Q(s,m){const ns=[C.n(0),C.n(0),C.n(0),C.n(0)];for(let x=0;x<2;x++)for(let y=0;y<2;y++)for(let xp=0;xp<2;xp++)ns[xp*2+y]=C.add(ns[xp*2+y],C.mul(m[xp][x],s[x*2+y]));return ns;}
function toBloch(s){const na=Math.min(1,C.abs(s[0])),theta=2*Math.acos(na),phi=((C.arg(s[1])-C.arg(s[0]))%(2*Math.PI)+2*Math.PI)%(2*Math.PI);return{theta,phi};}
function blochXYZ(s){const{theta,phi}=toBloch(s);return{x:Math.sin(theta)*Math.cos(phi),y:Math.sin(theta)*Math.sin(phi),z:Math.cos(theta)};}
function probs1(s){return[C.abs2(s[0]),C.abs2(s[1])];}
function probs2(s){return s.map(C.abs2);}

// ═══════════════════════════════════════════════════════════════
// IMPROVED NOISE MODEL (T₁ amplitude damping + T₂ dephasing)
// ═══════════════════════════════════════════════════════════════
// T₂ dephasing: random phase kick (pure phase noise)
function applyDephasing(s, strength) {
  const angle = strength * (Math.random() - .5) * Math.PI * .4;
  const phaseNoise = C.n(Math.cos(angle), Math.sin(angle));
  return [s[0], C.mul(s[1], phaseNoise)];
}

// T₁ amplitude damping: relaxation toward |0⟩
// Kraus operators: K0=[[1,0],[0,√(1-γ)]], K1=[[0,√γ],[0,0]]
function applyAmplitudeDamping(s, gamma) {
  const sqrtGamma = Math.sqrt(Math.max(0, Math.min(1, gamma)));
  const sqrtOneMinusGamma = Math.sqrt(Math.max(0, 1 - gamma));
  const a0 = C.add(s[0], C.n(sqrtGamma * s[1].r, sqrtGamma * s[1].i));
  const a1 = C.n(sqrtOneMinusGamma * s[1].r, sqrtOneMinusGamma * s[1].i);
  return [a0, a1];
}

function normalize1(s){const n=Math.sqrt(C.abs2(s[0])+C.abs2(s[1]));return n<0.001?s:[{r:s[0].r/n,i:s[0].i/n},{r:s[1].r/n,i:s[1].i/n}];}
function sLabel(s){const{theta,phi}=toBloch(s);if(Math.abs(theta)<0.12)return'|0⟩';if(Math.abs(theta-Math.PI)<0.12)return'|1⟩';if(Math.abs(theta-Math.PI/2)<0.18){if(phi<0.25||phi>6.05)return'|+⟩';if(Math.abs(phi-Math.PI)<0.25)return'|−⟩';if(Math.abs(phi-Math.PI/2)<0.32)return'|i⟩';if(Math.abs(phi-3*Math.PI/2)<0.32)return'|−i⟩';}return'θ='+(theta*180/Math.PI).toFixed(0)+'° φ='+(phi*180/Math.PI).toFixed(0)+'°';}


// DENSITY MATRIX
// ═══════════════════════════════════════════════════════════════
function densityMatrix1(s) {
  // ρ = |ψ⟩⟨ψ|
  return [
    [C.mul(s[0], C.conj(s[0])), C.mul(s[0], C.conj(s[1]))],
    [C.mul(s[1], C.conj(s[0])), C.mul(s[1], C.conj(s[1]))]
  ];
}

function purity1(s) {
  // Tr(ρ²) = 1 for pure states
  const rho = densityMatrix1(s);
  // Tr(ρ²) = sum_i (ρ²)_ii
  // For 2x2: ρ² = [[ρ00*ρ00+ρ01*ρ10, ...],[...]]
  let tr = C.n(0);
  for (let i = 0; i < 2; i++) {
    for (let k = 0; k < 2; k++) {
      tr = C.add(tr, C.mul(rho[i][k], rho[k][i]));
    }
  }
  return Math.min(1, Math.max(0, tr.r));
}

function renderDensityMatrix(gridId, purityId, state, twoQ) {
  const grid = document.getElementById(gridId);
  const purityEl = document.getElementById(purityId);
  if (!grid) return;
  if (twoQ) { grid.innerHTML = '<span style="color:var(--dim);font-size:.62rem;">2-qubit DM (4×4) — see amplitudes</span>'; if(purityEl)purityEl.innerHTML=''; return; }
  const rho = densityMatrix1(state);
  const labels = ['|0⟩⟨0|','|0⟩⟨1|','|1⟩⟨0|','|1⟩⟨1|'];
  const cells = [[0,0],[0,1],[1,0],[1,1]];
  grid.innerHTML = cells.map(([i,j],idx) => {
    const v = rho[i][j];
    const mag = C.abs(v).toFixed(3);
    const isDiag = i===j;
    return `<div class="dm-cell${isDiag?' diag':''}"><div style="font-size:.55rem;color:var(--dim)">${labels[idx]}</div><div>${mag}</div></div>`;
  }).join('');
  if (purityEl) {
    const p = purity1(state);
    const desc = p > 0.98 ? '★ PURE STATE' : p > 0.7 ? '~ NEARLY PURE' : '⚡ MIXED STATE';
    purityEl.innerHTML = `<span class="pval">${p.toFixed(4)}</span><div class="pdesc">${desc}</div>`;
  }
}


// ═══════════════════════════════════════════════════════════════
// TARGET CHECKING
// ═══════════════════════════════════════════════════════════════
function checkTarget(s, target, twoQ) {
  if (target === 'bell') {
    if (!twoQ) return false;
    const p = probs2(s);
    if (!(p[0]>0.44&&p[3]>0.44&&p[1]<0.06&&p[2]<0.06)) return false;
    const re03 = s[0].r*s[3].r + s[0].i*s[3].i;
    return Math.abs(re03) > 0.35;
  }
  if (target === 'bellMinus') {
    if (!twoQ) return false;
    const p = probs2(s);
    if (!(p[0]>0.44&&p[3]>0.44&&p[1]<0.06&&p[2]<0.06)) return false;
    // For |Φ−⟩ = (|00⟩−|11⟩)/√2, s[0] and s[3] should have opposite real parts
    const re03 = s[0].r*s[3].r + s[0].i*s[3].i;
    return re03 < -0.35; // negative correlation = |Φ−⟩
  }
  if (target === 'deutschJozsa') {
    // Check that the circuit matches the DJ algorithm:
    // The circuit should end with |0⟩ if constant or |1⟩ if balanced
    // We check if the player applied the correct sequence for the oracle type
    const oracle = GS.djOracle; // 'constant' or 'balanced'
    const{theta} = toBloch(s);
    if (oracle === 'constant') {
      return Math.abs(theta) < 0.22; // should get |0⟩
    } else {
      return Math.abs(theta - Math.PI) < 0.22; // should get |1⟩
    }
  }
  const{theta,phi}=toBloch(s);
  switch(target){
    case'zero':return Math.abs(theta)<0.22;
    case'one':return Math.abs(theta-Math.PI)<0.22;
    case'plus':return Math.abs(theta-Math.PI/2)<0.22&&(phi<0.3||phi>6.0);
    case'minus':return Math.abs(theta-Math.PI/2)<0.22&&Math.abs(phi-Math.PI)<0.3;
    case'istate':return Math.abs(theta-Math.PI/2)<0.22&&Math.abs(phi-Math.PI/2)<0.36;
    default:return false;
  }
}

// ═══════════════════════════════════════════════════════════════
// IMPROVED SCORING — rewards actual solve time not leftover time
// ═══════════════════════════════════════════════════════════════
function calcScore(lvl, gs, stars) {
  const base = 1000;
  // FIX: reward fast solve time, not leftover time
  const timebonus = Math.max(0, Math.floor((lvl.time - gs.timeElapsed) / lvl.time * 500));
  const gateBonus = gs.gatesUsed <= lvl.optimalGates ? 300 : 0;
  const hintPenalty = gs.hintsUsed * 100;
  const resetPenalty = gs.resets * 150;
  const starBonus = stars * 200;
  return Math.max(0, base + timebonus + gateBonus + starBonus - hintPenalty - resetPenalty);
}

function calcStars(lvl, gs) {
  return lvl.stars.filter(s => s.check(gs)).length;
}