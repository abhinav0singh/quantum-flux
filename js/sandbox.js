'use strict';


// ═══════════════════════════════════════════════════════════════
// SANDBOX — with undo, step controls, density matrix, global phase
// ═══════════════════════════════════════════════════════════════
function initSandbox(){
  GS.sbs1=mkS1();GS.sbs2=mkS2();GS.sbTwoQ=false;GS.sbCircuit=[];GS.sbHistory=[];
  buildPalette('sb-gates',['X','Y','Z','H','S','T','CNOT','CZ'],sbApplyGate,'sb-gate-hint');sbUI();
}

function sbApplyGate(g){
  sfxGate();haptic([8]);
  // Save snapshot for undo
  GS.sbHistory.push({
    s1:[{...GS.sbs1[0]},{...GS.sbs1[1]}],
    s2:GS.sbs2.map(c=>({...c})),
    twoQ:GS.sbTwoQ,
    circuit:[...GS.sbCircuit]
  });
  if(g==='CNOT'){
    if(!GS.sbTwoQ){GS.sbs2=[C.n(GS.sbs1[0].r,GS.sbs1[0].i),C.n(0),C.n(GS.sbs1[1].r,GS.sbs1[1].i),C.n(0)];GS.sbTwoQ=true;}
    GS.sbs2=applyM4(GS.sbs2,CNOT4);GS.sbCircuit.push('CNOT');
    const p=probs2(GS.sbs2),bell=p[0]>0.44&&p[3]>0.44&&p[1]<0.06&&p[2]<0.06;
    document.getElementById('sb-ent-banner').style.display=bell?'block':'none';
    if(bell){sfxEnt();haptic([20,10,20]);}
    document.getElementById('sb-explain').innerHTML='<strong style="color:var(--orange)">CNOT</strong><br>'+GATES.CNOT.desc+'<br><br><em style="color:var(--gold)">'+GATES.CNOT.analogy+'</em>'+(bell?'<br><br><strong style="color:var(--purple)">🔔 Bell State |Φ+⟩ confirmed!</strong>':'');
  } else if(g==='CZ'){
    if(!GS.sbTwoQ){GS.sbs2=[C.n(GS.sbs1[0].r,GS.sbs1[0].i),C.n(0),C.n(GS.sbs1[1].r,GS.sbs1[1].i),C.n(0)];GS.sbTwoQ=true;}
    GS.sbs2=applyM4(GS.sbs2,CZ4);GS.sbCircuit.push('CZ');
    const p=probs2(GS.sbs2),bellMinus=p[0]>0.4&&p[3]>0.4&&p[1]<0.07&&p[2]<0.07&&(GS.sbs2[0].r*GS.sbs2[3].r+GS.sbs2[0].i*GS.sbs2[3].i)<-0.3;
    document.getElementById('sb-ent-banner').style.display=(p[0]>0.3&&p[3]>0.3)?'block':'none';
    if(bellMinus){sfxEnt();haptic([20,10,20]);}
    document.getElementById('sb-explain').innerHTML='<strong style="color:#44ddff">CZ</strong><br>'+GATES.CZ.desc+'<br><br><em style="color:var(--gold)">'+GATES.CZ.analogy+'</em>'+(bellMinus?'<br><br><strong style="color:#44ddff">💠 Phase Bell State |Φ−⟩ created via H+CZ!</strong>':'');
  } else {
    const m=MATS[g];GS.sbs1=applyM2(GS.sbs1,m);
    if(GS.sbTwoQ)GS.sbs2=applyG0_2Q(GS.sbs2,m);
    GS.sbCircuit.push(g);
    const info=GATES[g];
    document.getElementById('sb-explain').innerHTML='<strong style="color:'+info.color+'">'+info.label+'</strong><br>'+info.desc+'<br><br><em style="color:var(--gold)">'+info.analogy+'</em>';
    document.getElementById('sb-ent-banner').style.display='none';
  }
  sbUI();
}

function sbUndo(){
  if(GS.sbHistory.length===0) return;
  const snap=GS.sbHistory.pop();
  GS.sbs1=snap.s1;GS.sbs2=snap.s2;GS.sbTwoQ=snap.twoQ;GS.sbCircuit=snap.circuit;
  if(GS.sbCircuit.length===0) document.getElementById('sb-ent-banner').style.display='none';
  sbUI();
}

function sbUI(){
  const tq=GS.sbTwoQ,s=tq?GS.sbs2:GS.sbs1;
  drawBloch('sb-bloch-cv',s,tq);
  document.getElementById('sb-state-lbl').textContent=tq?'2-qubit state':sLabel(GS.sbs1);
  updateBlochCoords('sb-bloch-coords',GS.sbs1,tq);
  drawCircuit('sb-cir-cv',GS.sbCircuit,tq);renderSV('sb-sv',s,tq);
  const at=document.getElementById('sb-amps');
  if(tq){
    const lbls=['|00⟩','|01⟩','|10⟩','|11⟩'];
    at.innerHTML=GS.sbs2.map((a,i)=>lbls[i]+': '+C.str(a,3)+' ('+(C.abs2(a)*100).toFixed(1)+'%)').join('\n');
  } else {
    at.innerHTML='|0⟩: '+C.str(GS.sbs1[0],3)+' ('+(C.abs2(GS.sbs1[0])*100).toFixed(1)+'%)\n|1⟩: '+C.str(GS.sbs1[1],3)+' ('+(C.abs2(GS.sbs1[1])*100).toFixed(1)+'%)';
  }
  // Circuit history label
  document.getElementById('sb-history').textContent='Circuit: '+(GS.sbCircuit.join(' → ')||'—');
  // Density matrix in sandbox (always visible)
  renderDensityMatrix('dm-grid-sb','purity-sb',GS.sbs1,tq);
  // Global phase indicator
  const gpEl=document.getElementById('sb-global-phase');
  if(gpEl && !tq){
    const gp=(C.arg(GS.sbs1[0])*180/Math.PI).toFixed(1);
    gpEl.textContent='Global phase: '+gp+'° (arg of α)';
  }
  const nq=GS.sbTwoQ?2:1;
  let code='from qiskit import QuantumCircuit\nfrom qiskit_aer import AerSimulator\n\nqc = QuantumCircuit('+nq+', '+nq+')\n';
  GS.sbCircuit.forEach(g=>{
    if(g==='CNOT') code+='qc.cx(0, 1)\n';
    else if(g==='CZ') code+='qc.cz(0, 1)\n';
    else code+=GATES[g].qiskit+'\n';
  });
  code+='qc.measure_all()\nsim = AerSimulator()\ncounts = sim.run(qc, shots=1024).result().get_counts()\nprint(counts)';
  document.getElementById('qk-out').textContent=code;
}
function sbRun(){sfxGate();sbUI();}
function sbClear(){
  GS.sbs1=mkS1();GS.sbs2=mkS2();GS.sbTwoQ=false;GS.sbCircuit=[];GS.sbHistory=[];
  document.getElementById('sb-ent-banner').style.display='none';
  document.getElementById('sb-explain').textContent='Apply a gate to see its full explanation.';
  sbUI();
}

// ═══════════════════════════════════════════════════════════════