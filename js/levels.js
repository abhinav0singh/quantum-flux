'use strict';

// ═══════════════════════════════════════════════════════════════
// GATE METADATA — including new CZ gate
// ═══════════════════════════════════════════════════════════════
const GATES={
  X:{label:'X',sub:'NOT',cls:'gX',color:'var(--red)',desc:'Flips |0⟩↔|1⟩. Bloch: 180° rotation around X-axis.',analogy:'🔴 The quantum light switch.',matrix:'[ 0  1 ]\n[ 1  0 ]',qiskit:'qc.x(0)'},
  Y:{label:'Y',sub:'iNOT',cls:'gY',color:'var(--green)',desc:'Bit-flip + phase-flip. Bloch: 180° around Y-axis.',analogy:'🟢 Flips AND twists through an invisible dimension.',matrix:'[ 0 -i ]\n[ i  0 ]',qiskit:'qc.y(0)'},
  Z:{label:'Z',sub:'Phase',cls:'gZ',color:'var(--cyan)',desc:'Phase-flip: |0⟩ unchanged, |1⟩ gets −1 phase. Bloch: 180° around Z-axis.',analogy:'🔵 A phase mirror — same position, reversed wave.',matrix:'[ 1  0 ]\n[ 0 -1 ]',qiskit:'qc.z(0)'},
  H:{label:'H',sub:'Split',cls:'gH',color:'var(--purple)',desc:'Creates superposition! |0⟩→(|0⟩+|1⟩)/√2. The most important quantum gate.',analogy:'👻 A ghost needle — the qubit exists in two states at once.',matrix:'[ 1  1 ] × 1/√2\n[ 1 -1 ]',qiskit:'qc.h(0)'},
  S:{label:'S',sub:'√Z',cls:'gS',color:'var(--gold)',desc:'90° phase rotation around Z-axis. S = √Z.',analogy:'⚡ A quarter-turn of the quantum phase dial.',matrix:'[ 1  0 ]\n[ 0  i ]',qiskit:'qc.s(0)'},
  T:{label:'T',sub:'⁴√Z',cls:'gT',color:'#ff88aa',desc:'45° phase rotation. Essential for universal quantum computation.',analogy:'💎 An eighth-turn of phase precision.',matrix:'[ 1       0      ]\n[ 0  e^(iπ/4) ]',qiskit:'qc.t(0)'},
  CNOT:{label:'CX',sub:'Entangle',cls:'gCNOT',color:'var(--orange)',desc:'Two-qubit controlled-NOT. Flips target qubit if control is |1⟩. Creates quantum entanglement.',analogy:'⚡ Quantum telepathy — two particles share one fate.',matrix:'(4×4)\n|10⟩→|11⟩, |11⟩→|10⟩',qiskit:'qc.cx(0, 1)'},
  CZ:{label:'CZ',sub:'Ctrl-Z',cls:'gCZ',color:'#44ddff',desc:'Controlled-Z: applies Z to target only when control is |1⟩. diag(1,1,1,-1). Creates phase entanglement.',analogy:'💠 Phase entanglement — flips the sign of |11⟩ only.',matrix:'diag(1, 1, 1, -1)\n|11⟩ → −|11⟩',qiskit:'qc.cz(0, 1)'}
};


