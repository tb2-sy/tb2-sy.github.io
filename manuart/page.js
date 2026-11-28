'use strict';
const messageOrigin = location.protocol === 'file:' ? '*' : location.origin;
const $ = id => document.getElementById(id);
const hero = $('manuart-hero');
const frame = $('hero-viewer');
let step = 0, playing = false, structure = null;
function send(command, value) { frame.contentWindow?.postMessage({source:'manuart-page',command,value},messageOrigin); }
function setPlaying(value) {
 playing = value;
 if (value) $('result-live').classList.add('is-live');
 $('result-live').classList.toggle('is-playing', value);
 send('playing', playing);
 for (const id of ['arrival-play','motion-play']) {
  const icon = id === 'arrival-play' ? $(id).querySelector('.arrival-play-icon') : $(id);
  icon.textContent = playing ? 'Ⅱ' : '▶';
  $(id).setAttribute('aria-pressed', String(playing));
  $(id).setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' articulation');
 }
}
frame.addEventListener('load',()=>{ $('arrival-play').disabled=true;$('motion-play').disabled=true;send('ready'); });
function moveFrame(target) {
 if (frame.parentElement === target) return;
 if (target.moveBefore) target.moveBefore(frame, null); else target.append(frame);
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = n => Math.max(0, Math.min(1, n));
const range = (t, a, b) => clamp((t - a) / (b - a));
let progress = 0, transition = 0, codeLines = [], codeFocus = null;
function highlightJSON(line) {
 const fragment = document.createDocumentFragment();
 const tokens = /("(?:[^"\\]|\\.)*"\s*:?)|(-?\d+(?:\.\d+)?)/g;
 let cursor = 0;
 for (const match of line.matchAll(tokens)) {
  fragment.append(document.createTextNode(line.slice(cursor, match.index)));
  const span = document.createElement('span');
  span.className = match[1] ? (match[0].endsWith(':') ? 'tok-api' : 'tok-str') : 'tok-num';
  span.textContent = match[0];fragment.append(span);cursor = match.index + match[0].length;
 }
 fragment.append(document.createTextNode(line.slice(cursor)));
 return fragment;
}
function renderCode() {
 if (!structure || codeLines.length) return;
 const j = structure.joints[0];
 const lines = [
  '{',
  '  "asset": "Folding stool",',
  `  "parts": ${structure.n_parts},`,
  `  "moving_joints": ${structure.n_dof},`,
  `  "root": ${JSON.stringify(structure.root)},`,
  '',
  '  "example_joint": {',
  `    "name": ${JSON.stringify(j.name)},`,
  `    "type": ${JSON.stringify(j.type)},`,
  `    "parent": ${JSON.stringify(j.parent)},`,
  `    "child": ${JSON.stringify(j.child)},`,
  `    "origin": [${j.xyz.join(', ')}],`,
  `    "axis": [${j.axis.join(', ')}],`,
  `    "limits": [${j.limit.join(', ')}]`,
  '  }',
  '}'
 ];
 codeLines = lines.map((text,index)=>{
  const line = document.createElement('span');line.className='ln';line.dataset.line=String(index+1);
  line.append(highlightJSON(text || ' '));return line;
 });
 $('structure-code').replaceChildren(...codeLines);
 codeFocus = null;updateCode(progress);
}
function updateCode(t) {
 const count = Math.round(range(t,.07,.26)*codeLines.length);
 codeLines.forEach((line,index)=>{
  const show=index<count;
  if(show&&!line.classList.contains('is-typed')) line.style.transitionDelay=reducedMotion?'0ms':`${Math.min(index*25,300)}ms`;
  if(!show) line.style.transitionDelay='0ms';
  line.classList.toggle('is-typed',show);
 });
 const active = step===1 ? [2,5] : step===2 ? [7,14] : null;
 codeLines.forEach((line,index)=>line.classList.toggle('is-active',Boolean(active&&index+1>=active[0]&&index+1<=active[1])));
 const focus = active?.join('-');
 if(focus!==codeFocus&&codeLines.length) {
  codeFocus=focus;
  const first=active?codeLines[active[0]-1]:null;
  const scroller=$('structure-code').parentElement;
  const offset=first?Math.min(0,scroller.clientHeight/2-(first.offsetTop+(active[1]-active[0]+1)*(first.offsetHeight||20)/2)):0;
  hero.style.setProperty('--code-scroll',`${offset}px`);
 }
}
const beats = [null,
 {label:'01 / STRUCTURE',title:'A connected structure behind the shape.',text:'The model contains 26 parts and seven moving joints. The highlighted fields describe this folding stool.'},
 {label:'02 / GEOMETRY',title:'From the reference to articulated geometry.',text:'The generated parts come into view. The highlighted joint connects the left support to the seat.'},
 {label:'03 / MOTION',title:'Now the object moves.',text:'Play or scrub the articulation. Drag to rotate the model, or open the full viewer to control each joint.'}
];
function applyProgress(t) {
 progress=t;
 const vars={
  '--mast-open':1-range(t,.02,.1),
  '--result-open':1-range(t,0,.04),
  '--code-opacity':Math.min(range(t,.07,.16),1-range(t,.95,.99)),
  '--photo-opacity':1-range(t,.48,.68),
  '--photo-zoom':t,
  '--canvas-opacity':range(t,.40,.48),
  '--lede-opacity':step===0?1:0,
  '--beat-opacity':step===0?0:1,
  '--caption-opacity':1-range(t,.4,.56),
  '--sim-opacity':range(t,.96,1)
 };
 Object.entries(vars).forEach(([key,value])=>hero.style.setProperty(key,String(value)));
 hero.classList.toggle('is-arrival',t<.03);
 hero.classList.toggle('is-interactive',step===3&&t>.96);
 moveFrame(t>.4 ? $('scene-live') : $('result-live'));
 $('scene-live').style.pointerEvents=t>.96?'auto':'none';
 updateCode(t);
}
function setStep(value) {
 step=Math.max(0,Math.min(3,value));
 if(step===0) $('hero-beat').replaceChildren();
 else {
  const beat=beats[step];
  const eyebrow=Object.assign(document.createElement('div'),{className:'vda-eyebrow',textContent:beat.label});
  const heading=Object.assign(document.createElement('h2'),{textContent:beat.title});
  const description=Object.assign(document.createElement('p'),{textContent:beat.text});
  $('hero-beat').replaceChildren(eyebrow,heading,description);
 }
 $('step-back').disabled=step===0;
 $('step-next').disabled=step===3;
 $('next-label').textContent=['Explore the structure','See the geometry','Play the articulation','Exploration complete'][step];
 document.querySelectorAll('[data-step]').forEach(button=>{
  const selected=Number(button.dataset.step)===step;
  button.classList.toggle('is-on',selected);button.setAttribute('aria-pressed',String(selected));
  if(selected)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
 });
 cancelAnimationFrame(transition);
 send('playing',false);
 if(step===2)send('phase',0);
 const from=progress,to=[0,.3,.7,1][step],start=performance.now();
 const duration=reducedMotion||from===to?0:900;
 hero.classList.toggle('is-transitioning',duration>0);
 function tick(now) {
  const fraction=duration?clamp((now-start)/duration):1;
  applyProgress(from+(to-from)*(1-Math.pow(1-fraction,3)));
  if(fraction<1)transition=requestAnimationFrame(tick);
  else {
   applyProgress(to);hero.classList.remove('is-transitioning');
   send('playing',(step===0||step===3)&&playing);
  }
 }
 tick(start);
}
$('step-back').addEventListener('click',()=>setStep(step-1));
$('step-next').addEventListener('click',()=>setStep(step+1));
document.querySelectorAll('[data-step]').forEach(button=>button.addEventListener('click',()=>setStep(Number(button.dataset.step))));
for (const id of ['arrival-play','motion-play']) $(id).addEventListener('click',()=>setPlaying(!playing));
$('motion-scrub').addEventListener('input',event=>{setPlaying(false);send('phase',Number(event.target.value)/1000);$('motion-clock').textContent=Math.round(Number(event.target.value)/10)+'%';});
window.addEventListener('message',event=>{
 if(event.origin!==(location.protocol==='file:'?'null':location.origin) || event.source!==frame.contentWindow || event.data?.source!=='manuart-viewer') return;
 if(event.data.type==='ready') { $('arrival-play').disabled=false;$('motion-play').disabled=false; if(step===2)send('phase',0);send('playing',(step===0||step===3)&&playing); }
 if(event.data.type==='phase') {
  $('motion-scrub').value=String(Math.round(event.data.value*1000));
  $('motion-clock').textContent=Math.round(event.data.value*100)+'%';
 }
});
loadLocalData('assets/hero-structure.json').then(data=>{structure=data;renderCode();}).catch(()=>{$('structure-code').textContent='Asset metadata could not be loaded. Use the full model viewer to inspect the structure.';});
// Use a single-card layout on narrow screens while retaining a route
// to the live generated asset through the exploration steps.
setStep(0);setPlaying(playing);

