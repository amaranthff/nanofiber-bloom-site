(() => {
  'use strict';
  const root = document.querySelector('.bloom-films');
  if (!root || !root.hasAttribute('data-cinema')) return;
  const doc = document;
  const films = new Map(Array.from(root.querySelectorAll('[data-film-view]'), el => [el.dataset.filmView,el]));
  const top = [...root.querySelectorAll('.movie-nav a')];
  const links = [...root.querySelectorAll('[data-cut]')];
  const langs = doc.documentElement.lang.toLowerCase().startsWith('zh');
  const fallback = langs ? '这个浏览器无法播放该版本。请切换画质或在新窗口打开影片。' : 'This version cannot play in your browser. Try a different quality or open the video in a new window.';
  const state = new Map();
  const valid = new Set(links.map(link => link.dataset.cut));
  const base = cut => cut.endsWith('-hd') ? cut.slice(0,-3) : cut;
  const atHome = () => valid.has(location.hash.slice(1)) ? location.hash.slice(1) : 'capture';
  let active = '';
  if (![...films.values()].every(view => view.querySelector('video') && view.querySelector('button'))) return;
  const mark = (el,now) => now ? el.setAttribute('aria-current','true') : el.removeAttribute('aria-current');
  function route(cut){
    if (location.hash === '#' + cut) return;
    const oldURL = location.href;
    history.replaceState(history.state,'','#'+cut);
    window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:location.href}));
  }
  function open(cut,scroll=false){
    if (!valid.has(cut)) cut = 'capture';
    const id = base(cut);
    const family = id === 'film-original' ? 'film' : id;
    films.forEach((view,key)=>{
      const data = state.get(key);
      if (key !== id && !data.video.paused) data.video.pause();
      view.hidden = key !== id;
    });
    top.forEach(a => mark(a,a.hash === '#'+family));
    links.forEach(a => mark(a,a.dataset.cut === cut));
    const data = state.get(id);
    if (data.cut !== cut) change(data,cut);
    active = cut;
    root.dataset.active = id;
    if (scroll) root.scrollIntoView({block:'start',behavior:'instant'});
  }
  function frameInView() {
    // A link near the bottom of the page may be tapped after scrolling the picture off-screen.
    // Keep a visible film still. Only correct the framing when the actual player is cropped.
    const panel = state.get(base(active));
    if (!panel) return;
    const video = panel.video;
    const rect = video.getBoundingClientRect();
    if (rect.top >= -1 && rect.bottom <= innerHeight+1) return;
    if (root.getBoundingClientRect().height + 53 <= innerHeight) {
      root.scrollIntoView({block:'start',behavior:'instant'});
    } else {
      video.scrollIntoView({block:'center',behavior:'instant'});
    }
  }
  function failed(data) {
    data.gate.hidden=true;
    data.video.controls=true;
    data.note.hidden=false;
    data.note.querySelector('span').textContent=fallback;
    data.note.querySelector('a').href=data.video.getAttribute('src');
  }
  function change(data,cut,retry=false){
    const v=data.video;
    const t=Number.isFinite(v.currentTime) && !v.ended ? v.currentTime : 0;
    const keepGoing=(!v.paused && !v.ended) || (retry && data.requested);
    const loaded= (t>0 || keepGoing);
    const speed=v.playbackRate;
    data.note.hidden=true;
    data.cut=cut;
    v.preload=loaded ? 'metadata' : 'none';
    v.src=cut.endsWith('-hd') ? v.dataset.hd : v.dataset.uhd;
    data.gate.hidden=loaded;
    v.controls=loaded;
    v.load();
    if (loaded) {
      v.playbackRate=speed;
      if (t>0) v.currentTime=t;
      if (keepGoing) v.play().catch(()=>{
        if(data.cut!==cut) return;
        v.controls=true;
        data.gate.hidden=true;
      });
    }
  }
  films.forEach((view,id)=>{
    const video=view.querySelector('video');
    const gate=view.querySelector('button');
    const note=view.querySelector('.watch-help');
    const d={video,gate,note,cut:id,requested:false};
    state.set(id,d);
    gate.hidden=false;
    video.controls=false;
    gate.addEventListener('click',()=>{
      d.requested=true;
      requestAnimationFrame(frameInView);
      gate.hidden=true;
      video.controls=true;
      video.play().then(()=>video.focus({preventScroll:true})).catch(err=>{
        if (err.name!=='AbortError') video.controls=true;
      });
    });
    video.addEventListener('play',()=>{
      if(view.hidden){video.pause();return;}
      d.requested=true;
      video.controls=true;gate.hidden=true;note.hidden=true;
    });
    video.addEventListener('pause',()=>{if(!video.error && video.readyState>0)d.requested=false;});
    video.addEventListener('ended',()=>{
      video.controls=false;
      gate.hidden=false;
      d.requested=false;
    });
    video.addEventListener('error',()=>{
      if(!video.error || video.error.code===1)return;
      if(!view.hidden && video.dataset.hd && d.cut===id){
        change(d,id+'-hd',true);
        open(d.cut);route(d.cut);
      }else failed(d);
    });
  });
  const plain = e => !e.defaultPrevented && e.button===0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;
  for (const link of [...top,...links]){
    link.addEventListener('click',event=>{
      if(!plain(event))return;
      const cut=link.dataset.cut || link.hash.slice(1);
      if (!valid.has(cut))return;
      event.preventDefault();
      const toNewPanel=base(cut)!==base(active);
      const keyboard=event.detail===0;
      open(cut);
      route(cut);
      requestAnimationFrame(frameInView);
      if(toNewPanel && link.dataset.cut && keyboard){
        const target=films.get(base(cut)).querySelector('[data-cut][aria-current="true"]');
        if(target)target.focus({preventScroll:true});
      }
    });
  }
  window.addEventListener('hashchange',()=>{
    const which=location.hash.slice(1);
    if(valid.has(which) && which!==active) open(which,true);
  });
  window.addEventListener('pageshow',event=>{
    if(event.persisted && valid.has(location.hash.slice(1))) open(atHome());
  });
  open(atHome());
  root.dataset.ready='true';
  if(valid.has(location.hash.slice(1)))requestAnimationFrame(()=>root.scrollIntoView({block:'start',behavior:'instant'}));
})();
