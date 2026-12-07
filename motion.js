/* Motion edition: accessible, local, dependency-free animation and 3D projection. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let paused = false;
  try { paused = localStorage.getItem('eknoor-motion') === 'off'; } catch (_) {}
  const enabled = () => !paused && !reduced.matches;
  const toggle = document.createElement('button');
  toggle.className = 'motion-control'; toggle.type = 'button';
  document.body.append(toggle);
  function updateMotion() {
    root.classList.toggle('motion-off', !enabled());
    const stillMobile = document.getElementById('record-still-mobile');
    const still = document.getElementById('record-still');
    if (stillMobile && still) {
      stillMobile.media = enabled() ? 'not all' : '(max-width: 600px)';
      still.media = enabled() ? 'not all' : 'all';
    }
    toggle.textContent = enabled() ? 'Ⅱ  Pause motion' : reduced.matches ? 'Motion reduced' : '▷  Resume motion';
    toggle.setAttribute('aria-pressed', String(!enabled()));
    toggle.disabled = reduced.matches;
  }
  toggle.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('eknoor-motion', paused ? 'off' : 'on'); } catch (_) {}
    updateMotion();
    if (!enabled()) finishReveals();
    schedule();
  });
  reduced.addEventListener?.('change', () => { updateMotion(); if (!enabled()) finishReveals(); schedule(); });
  updateMotion();
  // Reveal only below the fold, and always leave content visible when JS is unavailable.
  const revealItems = [...document.querySelectorAll('.section .sec-label,.section .sec-title,.journey-copy,.portrait,.facts li,.map-wrap,.work,.step,.tk,.gh,.record .role,.awards li,.contact-title,.contact-info,.contact-form,.proj-page .eyebrow,.proj-page h1,.proj-page .proj-sum,.proj-page .flow,.proj-page h2,.proj-page .bullets,.proj-page .tech,.proj-page .links')];
  function finishReveals(){ revealItems.forEach(el => el.classList.add('revealed')); }
  const count = (el) => {
    const b=el.querySelector('b'); if(!b || !enabled() || b.dataset.counted) return;
    const m=b.textContent.match(/^(\d+)(.*)$/); if(!m) return;
    b.dataset.counted='1'; const end=Number(m[1]), suffix=m[2], start=performance.now();
    b.setAttribute('aria-label',m[0]);
    function tick(now){const t=Math.min(1,(now-start)/800); b.textContent=Math.round(end*(1-Math.pow(1-t,3)))+suffix; if(t<1 && enabled())requestAnimationFrame(tick);else b.textContent=m[0];}
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window && enabled()) {
    const observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting)return; target.classList.add('revealed'); if(target.matches('.facts li'))count(target);observer.unobserve(target);
    }),{threshold:0.08});
    revealItems.forEach((el,i)=>{
      if(el.getBoundingClientRect().top>innerHeight*.92){el.classList.add('reveal-pending');el.style.setProperty('--reveal-delay',`${i%4*45}ms`);observer.observe(el);}
    });
  }
  root.classList.add('motion-ready');
  // Pointer-following 3D tilt, only for decorative / compact blocks.
  document.querySelectorAll('.portrait,.facts li,.step,.tk,.project-art').forEach(el=>{
    el.classList.add('tilt-target');
    el.addEventListener('pointermove',e=>{
      if(!enabled()||!fine.matches||e.pointerType==='touch')return;
      const r=el.getBoundingClientRect(); if(!r.width||!r.height)return;
      const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      el.style.setProperty('--rx',`${-y*10}deg`);el.style.setProperty('--ry',`${x*10}deg`);el.classList.add('tilting');
    });
    const reset=()=>{el.classList.remove('tilting');el.style.removeProperty('--rx');el.style.removeProperty('--ry');};
    el.addEventListener('pointerleave',reset);el.addEventListener('pointercancel',reset);
  });
  // Enhance the existing ARIA tab system, including search-driven selections.
  const tabs=[...document.querySelectorAll('.wl[role="tab"]')];
  if(tabs.length){
    const index=()=>Math.max(0,tabs.findIndex(t=>t.getAttribute('aria-selected')==='true'));
    let previous=-1;
    function updateProject(){
      const i=index();if(i===previous)return;previous=i;
      const readout=document.getElementById('project-count');if(readout)readout.textContent=`${String(i+1).padStart(2,'0')} / ${String(tabs.length).padStart(2,'0')}`;
      const panel=document.getElementById(tabs[i].getAttribute('aria-controls'));
      if(panel){panel.classList.remove('project-enter');void panel.offsetWidth;panel.classList.add('project-enter');}
    }
    new MutationObserver(updateProject).observe(document.querySelector('.work-list'),{subtree:true,attributes:true,attributeFilter:['aria-selected']});
    document.getElementById('project-prev')?.addEventListener('click',()=>tabs[(index()-1+tabs.length)%tabs.length].click());
    document.getElementById('project-next')?.addEventListener('click',()=>tabs[(index()+1)%tabs.length].click());updateProject();
  }
  // Actual 3D geometry: spherical latitude/longitude mesh projected onto Canvas 2D.
  const canvas=document.getElementById('hero-object');
  const ctx=canvas?.getContext('2d');
  let frame=0,visible=true,dirty=true,last=0,ax=.27,ay=.48,drag=null,w=0,h=0;
  let palette={};
  function colors(){const s=getComputedStyle(root);palette={accent:s.getPropertyValue('--accent').trim(),secondary:s.getPropertyValue('--secondary').trim(),text:s.getPropertyValue('--text').trim()};dirty=true;}
  function schedule(){if(!ctx||frame||document.hidden||(!visible&&!dirty))return;frame=requestAnimationFrame(render);}
  function resize(){if(!ctx)return;const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);w=r.width;h=r.height;if(!w||!h)return;canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);dirty=true;schedule();}
  function point(lat,lon,r=1){return [r*Math.cos(lat)*Math.cos(lon),r*Math.sin(lat),r*Math.cos(lat)*Math.sin(lon)];}
  function project(p){let [x,y,z]=p;const c=Math.cos(ay),s=Math.sin(ay);[x,z]=[x*c-z*s,x*s+z*c];const cx=Math.cos(ax),sx=Math.sin(ax);[y,z]=[y*cx-z*sx,y*sx+z*cx];const k=3.8/(3.8-z),r=Math.min(w,h)*.29;return [w/2+x*r*k,h/2+y*r*k,z];}
  const lines=[];
  for(let j=-5;j<=5;j++){const lat=j*Math.PI/12;lines.push(Array.from({length:49},(_,i)=>point(lat,i*Math.PI/24)));}
  for(let j=0;j<16;j++){const lon=j*Math.PI/8;lines.push(Array.from({length:25},(_,i)=>point(-Math.PI/2+i*Math.PI/24,lon)));}
  const dots=Array.from({length:42},(_,i)=>{const y=1-2*(i+.5)/42;return point(Math.asin(y),i*Math.PI*(3-Math.sqrt(5)));});
  function render(now){
    frame=0;if(!ctx||!w||!h)return;
    const auto=enabled()&&visible&&!drag&&!document.hidden;
    if(auto){ay+=Math.min(now-(last||now),40)*.00035;ax+=Math.sin(now*.0006)*.00055;dirty=true;}
    last=now;if(dirty){
      ctx.clearRect(0,0,w,h);ctx.lineWidth=.85;
      for(const line of lines){const p=line.map(project);for(let i=1;i<p.length;i++){const depth=(p[i][2]+p[i-1][2])/2;ctx.globalAlpha=depth>0?.22+depth*.45:.10;ctx.strokeStyle=palette.accent;ctx.beginPath();ctx.moveTo(p[i-1][0],p[i-1][1]);ctx.lineTo(p[i][0],p[i][1]);ctx.stroke();}}
      // Two independent, tilted orbital paths around the mesh.
      for(let ring=0;ring<2;ring++){ctx.beginPath();ctx.strokeStyle=ring?palette.secondary:palette.accent;ctx.globalAlpha=.58;ctx.lineWidth=1;for(let i=0;i<=96;i++){const a=i*Math.PI/48,r=1.37;const p=project([r*Math.cos(a),r*Math.sin(a)*Math.sin(ring?-.85:.85),r*Math.sin(a)*Math.cos(ring?-.85:.85)]);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}ctx.stroke();}
      for(const p of dots.map(project).sort((a,b)=>a[2]-b[2])){ctx.globalAlpha=p[2]>0?.9:.18;ctx.fillStyle=p[2]>.5?palette.text:palette.accent;ctx.beginPath();ctx.arc(p[0],p[1],p[2]>0?2.1:1.2,0,Math.PI*2);ctx.fill();}
      ctx.globalAlpha=1;dirty=false;
    }
    if(auto)schedule();
  }
  function change(dx,dy){ay+=dx;ax=Math.max(-1.45,Math.min(1.45,ax+dy));dirty=true;schedule();}
  if(ctx){
    colors();resize();
    new MutationObserver(()=>{colors();schedule();}).observe(root,{attributes:true,attributeFilter:['data-theme']});
    if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas);else addEventListener('resize',resize);
    if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible){dirty=true;schedule();}},{threshold:0}).observe(canvas);
    canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;change((e.clientX-drag.x)*.009,(e.clientY-drag.y)*.009);drag.x=e.clientX;drag.y=e.clientY;});
    function release(e){if(drag?.id===e.pointerId){drag=null;schedule();}}
    ['pointerup','pointercancel','lostpointercapture'].forEach(n=>canvas.addEventListener(n,release));
    canvas.addEventListener('keydown',e=>{const d={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.16],ArrowDown:[0,.16]}[e.key];if(d){e.preventDefault();change(...d);}});
    document.getElementById('object-reset')?.addEventListener('click',()=>{ax=.27;ay=.48;dirty=true;schedule();});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=0;dirty=true;schedule();}});
  }
})();