// The real-world footage remains paused until the visitor requests playback.
const physicalVideo = $('physical-video');
const physicalPlay = $('physical-play');
physicalPlay.addEventListener('click', () => {
 physicalVideo.play().catch(() => { physicalPlay.hidden = false; });
});
physicalVideo.addEventListener('play', () => { physicalPlay.hidden = true; });
physicalVideo.addEventListener('pause', () => { physicalPlay.hidden = false; });
physicalVideo.addEventListener('ended', () => { physicalPlay.hidden = false; });

// Muted native turntables loop only while their cards are visible.
const galleryVideos = [...document.querySelectorAll('.gallery-turntable')];
const visibleGalleryVideos = new Set();
function syncGalleryPlayback() {
 for (const video of galleryVideos) {
  if (document.hidden || !visibleGalleryVideos.has(video)) {
   video.pause();
   continue;
  }
  if (!video.getAttribute('src')) {
   video.src = video.dataset.src;
   video.muted = true;
  }
  video.play().catch(() => { /* Keep the poster if the browser blocks autoplay. */ });
 }
}
const galleryVisibility = new IntersectionObserver(entries => {
 for (const entry of entries) {
  if (entry.isIntersecting) visibleGalleryVideos.add(entry.target);
  else visibleGalleryVideos.delete(entry.target);
 }
 syncGalleryPlayback();
}, {threshold: 0.05});
for (const video of galleryVideos) galleryVisibility.observe(video);
document.addEventListener('visibilitychange', syncGalleryPlayback);

