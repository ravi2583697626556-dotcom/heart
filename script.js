(() => {
  const canvas = document.getElementById('c');
  const ctx    = canvas.getContext('2d');
  let W, H, cx, cy, SCALE;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    cx = W / 2;
    cy = H / 2 - 10;
    SCALE = Math.min(W, H) * 0.011;
  }
  resize();
  window.addEventListener('resize', resize);

  /* ══════════════════════════════════════
     COLOR THEMES
  ══════════════════════════════════════ */
  const themes = {
    pink:   { h: 340, s: 100, core: '#ff2a6e', mid: '#ff5090', soft: '#ff88b4' },
    red:    { h: 0,   s: 100, core: '#ff1a1a', mid: '#ff4444', soft: '#ff8888' },
    purple: { h: 275, s: 100, core: '#b040ff', mid: '#c570ff', soft: '#daa0ff' },
    cyan:   { h: 190, s: 100, core: '#00e5ff', mid: '#44eeff', soft: '#88f4ff' },
    gold:   { h: 40,  s: 100, core: '#ffaa00', mid: '#ffcc44', soft: '#ffdd88' },
    green:  { h: 150, s: 100, core: '#00ff88', mid: '#44ffaa', soft: '#88ffcc' },
  };
  let currentTheme = 'pink';
  let isRainbow = false;
  let rainbowHue = 0;

  function getColor() {
    if (isRainbow) {
      const h = rainbowHue % 360;
      return {
        core: `hsl(${h}, 100%, 55%)`,
        mid:  `hsl(${h}, 100%, 65%)`,
        soft: `hsl(${h}, 80%, 75%)`,
        h: h, s: 100
      };
    }
    return themes[currentTheme];
  }

  function hslStr(h, s, l, a) { return `hsla(${h}, ${s}%, ${l}%, ${a})`; }

  /* ── color picker logic ── */
  document.querySelectorAll('.color-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const c = btn.dataset.color;
      if (c === 'rainbow') { isRainbow = true; }
      else { isRainbow = false; currentTheme = c; }
      // update tagline color
      const col = getColor();
      const tag = document.getElementById('tag');
      tag.style.color = col.core;
      tag.style.textShadow = `0 0 10px ${col.core}, 0 0 30px ${col.core}, 0 0 60px ${col.mid}, 0 0 100px ${col.soft}`;
    });
  });

  /* ══════════════════════════════════════
     PARAMETRIC HEART
  ══════════════════════════════════════ */
  function heartXY(t, s) {
    s = s || SCALE;
    return [
      cx + s * 16 * Math.pow(Math.sin(t), 3),
      cy - s * (13*Math.cos(t) - 5*Math.cos(2*t) - 2*Math.cos(3*t) - Math.cos(4*t))
    ];
  }
  function getHeartPath(scale) {
    const pts = [];
    for (let i = 0; i <= 300; i++) pts.push(heartXY((i/300)*Math.PI*2, scale));
    return pts;
  }

  /* ══════════════════════════════════════
     PARTICLES
  ══════════════════════════════════════ */
  const NUM = 100;
  const particles = [];

  class Particle {
    constructor(i) {
      this.i = i;
      const t = (i / NUM) * Math.PI * 2;
      [this.tx, this.ty] = heartXY(t);
      const a = Math.random() * Math.PI * 2;
      const d = Math.max(W, H) * 0.6 + Math.random() * 400;
      this.x = cx + Math.cos(a) * d;
      this.y = cy + Math.sin(a) * d;
      this.vx = 0; this.vy = 0;
      this.r = 3.5 + Math.random() * 2;
      this.pOff = Math.random() * Math.PI * 2;
      this.arrived = false;
      this.connected = false;
      this.alpha = 0;
      this.trail = [];
    }
    fly(e) {
      const dx = this.tx - this.x, dy = this.ty - this.y;
      this.vx += dx * e; this.vy += dy * e;
      this.vx *= 0.91; this.vy *= 0.91;
      this.x += this.vx; this.y += this.vy;
      if (Math.abs(this.vx)+Math.abs(this.vy) > 1.5)
        this.trail.push({x:this.x, y:this.y, a:0.7});
      if (this.trail.length > 20) this.trail.shift();
      if (Math.abs(dx)<1.5 && Math.abs(dy)<1.5) { this.x=this.tx; this.y=this.ty; this.arrived=true; }
    }
    fadeTrail() {
      for (let i=this.trail.length-1;i>=0;i--) { this.trail[i].a-=0.03; if(this.trail[i].a<=0) this.trail.splice(i,1); }
    }
  }
  for (let i=0;i<NUM;i++) particles.push(new Particle(i));

  /* ══════════════════════════════════════
     SPARKLES
  ══════════════════════════════════════ */
  const sparkles = [];
  function burst(ox,oy,n) {
    for(let i=0;i<n;i++){
      const a=Math.random()*Math.PI*2, sp=1.5+Math.random()*5;
      sparkles.push({x:ox,y:oy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,decay:0.01+Math.random()*0.018,r:1.5+Math.random()*2.5});
    }
  }

  /* ══════════════════════════════════════
     FLOATING HEARTS + "I LOVE YOU" MSGS
  ══════════════════════════════════════ */
  const floats = [];
  const loveMessages = ['I Love You', '❤', '♥', 'Love', 'I Love You', '💕', 'XOXO', 'I Love You', '♡', 'I Love You'];

  function spawnFloat() {
    const isMsg = Math.random() < 0.55;
    floats.push({
      x: Math.random() * W,
      y: H + 20 + Math.random() * 40,
      vy: -(0.4 + Math.random() * 0.9),
      vx: (Math.random() - 0.5) * 0.4,
      size: isMsg ? 16 + Math.random() * 10 : 12 + Math.random() * 18,
      a: 0, max: 0.25 + Math.random() * 0.35,
      fadeIn: true, rot: 0, dr: (Math.random()-0.5)*0.012,
      isMsg: isMsg,
      msg: isMsg ? loveMessages[Math.floor(Math.random()*loveMessages.length)] : null,
      hueOff: Math.random() * 360
    });
  }

  function drawTinyHeart(x,y,sz,alpha,rot,col) {
    ctx.save();
    ctx.translate(x,y); ctx.rotate(rot); ctx.scale(sz/30,sz/30);
    ctx.globalAlpha = alpha;
    ctx.shadowColor = col; ctx.shadowBlur = 14;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0,-6);
    ctx.bezierCurveTo(-7,-16,-18,-10,-18,-2);
    ctx.bezierCurveTo(-18,8,0,18,0,22);
    ctx.bezierCurveTo(0,18,18,8,18,-2);
    ctx.bezierCurveTo(18,-10,7,-16,0,-6);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur=0; ctx.restore();
  }

  /* ══════════════════════════════════════
     WALL NOISE TEXTURE
  ══════════════════════════════════════ */
  const noiseCanvas = document.createElement('canvas');
  noiseCanvas.width=256; noiseCanvas.height=256;
  const nCtx=noiseCanvas.getContext('2d');
  const nData=nCtx.createImageData(256,256);
  for(let i=0;i<nData.data.length;i+=4){
    const v=Math.random()*18;
    nData.data[i]=v; nData.data[i+1]=v*0.6; nData.data[i+2]=v*0.7; nData.data[i+3]=28;
  }
  nCtx.putImageData(nData,0,0);

  /* ══════════════════════════════════════
     NEON TUBE RENDERER (6-layer)
  ══════════════════════════════════════ */
  function drawNeonTube(path, intensity, flicker, col) {
    if(path.length<2) return;
    const fl=flicker||1, I=intensity||1;
    const h=col.h, s=col.s;

    function strokePath(){
      ctx.beginPath(); ctx.moveTo(path[0][0],path[0][1]);
      for(let i=1;i<path.length;i++) ctx.lineTo(path[i][0],path[i][1]);
      ctx.stroke();
    }

    ctx.save();
    ctx.lineCap='round'; ctx.lineJoin='round';

    // L1: ambient spill
    ctx.shadowColor=hslStr(h,s,35,0.25*I*fl); ctx.shadowBlur=130;
    ctx.strokeStyle=hslStr(h,s,30,0.06*I*fl); ctx.lineWidth=34;
    strokePath();

    // L2: medium glow
    ctx.shadowColor=hslStr(h,s,40,0.5*I*fl); ctx.shadowBlur=65;
    ctx.strokeStyle=hslStr(h,s,35,0.12*I*fl); ctx.lineWidth=20;
    strokePath();

    // L3: tight glow
    ctx.shadowColor=hslStr(h,s,50,0.8*I*fl); ctx.shadowBlur=32;
    ctx.strokeStyle=hslStr(h,s,45,0.3*I*fl); ctx.lineWidth=12;
    strokePath();

    // L4: tube body
    ctx.shadowColor=hslStr(h,s,55,0.9*I*fl); ctx.shadowBlur=16;
    ctx.strokeStyle=hslStr(h,s,55,0.7*I*fl); ctx.lineWidth=5.5;
    strokePath();

    // L5: bright core
    ctx.shadowColor=hslStr(h,s-20,80,0.7*I*fl); ctx.shadowBlur=8;
    ctx.strokeStyle=hslStr(h,s-30,85,0.85*I*fl); ctx.lineWidth=3;
    strokePath();

    // L6: white-hot filament
    ctx.shadowColor=hslStr(h,s-60,95,0.5*I*fl); ctx.shadowBlur=4;
    ctx.strokeStyle=hslStr(h,10,97,0.9*I*fl); ctx.lineWidth=1.3;
    strokePath();

    ctx.restore();
  }

  function drawHeartFill(scale,alpha,col) {
    const pts=getHeartPath(scale);
    ctx.save();
    ctx.shadowColor=hslStr(col.h,col.s,35,0.5); ctx.shadowBlur=50;
    ctx.fillStyle=hslStr(col.h,col.s,40,alpha);
    ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++) ctx.lineTo(pts[i][0],pts[i][1]);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }

  /* ══════════════════════════════════════
     ANIMATION STATE
  ══════════════════════════════════════ */
  let phase=0, conIdx=0, conTimer=0, CON_SPEED=28;
  let doneTime=0, beatScale=1, start=performance.now(), fhTimer=0;
  let flickerVal=1, nextFlicker=0;
  let lastBeatIdx = -1;   // tracks which beat we're on for rainbow color stepping

  /* ══════════════════════════════════════
     RENDER LOOP
  ══════════════════════════════════════ */
  function render(now) {
    ctx.clearRect(0,0,W,H);

    // rainbow hue is stepped per-beat in phase 2 (below), smooth in other phases
    if(isRainbow && phase !== 2) rainbowHue = (rainbowHue + 0.3) % 360;
    const col = getColor();

    /* ── BACKGROUND ── */
    ctx.fillStyle='#0a0508'; ctx.fillRect(0,0,W,H);
    ctx.globalAlpha=0.35;
    ctx.fillStyle=ctx.createPattern(noiseCanvas,'repeat');
    ctx.fillRect(0,0,W,H); ctx.globalAlpha=1;

    const vig=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(W,H)*0.75);
    vig.addColorStop(0,'rgba(30,8,18,0)');
    vig.addColorStop(0.6,'rgba(10,4,8,0.4)');
    vig.addColorStop(1,'rgba(0,0,0,0.85)');
    ctx.fillStyle=vig; ctx.fillRect(0,0,W,H);

    /* ── wall light spill ── */
    const spill = phase===0?0.03 : phase===1 ? 0.06+conIdx/NUM*0.08 : 0.16;
    const wg=ctx.createRadialGradient(cx,cy,10,cx,cy,SCALE*24);
    wg.addColorStop(0, hslStr(col.h,col.s,45,spill*flickerVal));
    wg.addColorStop(0.5, hslStr(col.h,col.s,35,spill*0.35*flickerVal));
    wg.addColorStop(1,'transparent');
    ctx.fillStyle=wg; ctx.fillRect(0,0,W,H);

    /* ── flicker ── */
    if(now>nextFlicker){
      const r=Math.random();
      if(r<0.05){flickerVal=0.3+Math.random()*0.3; nextFlicker=now+40+Math.random()*60;}
      else if(r<0.1){flickerVal=0.6+Math.random()*0.2; nextFlicker=now+30+Math.random()*50;}
      else{flickerVal=0.92+Math.random()*0.08; nextFlicker=now+200+Math.random()*800;}
    }

    /* ══ PHASE 0: fly ══ */
    if(phase===0){
      let allIn=true;
      for(let i=0;i<NUM;i++){
        const p=particles[i]; const delay=i*25;
        if(now-start<delay){allIn=false;p.alpha=Math.min(0.5,p.alpha+0.015);continue;}
        p.alpha=Math.min(1,p.alpha+0.04);
        if(!p.arrived){p.fly(0.045);allIn=false;}
        p.fadeTrail();
      }
      if(allIn){phase=1;conTimer=now;}
      fhTimer+=16;
      if(fhTimer>250){for(let f=0;f<2;f++) spawnFloat(); fhTimer=0;}
    }

    /* ══ PHASE 1: connect ══ */
    if(phase===1){
      if(now-conTimer>CON_SPEED&&conIdx<NUM){
        particles[conIdx].connected=true;
        burst(particles[conIdx].x,particles[conIdx].y,5);
        conIdx++; conTimer=now;
      }
      fhTimer+=16;
      if(fhTimer>180){for(let f=0;f<2+Math.floor(Math.random()*2);f++) spawnFloat(); fhTimer=0;}
      if(conIdx>=NUM){
        phase=2; doneTime=now;
        for(let i=0;i<NUM;i+=2) burst(particles[i].x,particles[i].y,8);
        document.getElementById('tag').classList.add('show');
        // update tagline with current color
        const tag=document.getElementById('tag');
        tag.style.color=col.core;
        tag.style.textShadow=`0 0 10px ${col.core}, 0 0 30px ${col.core}, 0 0 60px ${col.mid}`;
      }
    }

    /* ══ PHASE 2: heartbeat ══ */
    if(phase===2){
      const bc=(now%1200)/1200;
      if(bc<0.12) beatScale=1+0.1*Math.sin(bc/0.12*Math.PI);
      else if(bc<0.2) beatScale=1;
      else if(bc<0.32) beatScale=1+0.06*Math.sin((bc-0.2)/0.12*Math.PI);
      else beatScale=1;

      // step rainbow color on each new beat cycle
      if(isRainbow) {
        const beatIdx = Math.floor(now / 1200);
        if(beatIdx !== lastBeatIdx) {
          lastBeatIdx = beatIdx;
          rainbowHue = (rainbowHue + 45) % 360;   // 8 colors per full cycle
        }
      }

      const sc=SCALE*beatScale;
      for(let i=0;i<NUM;i++){
        const t=(i/NUM)*Math.PI*2;
        [particles[i].x,particles[i].y]=heartXY(t,sc);
        particles[i].tx=particles[i].x; particles[i].ty=particles[i].y;
      }
      fhTimer+=16;
      if(fhTimer>150){for(let f=0;f<2+Math.floor(Math.random()*2);f++) spawnFloat(); fhTimer=0;}

      // update tagline color live for rainbow
      if(isRainbow){
        const tag=document.getElementById('tag');
        tag.style.color=col.core;
        tag.style.textShadow=`0 0 10px ${col.core}, 0 0 30px ${col.core}, 0 0 60px ${col.mid}`;
      }
    }

    /* ── trails ── */
    for(const p of particles){
      for(const tr of p.trail){
        ctx.beginPath(); ctx.arc(tr.x,tr.y,2,0,Math.PI*2);
        ctx.fillStyle=`rgba(255,80,140,${tr.a*0.4})`;
        ctx.shadowColor=col.core; ctx.shadowBlur=6;
        ctx.fill(); ctx.shadowBlur=0;
      }
    }

    /* ── neon tube lines ── */
    const connPts=[];
    for(let i=0;i<NUM;i++) if(particles[i].connected) connPts.push([particles[i].x,particles[i].y]);
    if(phase===2&&connPts.length>0) connPts.push(connPts[0]);
    if(connPts.length>1) drawNeonTube(connPts, Math.min(1,connPts.length/NUM*1.2), flickerVal, col);

    /* ── heart fill ── */
    if(phase===2){
      const fa=Math.min(0.08,(now-doneTime)/4000*0.08);
      drawHeartFill(SCALE*beatScale*0.95, fa*flickerVal, col);

      /* ── "My Love" text inside heart ── */
      const textAlpha = Math.min(1, (now - doneTime) / 2000);
      if(textAlpha > 0) {
        ctx.save();
        ctx.translate(cx, cy + SCALE * 2);
        ctx.scale(beatScale, beatScale);
        ctx.globalAlpha = textAlpha * flickerVal;

        const fontSize = Math.round(SCALE * 5.5);

        // outer text glow (wide)
        ctx.font = `700 ${fontSize}px 'Dancing Script', cursive`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = col.core;
        ctx.shadowBlur = 40;
        ctx.fillStyle = col.core;
        ctx.fillText('My Love', 0, 0);

        // medium glow layer
        ctx.shadowColor = col.mid;
        ctx.shadowBlur = 20;
        ctx.fillStyle = col.core;
        ctx.fillText('My Love', 0, 0);

        // bright core text
        ctx.shadowColor = col.soft;
        ctx.shadowBlur = 8;
        ctx.fillStyle = hslStr(col.h, 20, 92, 0.95);
        ctx.fillText('My Love', 0, 0);

        // white-hot center
        ctx.shadowBlur = 0;
        ctx.globalAlpha = textAlpha * flickerVal * 0.5;
        ctx.fillStyle = '#fff';
        ctx.fillText('My Love', 0, 0);

        ctx.restore();
      }
    }

    /* ── particle dots ── */
    for(let i=0;i<NUM;i++){
      const p=particles[i]; if(p.alpha<=0) continue;
      const pulse=1+0.2*Math.sin(now*0.004+p.pOff), r=p.r*pulse;

      if(p.connected||phase===2){
        ctx.shadowColor=col.core; ctx.shadowBlur=20;
        ctx.beginPath(); ctx.arc(p.x,p.y,r+2,0,Math.PI*2);
        ctx.fillStyle=hslStr(col.h,col.s,45,0.15*flickerVal); ctx.fill();

        ctx.shadowBlur=10;
        ctx.beginPath(); ctx.arc(p.x,p.y,r,0,Math.PI*2);
        ctx.fillStyle=hslStr(col.h,col.s,65,0.6*flickerVal); ctx.fill();

        ctx.shadowBlur=0;
        ctx.beginPath(); ctx.arc(p.x,p.y,r*0.4,0,Math.PI*2);
        ctx.fillStyle=hslStr(col.h,10,96,0.85*flickerVal); ctx.fill();
      } else {
        ctx.shadowColor=col.core; ctx.shadowBlur=8;
        ctx.beginPath(); ctx.arc(p.x,p.y,r*0.8,0,Math.PI*2);
        ctx.fillStyle=hslStr(col.h,col.s,55,0.5*p.alpha); ctx.fill();
        ctx.shadowBlur=0;
        ctx.beginPath(); ctx.arc(p.x,p.y,r*0.3,0,Math.PI*2);
        ctx.fillStyle=hslStr(col.h,20,90,0.4*p.alpha); ctx.fill();
      }

      if(phase===1&&i===conIdx-1){
        ctx.shadowColor='#fff'; ctx.shadowBlur=35;
        ctx.beginPath(); ctx.arc(p.x,p.y,r*3,0,Math.PI*2);
        ctx.fillStyle='rgba(255,255,255,0.1)'; ctx.fill(); ctx.shadowBlur=0;
      }
    }

    /* ── sparkles ── */
    for(let i=sparkles.length-1;i>=0;i--){
      const s=sparkles[i];
      s.x+=s.vx; s.y+=s.vy; s.vx*=0.96; s.vy*=0.96; s.life-=s.decay;
      if(s.life<=0){sparkles.splice(i,1);continue;}
      ctx.shadowColor=col.core; ctx.shadowBlur=10;
      ctx.globalAlpha=s.life;
      ctx.beginPath(); ctx.arc(s.x,s.y,s.r*s.life,0,Math.PI*2);
      ctx.fillStyle=col.mid; ctx.fill();
      ctx.globalAlpha=s.life*0.7;
      ctx.beginPath(); ctx.arc(s.x,s.y,s.r*s.life*0.4,0,Math.PI*2);
      ctx.fillStyle='#fff'; ctx.fill();
      ctx.globalAlpha=1; ctx.shadowBlur=0;
    }

    /* ── floating hearts + "I Love You" messages ── */
    for(let i=floats.length-1;i>=0;i--){
      const f=floats[i];
      f.y+=f.vy; f.x+=f.vx; f.rot+=f.dr;
      if(f.fadeIn){f.a+=0.006; if(f.a>=f.max) f.fadeIn=false;}
      if(f.y<-40) f.a-=0.01;
      if(f.a<=0){floats.splice(i,1);continue;}

      // pick color for this float
      let fCol = col.core;
      if(isRainbow) fCol = `hsl(${(rainbowHue + f.hueOff) % 360}, 100%, 55%)`;

      if(f.isMsg){
        // draw text message
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot * 0.3);
        ctx.globalAlpha = f.a;
        ctx.font = `${Math.round(f.size)}px 'Dancing Script', cursive`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = fCol;
        ctx.shadowBlur = 16;
        ctx.fillStyle = fCol;
        ctx.fillText(f.msg, 0, 0);
        // white inner for readability
        ctx.shadowBlur = 0;
        ctx.globalAlpha = f.a * 0.3;
        ctx.fillStyle = '#fff';
        ctx.fillText(f.msg, 0, 0);
        ctx.restore();
      } else {
        drawTinyHeart(f.x, f.y, f.size, f.a, f.rot, fCol);
      }
    }

    /* ── floor reflection ── */
    if(phase===2){
      const ra=Math.min(0.2,(now-doneTime)/3000*0.2)*flickerVal;
      const rg=ctx.createRadialGradient(cx,cy+SCALE*19,0,cx,cy+SCALE*19,SCALE*15*beatScale);
      rg.addColorStop(0,hslStr(col.h,col.s,45,ra));
      rg.addColorStop(0.5,hslStr(col.h,col.s,35,ra*0.3));
      rg.addColorStop(1,'transparent');
      ctx.fillStyle=rg; ctx.fillRect(cx-350,cy+SCALE*11,700,SCALE*18);
    }

    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
})();