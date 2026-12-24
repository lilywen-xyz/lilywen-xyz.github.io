const {sin,cos,PI,min,max,abs,floor,hypot,exp,random:_} = Math;
let seed = 11;
const rnd = () => { seed = (seed*1664525 + 1013904223) >>> 0; return seed/4294967296; };
const hash = (x,y) => { const s = sin(x*127.1 + y*311.7)*43758.5453; return s - floor(s); };
const smooth = (a,b,v) => { const t = max(0,min(1,(v-a)/(b-a))); return t*t*(3-2*t); };
const lerp = (a,b,t) => a + (b-a)*t;
const mix = (a,b,t) => a.map((v,i) => lerp(v,b[i],t));
const rgb = (c,a=1) => `rgba(${c.map(Math.round)},${a})`;
function noise(x,y=0) {
  const i = floor(x), j = floor(y), u = smooth(0,1,x-i), v = smooth(0,1,y-j);
  return lerp(lerp(hash(i,j),hash(i+1,j),u), lerp(hash(i,j+1),hash(i+1,j+1),u), v);
}
const fbm = (x,y=0) => .55*noise(x,y) + .3*noise(x*2.1+7,y*2.1+3) + .15*noise(x*4.3+1,y*4.3+9);
function fit(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight, q = min(2, devicePixelRatio || 1);
  canvas.width = w*q; canvas.height = h*q;
  const c = canvas.getContext('2d'); c.setTransform(q,0,0,q,0,0);
  return [c,w,h];
}
const start = draw => {
  const go = () => { seed = 11; draw(); };
  document.fonts.ready.then(go);
  new ResizeObserver(go).observe(document.querySelector('canvas'));
  still.addEventListener('change', go);
};