// ═══════════════════════════════════════════════════════════════
// LEVELS — 9 missions including real Deutsch-Jozsa boss
// ═══════════════════════════════════════════════════════════════
const LEVELS=[
  {id:0,title:'Lights Out',sys:'Life Support',
   desc:'Emergency lights stuck RED (<span class="cur">|1⟩</span>). Flip to GREEN (<span class="tgt">|0⟩</span>).',
   tags:[['X-GATE','tX']],it:Math.PI,ip:0,target:'zero',tlbl:'|0⟩',
   gates:['X'],time:90,hint:'X gate = quantum NOT. Flips |1⟩ to |0⟩ exactly.',
   stars:[
     {label:'Solve the puzzle','check':(gs)=>true},
     {label:'Use only 1 gate','check':(gs)=>gs.gatesUsed<=1},
     {label:'Solve in under 15 seconds','check':(gs)=>gs.timeElapsed<15}
   ],optimalGates:1},
  {id:1,title:'Hyperspace Jump',sys:'Propulsion Core',
   desc:'Engine needs <span class="tgt">SUPERPOSITION</span> to jump FTL. From <span class="cur">|0⟩</span>, create <span class="tgt">|+⟩</span>.',
   tags:[['H-GATE','tH']],it:0,ip:0,target:'plus',tlbl:'|+⟩',
   gates:['H'],time:90,hint:'Hadamard creates superposition — the ghost needle!',
   stars:[
     {label:'Solve the puzzle','check':(gs)=>true},
     {label:'Use only 1 gate','check':(gs)=>gs.gatesUsed<=1},
     {label:'First try (no reset)','check':(gs)=>gs.resets===0}
   ],optimalGates:1},
  {id:2,title:'Phase Realignment',sys:'Navigation Array',
   desc:'Nav stuck in phase-flipped state <span class="cur">|−⟩</span>. Restore <span class="tgt">|+⟩</span>.',
   tags:[['H','tH'],['Z','tZ']],it:Math.PI/2,ip:Math.PI,target:'plus',tlbl:'|+⟩',
   gates:['H','Z','X'],time:120,hint:'H converts between Z-basis and X-basis. Z flips phase.',
   stars:[
     {label:'Solve the puzzle','check':(gs)=>true},
     {label:'Use 2 gates or fewer','check':(gs)=>gs.gatesUsed<=2},
     {label:'No hints used','check':(gs)=>gs.hintsUsed===0}
   ],optimalGates:2},
  {id:3,title:'Reactor Gamble',sys:'Fusion Reactor',
   desc:'Reactor needs <span class="tgt">|1⟩</span>. Only 3 energy cells. Quantum chaos active — outcome probabilistic!',
   tags:[['H','tH'],['X','tX'],['CHAOS','tE'],['3 CELLS','tZ']],
   it:0,ip:0,target:'one',tlbl:'|1⟩',
   gates:['H','X','Y','Z'],time:150,gateLimit:3,chaos:true,
   hint:'X gate gives P(|1⟩)=100%. Maximize your odds.',
   stars:[
     {label:'Solve the puzzle','check':(gs)=>true},
     {label:'Win with 100% probability','check':(gs)=>gs.finalProb>=0.995},
     {label:'Win using only 1 gate','check':(gs)=>gs.gatesUsed<=1&&gs.finalProb>=0.995}
   ],optimalGates:1},
  {id:4,title:'Decoherence Storm',sys:'Shielding Array',
   desc:'⚠️ T₁/T₂ noise active — amplitude damping AND dephasing! Reach <span class="tgt">|+⟩</span> before the state decays.',
   tags:[['H','tH'],['T₁','tE'],['T₂','tE']],
   it:0,ip:0,target:'plus',tlbl:'|+⟩',
   gates:['H','Z','X','S'],time:120,noise:true,
   hint:'Work fast — T₁ relaxation pulls toward |0⟩, T₂ dephases. Apply H immediately.',
   stars:[
     {label:'Solve despite noise','check':(gs)=>true},
     {label:'Solve in under 8 seconds','check':(gs)=>gs.timeElapsed<8},
     {label:'Coherence above 70% at solve','check':(gs)=>gs.noiseLevel<0.3}
   ],optimalGates:1},
  {id:5,title:'The Bell Entangler',sys:'Quantum Comms',
   desc:'Comms needs a <span class="tgt">Bell State</span> — true 2-qubit entanglement. Create <span class="tgt">|Φ+⟩=(|00⟩+|11⟩)/√2</span>.',
   tags:[['H','tH'],['CNOT','tC'],['2-QUBIT','t2']],
   it:0,ip:0,target:'bell',tlbl:'|Φ+⟩',
   gates:['H','X','CNOT'],time:180,twoQubit:true,
   hint:'Apply H to qubit 0, then CNOT. Classic Bell state recipe!',
   stars:[
     {label:'Solve the puzzle','check':(gs)=>true},
     {label:'Use exactly 2 gates','check':(gs)=>gs.gatesUsed===2},
     {label:'First try, no hints','check':(gs)=>gs.resets===0&&gs.hintsUsed===0}
   ],optimalGates:2},
  {id:6,title:'Y-Axis Paradox',sys:'Temporal Core',
   desc:'Stabilizer needs Y-eigenstate <span class="tgt">|i⟩=(|0⟩+i|1⟩)/√2</span>. Navigate from <span class="cur">|0⟩</span>.',
   tags:[['H','tH'],['S','tS']],it:0,ip:0,target:'istate',tlbl:'|i⟩',
   gates:['H','S','X','Z','Y','T'],time:180,
   hint:'H then S: Hadamard creates |+⟩, S rotates phase 90° to create |i⟩.',
   stars:[
     {label:'Solve the puzzle','check':(gs)=>true},
     {label:'Use 2 gates or fewer','check':(gs)=>gs.gatesUsed<=2},
     {label:'Solve in under 20 seconds','check':(gs)=>gs.timeElapsed<20}
   ],optimalGates:2},
  {id:7,title:'Phase Entanglement',sys:'Sensor Array',
   desc:'Create phase-entangled Bell state using CZ gate. Apply H to q₀, then <span class="tgt">CZ</span> to create <span class="tgt">|Φ−⟩</span>.',
   tags:[['H','tH'],['CZ','tZ'],['2-QUBIT','t2']],
   it:0,ip:0,target:'bellMinus',tlbl:'|Φ−⟩',
   gates:['H','X','CZ','CNOT'],time:200,twoQubit:true,
   hint:'H on q0 creates superposition. CZ makes the |11⟩ component negative — that is |Φ−⟩=(|00⟩−|11⟩)/√2.',
   stars:[
     {label:'Solve the puzzle','check':(gs)=>true},
     {label:'Use exactly 2 gates','check':(gs)=>gs.gatesUsed===2},
     {label:'No hints used','check':(gs)=>gs.hintsUsed===0}
   ],optimalGates:2},
  {id:8,title:'BOSS: Deutsch-Jozsa',sys:'Classical A.I. Core',
   desc:'⚠️ A classical oracle needs <span class="tgt">2 queries</span>. You need <span class="tgt">1</span>. The oracle is randomly constant or balanced. Apply H, query the oracle (Z for balanced / I for constant), then H. Measure to distinguish!',
   tags:[['BOSS','tE'],['ALL GATES','tB'],['DJ ALGO','tS']],
   it:0,ip:0,target:'deutschJozsa',tlbl:'|0⟩ = constant, |1⟩ = balanced',
   gates:['H','X','Y','Z','S','T','CNOT'],time:300,boss:true,
   hint:'The Deutsch-Jozsa: H → Oracle → H. If output is |0⟩, oracle is CONSTANT. If |1⟩, it is BALANCED. Classical needs 2 queries. You need 1!',
   stars:[
     {label:'Correctly identify the oracle','check':(gs)=>true},
     {label:'Use exactly 3 gates (H·U_f·H)','check':(gs)=>gs.gatesUsed===3},
     {label:'No hints, no resets','check':(gs)=>gs.hintsUsed===0&&gs.resets===0}
   ],optimalGates:3}
];