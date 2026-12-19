/* Nanofiber Bloom. All interactions run in the visitor's browser. */
(() => {
  'use strict';
  const byId=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q));
  const one=q=>document.querySelector(q),zh=document.documentElement.lang.startsWith('zh'),tr=(en,cn)=>zh?cn:en;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const phone=matchMedia('(max-width:61.9rem)');
  const primary=byId('primary'),hamb=one('.hamb'),units=all('.navunit');
  let closeTimer;
  const expand=(u,open)=>{
    u.querySelector('.drop').hidden=!open;
    u.querySelector('.expand').setAttribute('aria-expanded',String(open));
  };
  function openMenu(u) {clearTimeout(closeTimer);units.forEach(v=>expand(v,u===v));}
  function mobile(open){primary.classList.toggle('flat',open);hamb.setAttribute('aria-expanded',String(open));openMenu(null);}
  for(const u of units){
    u.querySelector('.expand').addEventListener('click',()=>openMenu(u.querySelector('.drop').hidden?u:null));
    u.addEventListener('pointerenter',e=>{if(!phone.matches&&e.pointerType==='mouse'){clearTimeout(closeTimer); closeTimer=setTimeout(()=>openMenu(u),180);}});
    u.addEventListener('pointerleave',()=>{if(!phone.matches){clearTimeout(closeTimer);closeTimer=setTimeout(()=>openMenu(null),180);}});
    u.addEventListener('focusout',e=>{if(e.relatedTarget&&!u.contains(e.relatedTarget))expand(u,false);});
    u.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&!e.target.closest('.drop')){e.preventDefault();openMenu(u);u.querySelector('.drop a').focus();}});
  }
  hamb.addEventListener('click',()=>mobile(!primary.classList.contains('flat')));
  primary.addEventListener('click',e=>{if(e.target.closest('a'))mobile(false);});
  document.addEventListener('click',e=>{if(!byId('mast').contains(e.target))mobile(false);});
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    const u=units.find(u=>!u.querySelector('.drop').hidden);
    if(u){openMenu(null);u.querySelector('.expand').focus();}
    else if(primary.classList.contains('flat')){mobile(false);hamb.focus();}
  });
  phone.addEventListener('change',()=>mobile(false));
  function preserveAnchor(){const l=one('.lang');l.setAttribute('href',l.getAttribute('href').split('#')[0]+location.hash);}
  preserveAnchor();window.addEventListener('hashchange',preserveAnchor);

  const norm=v=>v.toLowerCase().replace(/[’'?!？。]/g,'').trim();
  const keys=JSON.parse(byId('data').textContent);
  const finder=byId('finder'),input=byId('lookup'),result=byId('matches');
  function displayResults(){
    const v=norm(input.value), words=v.split(/\s+/).filter(w=>!['is','the','what','does','do','a','are','how','i'].includes(w));
    const found=v?keys.filter(([label,dest])=>{const txt=norm(label+' '+dest.split('.')[0]);return txt.includes(v)||(words.length>0&&words.every(w=>txt.includes(w)));}):keys.filter(([,dest])=>dest.includes('answers')).slice(1,6);
    result.replaceChildren();
    for(const [label,link] of found){
      const a=document.createElement('a');a.textContent=label;a.setAttribute('href',link);result.append(a);
    }
    byId('match-title').textContent=!v?tr('Popular questions','常见问题'):found.length?tr(found.length+' result'+(found.length>1?'s':''),'找到 '+found.length+' 项'):tr('No results. Search for “wand”, “test” or “bottle”.','暂无匹配项。试试“滤棒”、“实验”或“瓶”。');
  }
  one('.toggle-search').addEventListener('click',()=>{mobile(false);input.value='';displayResults();finder.showModal();input.focus();});
  one('.hide-search').addEventListener('click',()=>finder.close());
  input.addEventListener('input',displayResults);
  result.addEventListener('click',e=>{if(e.target.closest('a')){finder.close();if(byId('filterfaq')){byId('filterfaq').value='';byId('filterfaq').dispatchEvent(new Event('input'));}}});
  finder.querySelector('form').addEventListener('submit',e=>{e.preventDefault();result.querySelector('a')?.click();});
  for(const dialog of all('dialog'))dialog.addEventListener('click',e=>{if(dialog===e.target)dialog.close();});
  const f=byId('filterfaq');
  if(f){
    function openQuestion(){
      const id=location.hash.slice(1),q=byId(id);
      if(q&&q.matches('.questions details')){q.hidden=false;q.open=true;q.scrollIntoView({behavior:'instant',block:'start'});}
    }
    f.addEventListener('input',()=>{
      const qs=all('.questions details');
      for(const q of qs)q.hidden=!norm(q.textContent).includes(norm(f.value));
      const n=qs.filter(q=>!q.hidden).length;byId('faq-empty').hidden=n>0;byId('faq-count').textContent=f.value&&n?tr(n+' result'+(n===1?'':'s'),'找到 '+n+' 项'):'';
    });
    const opts=all('.fit-choice button');
    for(const o of opts)o.addEventListener('click',()=>{opts.forEach(b=>b.setAttribute('aria-pressed',String(b===o)));byId('fit-reply').textContent=o.dataset.reply;});
    window.addEventListener('hashchange',openQuestion);window.addEventListener('load',openQuestion);
    result.addEventListener('click',()=>setTimeout(openQuestion,50));
  }

  const align=byId('align');
  if(align){
    align.addEventListener('click',()=>{
      const joined=byId('drawing').classList.toggle('joined');
      align.setAttribute('aria-pressed',String(joined));
      align.querySelector('span').textContent=joined?tr('Separate the circles','分开两个圆'):tr('Overlay the circles','叠放两个圆');
      byId('fitmsg').textContent=joined?
        tr('The disc is about 2.18 times as wide as this opening.','这片滤片的直径约为示例瓶口内径的 2.18 倍。'):
        tr('Same scale. Other bottles may have different openings.','按同一比例绘制。不同水瓶的瓶口大小可能不同。');
    });
  }
  function choices(selector,fn){
    const buttons=all(selector);
    buttons.forEach((b,i)=>{
      b.addEventListener('click',()=>{
        buttons.forEach((q,j)=>q.setAttribute('aria-pressed',String(i===j)));
        fn(b,i);
      });
      b.addEventListener('keydown',e=>{
        if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.key))return;
        e.preventDefault();
        const inc=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
        const next=buttons[(i+inc+buttons.length)%buttons.length];
        next.focus({preventScroll:true}); next.click();
      });
    });
  }
  choices('.choose',(button,i)=>{
    for(const cls of ['.prototype','.build-copy'])all(cls).forEach((e,j)=>e.hidden=j!==i);
  });
  choices('.topic',(button,i)=>{
    const n=button.dataset.num,leaf=byId('leaf'),open=one('.paperlink'),read=one('.readpaper');
    leaf.src='paper'+(zh?'-zh':'')+'-'+n+'.jpg';
    leaf.alt=button.querySelector('span').textContent;
    open.href=read.href=read.getAttribute('href').split('#')[0]+'#page='+n;
    open.setAttribute('aria-label',button.dataset.label);
    read.querySelector('span').textContent=button.dataset.label;
  });
  if(byId('frequency')){
    const freq=byId('frequency');
    function calc(){
      const n=Number(freq.value);
      byId('weekly').textContent=n;
      byId('annual').textContent=n*52;
      byId('math').textContent=n+' × 52 = '+(n*52);
      freq.setAttribute('aria-valuetext',tr(n+' bottle'+(n===1?'':'s')+' per week','每周 '+n+' 瓶'));
      one('.calendar').style.setProperty('--uses',String(n));
      const sum=(n*52000).toLocaleString('en-US');
      byId('aggregate').textContent=tr('For 1,000 people, that would be '+sum+' heads and as many wrappers each year.','按 1,000 人算，一年要用掉 '+sum+' 个滤头和同样多的包装。');
    }
    freq.addEventListener('input',calc);calc();
  }


  const viewer=byId('viewer');
  if(viewer){
    const image=byId('photo'),frame=byId('image-window'),choices=byId('micro-choices');
    function view(i){
      [...choices.children].forEach((o,j)=>o.setAttribute('aria-pressed',String(i===j)));
      frame.className=['all-views','sample','control'][i];
      const names=tr(['Stirred samples at left, untreated control at right.','Stirred samples, before and after.','Untreated water, before and after.'],['左侧是实验组，右侧是未处理对照组。','实验组搅拌前后的对比。','未处理对照组前后的对比。']);
      byId('photo-caption').textContent=image.alt=names[i]+tr(' White scale bars measure 10 μm.','白色标尺为 10 微米。');
    }
    [...choices.children].forEach((o,j)=>o.addEventListener('click',()=>view(j)));
    for(const button of all('.zoom'))button.addEventListener('click',()=>{
      const initial=button.querySelector('img');image.src=initial.currentSrc||initial.src;
      const micro=!!button.closest('.micro');
      byId('viewer-label').textContent=micro?tr('Microscope images','显微照片'):button.closest('.drawings')?tr('Concept drawing','概念示意图'):tr('Lab photograph','实验实拍');
      choices.hidden=!micro;
      frame.querySelector('.compare-photo')?.remove();
      image.hidden=micro;
      if(micro){
        const board=button.querySelector('.compare-photo').cloneNode(true);
        for(const im of board.querySelectorAll('img'))im.alt='';
        frame.append(board);
        view(0);
      }else{frame.className='';byId('photo-caption').textContent=image.alt=initial.alt;}
      viewer.showModal();
    });
    viewer.querySelector('.close').addEventListener('click',()=>viewer.close());
  }

  if(byId("mech")){
  // Two radial tiers. Keep the folded tips within the 52-unit neck until
  // the whole head has passed through it, in either direction.
  const slider = byId('slider'), play = byId('play');
  const steps = all('.step');
  const phaseNames = tr(['Insert','Open and stir','Fold closed','Lift out'],['放入','搅拌','收拢','取出']);
  const clamp = n => Math.min(1,Math.max(0,n));
  const ease = n => {const u=clamp(n);return u*u*(3-2*u);};
  const svgNode = name => document.createElementNS('http://www.w3.org/2000/svg', name);
  const tiers = [byId('tier1'), byId('tier2')].map((container,tier) => {
    const blades = Array.from({length:10},(_,i) => {
      const petal=svgNode('path');
      petal.setAttribute('fill','url(#veil)');
      petal.setAttribute('stroke','#508cc0');
      petal.setAttribute('stroke-width','1.2');
      const vein=svgNode('path');
      vein.setAttribute('stroke','#9fc8e6');
      vein.setAttribute('fill','none');
      const g=svgNode('g'); g.append(petal, vein); container.append(g);
      return {g,petal,vein,angle:(i+tier*.45)*Math.PI/5};
    });
    return ({spread,spin}) => {
      const r=12+57*spread, drop=64-33*spread;
      for(const blade of blades){
        const t=blade.angle+spin;
        const z = Math.sin(t), x = Math.cos(t);
        const midX = r * x, midY = drop + 16*z*spread;
        const w=(5+11*spread)*(.42+.58*Math.abs(z));
        const bend= r*x*.49, v=drop*.72+z*spread*7.5;
        const root=6*x;
        blade.z=z;
        blade.petal.setAttribute('d','M '+root+' 0 Q '+(bend-w*1.55)+' '+(v-w/5)+' '+midX+' '+midY+' Q '+(bend+w*1.55)+' '+(v+w*.32)+' '+root+' 0 Z');
        blade.vein.setAttribute('d','M '+root+' 1 Q '+bend+' '+v+' '+midX+' '+midY);
        blade.g.setAttribute('opacity',(.86+.14*z).toFixed(2));
      }
      blades.sort((a,b)=>a.z-b.z).forEach((b,i)=>{
        if(container.children[i] !== b.g) container.insertBefore(b.g,container.children[i]);
      });
    };
  });
  const phoneDescriptions=steps.map(b=>b.querySelector('.instruction').textContent.trim());
  let t=200, lastPhase=-1, frame;
  function draw(value) {
    t=Math.max(0, Math.min(400,value));
    const phase = Math.max(0,Math.ceil(t/100)-1);
    const depth=ease(t/90)-ease((t-310)/90);
    const spread=ease((t-102)/34)-ease((t-216)/71);
    const spin=clamp((t-137)/76)*Math.PI*2;
    byId('wand').setAttribute('transform','translate(0,'+(-278*(1-depth))+')');
    byId('collars').setAttribute('transform','translate(0,'+(12*(1-spread))+')');
    for(const update of tiers) update({spread,spin});
    const text=byId('leader-text'), tip=byId('leader-tip');
    const x=234+47*spread, y=329+14*spread-278*(1-depth);
    const lineY=y>120 ? y-23 : y+46;
    byId('leader-path').setAttribute('d','M '+x+' '+y+' H 314 L 343 '+lineY+' H420');
    tip.setAttribute('cx',x);tip.setAttribute('cy',y);
    text.setAttribute('y',lineY-9);
    text.textContent=spread>.38 ? tr('Petals','滤片') : tr('Folded head','收拢后');
    slider.value=String(Math.round(t));
    slider.style.setProperty('--value',t/4+'%');
    if(lastPhase!==phase){
      steps.forEach((b,i)=>b.setAttribute('aria-pressed',String(phase===i)));
      slider.setAttribute('aria-valuetext',(phase+1)+' / 4. '+phaseNames[phase]);
      byId('step-readout').textContent=(phase+1)+' / 4';
      document.querySelector('.phone-caption').textContent=phoneDescriptions[phase];
      lastPhase=phase;
    }
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame=undefined;
    play.classList.remove('running');
    play.setAttribute('aria-label',t===400?tr('Replay animation','重播演示'):tr('Play animation','播放演示'));
  }
  function animate(end,seconds) {
    pause();
    const from=t;
    if(from===end) return;
    play.classList.add('running');play.setAttribute('aria-label',tr('Pause animation','暂停演示'));
    let start;
    const tick = time => {
      start ??= time;
      const part=clamp((time-start)/(seconds*1000));
      draw(from+(end-from)*part);
      if(part<1) frame=requestAnimationFrame(tick);
      else pause();
    };
    frame=requestAnimationFrame(tick);
  }
  let untouched=true, reveal;
  function playAll() {
    if(t>=400 || untouched) draw(0);
    untouched=false;
    animate(400,(400-t)*.028);
  }
  play.addEventListener('click',()=>{if(frame!==undefined) pause();else playAll();});
  slider.addEventListener('input',()=>{untouched=false;draw(Number(slider.value));pause();});
  steps.forEach(button=>button.addEventListener('click',()=>{
    untouched=false;
    const goTo=Number(button.dataset.t);
    if(reduced.matches){draw(goTo);pause();}
    else animate(goTo,Math.max(.65,Math.abs(goTo-t)*.009));
  }));
  byId('watch').addEventListener('click',()=>{
    reveal?.disconnect();
    untouched=false;draw(reduced.matches ? 100 : 0);pause();
    if(!reduced.matches){
      reveal=new IntersectionObserver(([entry])=>{
        if(!entry.isIntersecting || entry.intersectionRatio<.62) return;
        reveal.disconnect();
        if(t===0 && frame===undefined) playAll();
      },{threshold:.62});
      reveal.observe(byId('mech'));
    }
  });
  new IntersectionObserver(([e]) => {if(!e.isIntersecting)pause();}).observe(byId('mech'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  reduced.addEventListener('change',pause);
  draw(200);
  }
})();