// One inline scene sits above the previews; clicking selects a case in place.
const interactiveViewer = $('interactive-viewer');
const galleryLinks = [...document.querySelectorAll('.paper-gallery__link')];
let selectedGalleryCase = null;
function openInteractiveCase(card, trigger) {
 if (selectedGalleryCase === card.dataset.case) return;
 selectedGalleryCase = card.dataset.case;
 $('viewer-title').textContent = card.dataset.title;
 $('viewer-stats').textContent = card.dataset.stats;
 for (const link of galleryLinks) {
  if (link === trigger) link.setAttribute('aria-current', 'true');
  else link.removeAttribute('aria-current');
 }
 const detail = document.createElement('iframe');
 detail.src = `viewer.html?detail=1&inline=1&v=57${card.dataset.gallery === 'paper' ? '&gallery=1' : ''}#${encodeURIComponent(card.dataset.case)}`;
 detail.title = `Interactive ${card.dataset.title}: geometry and joint controls`;
 detail.allow = 'fullscreen';
 $('viewer-container').replaceChildren(detail);
}
window.addEventListener('message', event => {
 const detail = $('viewer-container').querySelector('iframe');
 if (event.origin !== (location.protocol==='file:'?'null':location.origin) || event.source !== detail?.contentWindow || event.data?.source !== 'manuart-inline-viewer') return;
 const height = event.data.height;
 if (Number.isFinite(height) && height >= 300 && height <= 2400) detail.style.height = `${Math.ceil(height)}px`;
});
for (const link of galleryLinks) {
 link.setAttribute('aria-controls', 'interactive-viewer');
 link.addEventListener('click', event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const card = document.getElementById(link.hash.slice(1));
  if (!card) return;
  event.preventDefault();
  openInteractiveCase(card, link);
  interactiveViewer.scrollIntoView({behavior:reducedMotion ? 'instant' : 'smooth', block:'start'});
 });
}
function openLinkedCase() {
 const card = document.getElementById(location.hash.slice(1));
 if (!card?.matches('.manu-gallery-card')) return;
 const trigger = galleryLinks.find(link => link.hash === location.hash);
 if (trigger) {
  openInteractiveCase(card, trigger);
  interactiveViewer.scrollIntoView({behavior:'instant', block:'start'});
 }
}
window.addEventListener('hashchange', openLinkedCase);
openLinkedCase();
// Reserve the space immediately, but defer loading 3D until the section is near.
const inlineVisibility = new IntersectionObserver(entries => {
 if (!entries.some(entry => entry.isIntersecting)) return;
 if (!selectedGalleryCase) {
  const trigger = galleryLinks.find(link => link.hash === '#interactive-laptop-stand');
  openInteractiveCase(document.getElementById(trigger.hash.slice(1)), trigger);
 }
 inlineVisibility.disconnect();
}, {rootMargin:'300px'});
inlineVisibility.observe(interactiveViewer);

// Captions use a local script and Blob URL to avoid file-origin track restrictions.
const localTrack = document.querySelector('track[data-local-src]');
if (localTrack) loadLocalData(localTrack.dataset.localSrc).then(text => {
  const url = URL.createObjectURL(new Blob([text], {type:'text/vtt'}));
  localTrack.src = url;
  window.addEventListener('pagehide', () => URL.revokeObjectURL(url), {once:true});
}).catch(error => console.error(error));