// North Bay hills above the water; Brooklyn in the reflection. Fills whatever size the canvas is.
const still = matchMedia('(prefers-reduced-motion: reduce)');
let running = 0;
start(() => {
  const canvas = document.querySelector('canvas');
  const [view,w,h] = fit(canvas), q = min(2, devicePixelRatio || 1);
  const sheet = () => { const e = document.createElement('canvas'); e.width = Math.ceil(w*q); e.height = Math.ceil(h*q); const x = e.getContext('2d'); x.scale(q,q); return x; };
  const back = sheet(), middle = sheet(), front = sheet(), sea = sheet(), grain = sheet();
  let c = back;
  const water = h*.52, oh = h-water, u = oh/40, W = w/u;
  const sx = w*(W > 120 ? .69 : .56), sy = water-u*25, sr = u*5.7;
  const bands = (y0,y1,size,a,b,end) => {
    const base = c.createLinearGradient(0,y0,0,y1); base.addColorStop(0,rgb(a)); base.addColorStop(1,rgb(end));
    c.fillStyle = base; c.fillRect(0,y0,w,y1-y0);
    for (let y = y0, k = 0; y < y1; k++) {
      const s = size*(.7+.7*hash(k,1)), g = c.createLinearGradient(0,y,0,y+s), v = .6+.35*hash(k,2);
      g.addColorStop(0,rgb(b,0)); g.addColorStop(.5,rgb(b,k%2?v:0)); g.addColorStop(1,rgb(b,0));
      c.fillStyle = g; c.fillRect(0,y,w,s); y += s*.8;
    }
  };
  bands(0, water, u*5, [16,38,33], [40,88,73], [44,96,79]);
  const sun = c.createLinearGradient(0,sy-sr,0,sy+sr); sun.addColorStop(0,'#fb5a30'); sun.addColorStop(1,'#d8391f');
  c.fillStyle = sun; c.beginPath(); c.arc(sx,sy,sr,0,7); c.fill();

  // Warm light sits behind the hills, with a sharp, stationary edge to the disk.
  const haloRadius = sr*3.15;
  const halo = view.createRadialGradient(sx,sy,0,sx,sy,haloRadius);
  halo.addColorStop(0,'rgba(255,181,96,.42)');
  halo.addColorStop(sr/haloRadius,'rgba(255,141,67,.27)');
  halo.addColorStop(.52,'rgba(255,128,65,.095)');
  halo.addColorStop(1,'rgba(255,128,65,0)');

  // Long, uneven ridgelines: one mountain with a slow shoulder, then lower folds.
  const peak = (X,m,l,r) => { const d = X-m; return exp(-((d/(d<0?l:r))**2)); };
  const ridge = [
    X => 7 + 9*peak(X,W*.27,15,34) + 4.5*fbm(X/19,1) + .9*noise(X/2.6,3) + 3*peak(X,W*.27-11,7,9),
    X => 3 + 9*fbm(X/27+3,4) + .8*noise(X/2.1,5),
    X => .6 + 5.5*fbm(X/21+8,8)**1.5*1.5 + .4*noise(X/1.7,7)
  ];
  [['#3b7d6b','#2f6959'],['#1f4c41','#183d34'],['#0d211d','#0a1b18']].forEach(([a,b],k) => {
    c = k === 2 ? front : middle;
    const g = c.createLinearGradient(0,water-u*20,0,water), f = ridge[k]; g.addColorStop(0,a); g.addColorStop(1,b);
    c.fillStyle = g; c.beginPath(); c.moveTo(0,water);
    for (let x = 0; x <= w+2; x += 1.5) c.lineTo(x, water-f(x/u)*u);
    c.lineTo(w,water); c.fill();
    if (k === 2) for (let X = 0, n = 0; X < W; X += .55, n++) { // oaks, in loose groves
      if (noise(X/9,21) < .52 || hash(n,2) < .35) continue;
      const r = .35+.5*hash(n,3), y = water-(f(X)+r*.55)*u;
      c.beginPath(); c.ellipse(X*u, y, r*1.15*u, r*.8*u, 0, 0, 7); c.fill();
    }
  });

  // Brooklyn, drawn upright on its own sheet and then turned over into the water.
  const o = document.createElement('canvas'); o.width = Math.ceil(w*q); o.height = Math.ceil(oh*q);
  const g = o.getContext('2d'); g.scale(q,q); g.translate(0,oh);
  const S = sx/u, gap = 19, deck = 9.5, top = 27, reach = 27, ink = '#071c2f';
  const windows = [];
  const block = (X,bw,bh,col,lit) => {
    g.fillStyle = col; g.fillRect(X*u,-bh*u,bw*u+.5,bh*u);
    for (let y = 1.4; y < bh-1; y += 1.6) for (let k = .7; k < bw-.8; k += 1.15) {
      const on = rnd() < lit;
      if (lit > .1 && (abs(X+k-S) > gap+reach+5 || (y+.8 < deck && abs(abs(X+k-S)-gap) > 4.2))) windows.push({x:(X+k)*u, y:-(y+.7)*u, col, a:on?.7:0, to:on?.7:0});
      if (on) g.fillStyle = rgb([250,206,112], .45+.45*rnd()), g.fillRect((X+k)*u, -(y+.7)*u, .4*u, .7*u);
    }
  };
  for (const [col,lo,hi,lit,id] of [['#1f5a82',7,12,0,31],['#0b2b47',3.5,9,.42,47]])
    for (let X = -2, n = 0; X < W; n++) {
      const bw = 3+4.5*rnd(), m = X+bw/2, near = smooth(gap+4, gap+16, abs(m-S)); // the skyline drops away at the crossing
      block(X, bw, (lo+hi*fbm(X/13,id)*(.6+.8*hash(n,id)))*lerp(.6,1,near), col, lit); X += bw;
    }
  // The bridge: two stone towers with paired pointed arches, its cables and stays.
  g.strokeStyle = g.fillStyle = ink;
  const line = (width,pts) => { g.lineWidth = max(.7,width*u); g.beginPath(); pts.forEach(p => g.lineTo(p[0]*u,-p[1]*u)); g.stroke(); };
  const mid = t => deck+1.6 + (top-deck-1.6)*(2*t-1)**2, side = t => deck + (top-deck)*(1-t)**1.7, T = [S-gap,S+gap], steps = [...Array(41).keys()].map(k => k/40);
  line(.32, steps.map(t => [lerp(T[0],T[1],t), mid(t)]));
  for (const d of [-1,1]) line(.32, steps.map(t => [S+d*(gap+reach*t), side(t)]));
  for (let t = 1/26; t < 1; t += 1/26) line(.09, [[lerp(T[0],T[1],t),deck],[lerp(T[0],T[1],t),mid(t)]]);
  for (const d of [-1,1]) for (let t = 1/18; t < 1; t += 1/18) line(.09, [[S+d*(gap+reach*t),deck],[S+d*(gap+reach*t),side(t)]]);
  for (const t of T) for (const d of [-1,1]) for (let k = 1; k < 6; k++) line(.09, [[t,top-.5],[t+d*k*2.1,deck]]);
  g.fillRect((S-gap-reach-3)*u, -deck*u, (gap+reach+3)*2*u, .85*u);
  for (const t of T) {
    const a = 2.9;
    g.beginPath(); g.moveTo((t-a*1.2)*u,0); g.lineTo((t-a)*u,-top*u); g.lineTo((t+a)*u,-top*u); g.lineTo((t+a*1.2)*u,0); g.closePath();
    for (const s of [-1,1]) {
      const m = t+s*1.28, r = .8, foot = deck+.2, spring = top-6, tip = top-3.4;
      g.moveTo((m-r)*u,-foot*u); g.lineTo((m-r)*u,-spring*u); g.quadraticCurveTo((m-r)*u,-(spring+1.6)*u,m*u,-tip*u); g.quadraticCurveTo((m+r)*u,-(spring+1.6)*u,(m+r)*u,-spring*u); g.lineTo((m+r)*u,-foot*u); g.closePath();
    }
    g.fill('evenodd');
    g.fillRect((t-a-.45)*u,-(top+.7)*u,(a+.45)*2*u,1.1*u);
  }
  c = sea;
  bands(water, h, u*4, [34,98,136], [58,136,170], [18,62,96]);
  for (let i = 0; i < w*h/6; i++) { const n = rnd(); grain.fillStyle = n < .6 ? `rgba(5,10,16,${.28*rnd()})` : `rgba(220,228,232,${.1*rnd()})`; grain.fillRect(rnd()*w, rnd()*h, 1, 1); }

  const put = layer => view.drawImage(layer.canvas,0,0,w,h);
  let next = 2;
  const goal = windows.filter(p => p.to).length-1; // hover around the number lit at the start
  const light = t => {
    if (t > next && windows.length) { const on = windows.filter(p => p.to).length > goal, pool = windows.filter(p => !p.to !== on), p = pool[floor(Math.random()*pool.length)]; if (p) p.to = on ? 0 : .75; next = t+1.6+2.5*Math.random(); }
    for (const p of windows) if (p.a !== p.to) {
      p.a = p.a < p.to ? min(p.to,p.a+.03) : max(p.to,p.a-.03);
      g.fillStyle = p.col; g.fillRect(p.x-.5,p.y-.5,.4*u+1,.7*u+1); g.fillStyle = rgb([250,206,112],p.a); g.fillRect(p.x,p.y,.4*u,.7*u);
    }
  };
  const reflectionGlow = view.createRadialGradient(0,0,0,0,0,1);
  reflectionGlow.addColorStop(0,'rgba(255,161,78,.56)');
  reflectionGlow.addColorStop(.32,'rgba(255,128,57,.37)');
  reflectionGlow.addColorStop(.65,'rgba(255,104,45,.11)');
  reflectionGlow.addColorStop(1,'rgba(255,104,45,0)');
  const frame = t => { // t is in seconds
    const pulse = .5 + .5*sin(t*2*PI/9.5);
    put(back);
    view.globalAlpha = .83;
    view.fillStyle = halo;
    view.fillRect(sx-haloRadius,sy-haloRadius,haloRadius*2,haloRadius*2);
    // Keep the halo steady. Only the disk and its reflection breathe.
    view.beginPath();
    view.arc(sx,sy,sr,0,2*PI);
    view.globalAlpha = 1;
    view.fillStyle = sun;
    view.fill();
    view.globalAlpha = .28*pulse;
    view.fillStyle = '#ffb560';
    view.fill();
    view.globalAlpha = 1;
    put(middle); put(front); put(sea);
    for (let y = 0; y < oh; y += 1) { // slow ripples, a little wider with depth
      const deep = y/oh, slip = u*(.03+.17*deep)*sin(y/u*1.9+2*noise(y/u*.5,6)-t*.9);
      view.globalAlpha = .96-.3*deep; view.drawImage(o, 0, max(0,(oh-y-1)*q), w*q, q, slip, water+y, w, 1);
    }
    // The light on the water: a disc that sways and splits, then a trail of glints below it.
    const reflectedSun = rgb(mix([238,82,50],[250,102,59],pulse));
    const reflectedTrail = rgb(mix([240,105,74],[250,121,83],pulse));
    const mid = (water-sy)*.92, step = u*.52;
    // Spread a softer wash across the water beneath the sharp reflected glints.
    view.save();
    view.translate(sx,water+mid+u);
    view.scale(sr*3.925,(oh-mid-u)*.925);
    view.globalCompositeOperation = 'screen';
    view.globalAlpha = .52;
    view.fillStyle = reflectionGlow;
    view.fillRect(-1,-1,2,2);
    view.restore();
    for (let y = mid-sr, i = 0; y < oh-u*.6; y += step, i++) {
      const d = (y-mid)/sr, below = smooth(.92,1.2,d), far = max(0,(y-mid-sr)/(oh-mid-sr));
      const wave = sin(i*.62-t*1.25) + .7*sin(i*1.37+t*.8), swell = noise(i*.45-t*.55, 3);
      const disc = Math.sqrt(max(0,1-d*d))*(1+.035*sin(i*.9-t*1.1)), glint = (.95-.45*far)*smooth(.3,.75,swell);
      const half = sr*max(disc, below*glint*.8); if (half < u*.12) continue;
      const sway = .6*wave + .8*sin(i*.24-t*.7); // a slower, longer wave so the whole disc moves, not just its tail
      const slip = u*((.24+.2*smooth(-1,1,d))*sway + .95*smooth(0,.35,far)*wave);
      view.globalAlpha = .93-.38*far;
      view.fillStyle = d < 1 ? reflectedSun : reflectedTrail;
      const thick = step*lerp(.58,.4,smooth(-.2,.9,d)); // whole near the shore, breaking into bars lower down
      view.beginPath(); view.ellipse(sx+slip, water+y, half, thick, 0, 0, 7); view.fill();
      if (half > sr*.3) view.fillRect(sx+slip-half*.86, water+y-thick*.9, half*1.72, thick*1.8);
    }
    // The waterline: a pale, broken thread of foam rather than a ruled edge.
    view.globalAlpha = 1; view.strokeStyle = 'rgba(214,226,222,.45)'; view.lineWidth = max(1,u*.09); view.lineCap = 'round';
    view.beginPath();
    for (let x = 0, on = false; x <= w; x += 2) {
      const X = x/u, show = noise(X/3.1,40) > .38 && hash(floor(X/.45),41) > .12;
      const y = water + u*.16*(noise(X/1.3,42)-.5) + u*.1*(noise(X*2.2,43)-.5);
      if (show) on ? view.lineTo(x,y) : view.moveTo(x,y);
      on = show;
    }
    view.stroke();
    put(grain);
  };
  cancelAnimationFrame(running);
  if (still.matches) return frame(0);
  let last = -1;
  const loop = now => {
    running = requestAnimationFrame(loop);
    const t = now/1000; if (t-last < 1/31 || canvas.getBoundingClientRect().bottom <= 0) return;
    last = t; light(t); frame(t);
  };
  frame(performance.now()/1000); running = requestAnimationFrame(loop);
});
