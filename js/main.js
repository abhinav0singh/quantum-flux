'use strict';


// ═══════════════════════════════════════════════════════════════
// STARFIELD
// ═══════════════════════════════════════════════════════════════
(()=>{const cv=document.getElementById('stars'),ctx=cv.getContext('2d');let stars=[];function resize(){cv.width=innerWidth;cv.height=innerHeight;}resize();window.addEventListener('resize',resize);for(let i=0;i<150;i++)stars.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:.22+Math.random()*.82,s:.04+Math.random()*.16});(function tick(){ctx.clearRect(0,0,cv.width,cv.height);const t=Date.now()*.0007;stars.forEach(s=>{ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fillStyle='rgba(125,180,255,'+(0.11+0.09*Math.sin(t+s.x))+')';ctx.fill();s.y+=s.s;if(s.y>cv.height){s.y=0;s.x=Math.random()*cv.width;}});requestAnimationFrame(tick);})();})();

// ═══════════════════════════════════════════════════════════════
// PERFORMANCE-OPTIMIZED ENTANGLEMENT ANIMATION LOOP
// ~20fps, only runs when needed
// ═══════════════════════════════════════════════════════════════
function entLoop() {
  if(document.getElementById('sc-play')?.classList.contains('active') && GS.twoQ)
    drawBloch('bloch-cv', GS.s2, true);
  if(document.getElementById('sc-sandbox')?.classList.contains('active') && GS.sbTwoQ)
    drawBloch('sb-bloch-cv', GS.sbs2, true);
  requestAnimationFrame(entLoop);
}
// Throttle to ~20fps
let lastEnt=0;
function entLoopThrottled(ts) {
  if(ts-lastEnt>50){
    lastEnt=ts;
    if(document.getElementById('sc-play')?.classList.contains('active')&&GS.twoQ)
      drawBloch('bloch-cv',GS.s2,true);
    if(document.getElementById('sc-sandbox')?.classList.contains('active')&&GS.sbTwoQ)
      drawBloch('sb-bloch-cv',GS.sbs2,true);
  }
  requestAnimationFrame(entLoopThrottled);
}
requestAnimationFrame(entLoopThrottled);

window.addEventListener('resize',()=>{
  if(document.getElementById('sc-play')?.classList.contains('active'))drawCircuit('cir-cv',GS.circuit,GS.twoQ);
  if(document.getElementById('sc-sandbox')?.classList.contains('active'))drawCircuit('sb-cir-cv',GS.sbCircuit,GS.sbTwoQ);
});

setInterval(updateDailyCountdown,60000);

document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clearInterval(GS.timerInt);clearInterval(GS.noiseInt);}
});

// ─── INIT ───────────────────────────────────────────────
renderEnergy();renderStreak();renderCampaign();