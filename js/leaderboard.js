'use strict';


// ═══════════════════════════════════════════════════════════════
// DAILY CHALLENGE SYSTEM
// ═══════════════════════════════════════════════════════════════
function getDayKey(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function getDailyLevel(){const day=parseInt(getDayKey().replace(/-/g,''));return day%LEVELS.length;}
function isDailyDone(){return gs('qf5_daily_'+getDayKey(),false);}
function markDailyDone(){setSt('qf5_daily_'+getDayKey(),true);}
function getDailyChallengeTitle(){const lvl=LEVELS[getDailyLevel()];return lvl.title+' — HARD MODE';}

function updateDailyCountdown(){
  const now=new Date(),tomorrow=new Date(now);
  tomorrow.setDate(tomorrow.getDate()+1);tomorrow.setHours(0,0,0,0);
  const diff=tomorrow-now;
  const h=Math.floor(diff/3600000),m=Math.floor((diff%3600000)/60000);
  document.getElementById('daily-countdown').textContent='Resets in '+h+'h '+m+'m';
}

function startDailyChallenge(){
  const lid=getDailyLevel();
  const randTheta=Math.random()*Math.PI;
  const randPhi=Math.random()*2*Math.PI;
  GS.isDailyChallenge=true;
  GS.dcOverride={it:randTheta,ip:randPhi,timeMultiplier:0.6,noHints:true};
  startLevel(lid);
}

// ═══════════════════════════════════════════════════════════════
// LOCAL LEADERBOARD
// ═══════════════════════════════════════════════════════════════
function getLeaderboard(){return gs('qf5_lb',[]);}
function addToLeaderboard(entry){
  let lb=getLeaderboard();lb.push(entry);lb.sort((a,b)=>b.score-a.score);lb=lb.slice(0,20);setSt('qf5_lb',lb);
}

// ═══════════════════════════════════════════════════════════════

// GAME STATE
// ═══════════════════════════════════════════════════════════════
function gs(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d;}catch(e){return d;}}
function setSt(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}

const GS={
  done:gs('qf5_done',[]),
  stars:gs('qf5_stars',{}),
  energy:gs('qf5_energy',5),
  streak:gs('qf5_streak',0),
  bestStreak:gs('qf5_bestStreak',0),
  totalScore:gs('qf5_totalScore',0),
  lid:null,
  s1:mkS1(),s2:mkS2(),twoQ:false,
  // State snapshot stack for undo
  stateHistory:[],
  circuit:[],gateLimit:null,timerSec:0,timerInt:null,
  isChaos:false,isNoise:false,noiseLevel:0,noiseInt:null,
  gatesUsed:0,resets:0,hintsUsed:0,timeElapsed:0,startTime:0,finalProb:0,
  isDailyChallenge:false,dcOverride:null,
  djOracle:null, // 'constant' or 'balanced' for boss level
  sbs1:mkS1(),sbs2:mkS2(),sbTwoQ:false,sbCircuit:[],
  sbHistory:[], // sandbox undo stack
  showDMPlay:false
};
function saveG(){setSt('qf5_done',GS.done);setSt('qf5_stars',GS.stars);setSt('qf5_energy',GS.energy);setSt('qf5_streak',GS.streak);setSt('qf5_bestStreak',GS.bestStreak);setSt('qf5_totalScore',GS.totalScore);}



// ═══════════════════════════════════════════════════════════════
// LEADERBOARD SCREEN
// ═══════════════════════════════════════════════════════════════
function renderLeaderboard(){
  const lb=getLeaderboard();
  const el=document.getElementById('lb-content');
  if(lb.length===0){el.innerHTML='<p style="color:var(--dim);font-family:\'Share Tech Mono\',monospace;text-align:center;padding:40px;">Complete missions to appear here.</p>';return;}
  const rankCls=['gold','silver','bronze'];
  el.innerHTML='<table class="lb-table"><thead><tr><th>RANK</th><th>LEVEL</th><th>STARS</th><th>SCORE</th></tr></thead><tbody>'
    +lb.slice(0,10).map((e,i)=>'<tr><td class="lb-rank '+(rankCls[i]||'')+'">'+(i+1)+'</td>'
      +'<td class="lb-name">LVL '+e.level+'</td>'
      +'<td><div class="lb-stars-row">'+[0,1,2].map(j=>'<span style="color:'+(j<e.stars?'var(--gold)':'rgba(255,215,0,.2)')+'">★</span>').join('')+'</div></td>'
      +'<td class="lb-score">'+e.score.toLocaleString()+'</td></tr>').join('')
    +'</tbody></table>';
}

// ═══════════════════════════════════════════════════════════════