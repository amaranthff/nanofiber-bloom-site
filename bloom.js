/* Nanofiber Bloom. All interactions run in the visitor's browser. */
(() => {
  'use strict';
  const byId=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q));
  const one=q=>document.querySelector(q),zh=document.documentElement.lang.startsWith('zh'),tr=(en,cn)=>zh?cn:en;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const primary=byId('primary'),panel=byId('site-menu'),hamb=one('.hamb');
  const toggles=all('.expand[aria-controls]');
  function expandOnly(owner){
    for(const button of toggles){
      const expanded=owner===button;
      const group=byId(button.getAttribute('aria-controls'));
      group.hidden=!expanded;
      button.setAttribute('aria-expanded',String(expanded));
    }
  }
  for(const button of toggles){
    button.addEventListener('click',()=>{
      expandOnly(button.getAttribute('aria-expanded')==='true'?null:button);
    });
    button.addEventListener('keydown',event=>{
      if(event.key!=='ArrowDown')return;
      event.preventDefault();
      expandOnly(button);
      byId(button.getAttribute('aria-controls')).querySelector('a').focus();
    });
  }
  function closeNavigation(){
    if(panel.open)panel.close();
    hamb.setAttribute('aria-expanded','false');
  }
  hamb.addEventListener('click',()=>{
    if(panel.open)return;
    expandOnly(null);
    hamb.setAttribute('aria-expanded','true');
    panel.showModal();
    panel.scrollTop=0;
  });
  one('.drawer-close').addEventListener('click',closeNavigation);
  panel.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!event.isComposing){
      event.preventDefault();
      closeNavigation();
      hamb.focus({preventScroll:true});
    }
  });
  panel.addEventListener('close',()=>{
    if(panel.open)return;
    expandOnly(null);
    hamb.setAttribute('aria-expanded','false');
  });
  panel.addEventListener('click',e=>{
    if(e.target.closest('a')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)closeNavigation();
  });
  function preserveAnchor(){
    for(const lang of all('.lang,.desk-lang'))
    lang.setAttribute('href',lang.getAttribute('href').split('#')[0]+location.hash);
  }
  preserveAnchor();
  window.addEventListener('hashchange',preserveAnchor);
  window.addEventListener('pageshow',()=>{closeNavigation();preserveAnchor();});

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
  one('.toggle-search').addEventListener('click',()=>{closeNavigation();input.value='';displayResults();finder.showModal();input.focus();});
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
      byId('viewer-label').textContent=micro?tr('Microscope images','显微照片'):(button.closest('.drawings')||/^(?:insert|open|close)\.jpg$/.test(initial.getAttribute('src')))?tr('Concept drawing','概念示意图'):tr('Lab photograph','实验实拍');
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


  const assembly=byId('replica');
  if(assembly) {
    const mount=byId('turntable'), parent=one('#replica .parts'),shaft=one('#replica .shaft');
    const blades=all('#replica .blade'),separate=one('.explode');
    let yaw=.022, tilt=.64,viewScale=1,separation=0,grab=null,phase=null;
    const angle=t=>Math.round(t*10000)/10000;
    // Each round sheet is an upright surface around the same axis.
    // Project its horizontal radius and vertical axis separately onto the view plane.
    function draw(){
      const cs=Math.cos(tilt),sn=Math.sin(tilt),dx=312;
      const radius3D=102+separation*66;
      const high=Math.max(cs*150,radius3D*Math.abs(sn)+95);
      const low=Math.max(cs*273,radius3D*Math.abs(sn)+95);
      const scale=Math.min(viewScale,486/(low+high),296/(radius3D+95));
      const dy=254+(high-low)*scale*.5;
      const placed=[[0,shaft]],radius=102+separation*66;
      shaft.setAttribute('transform','translate('+dx+' '+dy+') scale('+scale+' '+cs*scale+')');
      blades.forEach((el,i)=>{
        const v=yaw+2*Math.PI*i/blades.length,x=Math.cos(v),z=Math.sin(v);
        placed.push([z,el]);
        let span=Math.abs(x)<.013 ? (x<0?-.013:.013) : x;
        el.setAttribute('transform','matrix('+[span*scale,z*sn*scale,0,cs*scale,dx+radius*x*scale,dy+radius*z*sn*scale].map(angle).join(' ')+')');
      });
      for(const [,node] of placed.sort((a,b)=>a[0]-b[0]))parent.append(node);
      separate.setAttribute('aria-pressed',separation>.5?'true':'false');
      separate.querySelector('span').textContent=separation>.5?tr('Reassemble','重新组装'):tr('Separate parts','拆开部件');
      one('.rotate-minus').disabled=viewScale<.78;
      one('.rotate-plus').disabled=viewScale>1.22;
    }
    function spread(to){
      cancelAnimationFrame(phase);
      if(reduced.matches||document.hidden){separation=to;draw();return;}
      const start=performance.now(),initial=separation;
      const animate=now=>{const n=Math.min(1,(now-start)/370);separation=initial+(to-initial)*(n*(2-n));draw();if(n<1)phase=requestAnimationFrame(animate)};
      phase=requestAnimationFrame(animate);
    }
    function manipulate(op){
      if(op==='turnleft'||op==='turnright')yaw+=(op==='turnleft'?-1:1)*Math.PI/7;
      if(op==='plus'||op==='minus')viewScale=Math.max(.76,Math.min(1.24,viewScale+(op==='plus'?.12:-.12)));
      if(op==='up'||op==='down')tilt=Math.max(-1.24,Math.min(1.24,tilt+(op==='up'?-.15:.15)));
      if(op==='reset'){cancelAnimationFrame(phase);yaw=.022;tilt=.64;viewScale=1;separation=0;one('.part[data-part="2"]').open=true;}
      draw();
    }
    const bindings={ArrowLeft:'turnleft',ArrowRight:'turnright',ArrowUp:'up',ArrowDown:'down','+':'plus','=':'plus','-':'minus',Home:'reset'};
    mount.addEventListener('keydown',e=>{if(bindings[e.key]){e.preventDefault();manipulate(bindings[e.key]);}});
    mount.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0)return;mount.setPointerCapture(e.pointerId);grab=[e.clientX,e.clientY,yaw,tilt];mount.classList.add('rotating');});
    mount.addEventListener('pointermove',e=>{
      if(!grab||!e.isPrimary)return;
      yaw=grab[2]+(e.clientX-grab[0])*5.4/mount.clientWidth;
      tilt=Math.min(1.24,Math.max(-1.24,grab[3]+(e.clientY-grab[1])*3/mount.clientHeight));draw();
    });
    for(const name of ['lostpointercapture','pointerup','pointercancel'])mount.addEventListener(name,()=>{grab=null;mount.classList.remove('rotating');});
    for(const button of all('.spin-tools button'))button.addEventListener('click',()=>manipulate(button.dataset.op));
    separate.addEventListener('click',()=>spread(separation>.5?0:1));
    const highlight=()=>{assembly.dataset.part=one('.partlist [open]')?.dataset.part||'all';};
    for(const detail of all('.partlist details'))detail.addEventListener('toggle',highlight);
    highlight();draw();
  }
  const ask=byId('question-form');
  if(ask){
    const body=byId('bodycopy'), topic=byId('subject'), role=byId('role'), status=byId('ask-status');
    const selected=el=>el.selectedOptions[0].textContent;
    ask.addEventListener('input',()=>{status.textContent='';body.setCustomValidity('')});
    const message=()=>{
      if(!body.value.trim())body.setCustomValidity(tr('Please write a question or suggestion.','请写下你的问题或建议。'));
      if(!ask.reportValidity())return '';
      return ['Nanofiber Bloom',selected(topic),...(role.value?[selected(role)]:[])].join(' / ')+'\n\n'+body.value.trim();
    };
    ask.addEventListener('submit',async e=>{
      e.preventDefault();
      const msg=message(); if(!msg)return;
      try{
        await navigator.clipboard.writeText(msg);
        status.textContent=tr('Copied. Paste your draft into GitHub and review it before posting.','已复制。粘贴到 GitHub，核对后再发布。');
      }catch{
        body.focus();body.select();
        status.textContent=tr('Copy the selected text manually, or save the draft as a text file.','请手动复制选中的文字，或把草稿保存为文本。');
      }
    });
    byId('save-draft').addEventListener('click',()=>{
      const msg=message(); if(!msg)return;
      const file=new Blob(['\ufeff'+msg+'\n'],{type:'text/plain;charset=utf-8'});
      const u=URL.createObjectURL(file),el=document.createElement('a');
      el.href=u;el.download='Nanofiber-Bloom-'+topic.value+'.txt';
      document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
      status.textContent=tr('Text file prepared. Your draft has not been posted.','文本文件已生成。草稿尚未发布。');
    });
  }

  const trip=byId('trip');
  if(trip){
    const mins=n=>tr(n+(n===1?' minute':' minutes'),n+' 分钟');
    const compareTime=()=>{
      const n=Number(trip.value),left=n-3;
      byId('trip-time').textContent=tr(n+' min',mins(n));
      trip.setAttribute('aria-valuetext',mins(n));
      byId('trip-out').textContent=(left>0)
        ?tr('To match your trip, you’d have '+mins(left)+' to open the packet, attach the head, lift it out and find a bin.','要和接水一样快，拆包装、装滤头、取出和找垃圾桶只剩 '+mins(left)+'。')
        :left===0?tr('Stirring would take the whole trip. Even opening the packet would put you over time.','光搅拌就用完了这三分钟。算上拆包装，就会比接水更久。')
        :tr('Stirring alone would take '+mins(-left)+' longer than your trip.','光搅拌就会比接水多花 '+mins(-left)+'。');
    }
    trip.addEventListener('input',compareTime);compareTime();
  }


  /* Two native disclosure menus on wide screens. Reuse the accessible language selector and search. */
  {
    const desk=one('.desk'),tog=all('.navtoggle');
    const showMenu=owner=>{
      for(const b of tog){
        const selected=b===owner;
        b.setAttribute('aria-expanded',String(selected));
        byId(b.getAttribute('aria-controls')).hidden=!selected;
      }
    };
    for(const b of tog){
      b.addEventListener('click',()=>showMenu(b.getAttribute('aria-expanded')==='true'?null:b));
      b.addEventListener('keydown',e=>{
        if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
        e.preventDefault();showMenu(b);
        const a=byId(b.getAttribute('aria-controls')).querySelectorAll('a');
        a[e.key==='ArrowDown'?0:a.length-1].focus();
      });
    }
    desk.addEventListener('keydown',e=>{
      const current=e.target.closest('.desk-unit');
      if(current&&e.key==='Escape'){
        e.preventDefault();showMenu(null);current.querySelector('button').focus();
      }
    });
    for(const key of ['pointerdown','focusin']){
      document.addEventListener(key,e=>{if(!e.target.closest('.desk-unit'))showMenu(null)});
    }
    one('.desk-search').addEventListener('click',()=>{showMenu(null);one('.toggle-search').click()});
    matchMedia('(max-width: 1100px)').addEventListener('change',()=>{showMenu(null);closeNavigation()});
    const start=byId('start-film');
    if(start){
      const v=one('.film video');
      v.addEventListener('play',()=>{start.hidden=true});
      v.addEventListener('ended',()=>{start.hidden=false});
      start.addEventListener('click',()=>{v.play().then(()=>v.focus({preventScroll:true})).catch(()=>{start.hidden=true;v.controls=true;v.focus({preventScroll:true})})});
    }
  }
  /* All the pieces are projected from one camera. The same scalar drives the pieces,
     the thumb, the keyboard value and the hit areas for the callouts. */
  if(byId('xp-control')){
    const xp=one('.explorer'),rail=xp.querySelector('.xp-rail'),b=byId('xp-control');
    const markers=xp.querySelector('.xp-pins'),items=all('.xp-item');
    const clamp=n=>Math.min(1,Math.max(0,n));
    let u=0,raf=null,grab=null,direction=1,goal=0;
    function paint(v){
      u=clamp(v);const pc=Math.round(u*100);
      xp.style.setProperty('--u',u.toFixed(5));
      xp.style.setProperty('--alpha',clamp((u-.72)/.24).toFixed(4));
      b.setAttribute('aria-valuenow',pc);
      b.setAttribute('aria-valuetext',pc===0?tr('Assembled','已组合'):pc===100?tr('Exploded','已拆开'):tr(pc+'% open','已拆开 '+pc+'%'));
      markers.inert=u<.88;xp.classList.toggle('separated',u>=.88);
      if(u>=.999)direction=-1;
      if(u<=.001)direction=1;
    }
    function cancel(){if(raf!==null)cancelAnimationFrame(raf);raf=null}
    function move(end){
      cancel();goal=clamp(end);
      const from=u,t0=performance.now(),ms=Math.max(260,Math.abs(goal-from)*960);
      direction=goal>from?1:-1;
      if(reduced.matches||Math.abs(goal-from)<.001){paint(goal);return}
      const tick=now=>{
        const t=clamp((now-t0)/ms);paint(from+(goal-from)*t*t*(3-2*t));
        if(t<1)raf=requestAnimationFrame(tick);else{paint(goal);raf=null}
      };
      raf=requestAnimationFrame(tick);
    }
    function toggle(){move(raf!==null?(goal>.5?0:1):(direction===1?1:0))}
    rail.addEventListener('pointerdown',e=>{
      if(grab||!e.isPrimary||e.button!==0)return;
      const box=rail.getBoundingClientRect(),inside=b.contains(e.target);
      const going=raf!==null?goal:null;
      cancel();grab={id:e.pointerId,x:e.clientX,start:u,w:box.width,left:box.left,inside,moved:false,going};
      rail.setPointerCapture(e.pointerId);b.focus({preventScroll:true});
      if(!inside)paint((e.clientX-box.left)/box.width);
    });
    rail.addEventListener('pointermove',e=>{
      const g=grab;if(!g||e.pointerId!==g.id)return;
      if(Math.abs(e.clientX-g.x)>3)g.moved=true;
      if(g.moved){
        const value=g.inside?g.start+(e.clientX-g.x)/g.w:(e.clientX-g.left)/g.w;
        direction=value>=u?1:-1;paint(value);
      }
    });
    function release(e){
      if(!grab||grab.id!==e.pointerId)return;
      const g=grab;grab=null;
      if(rail.hasPointerCapture(e.pointerId))rail.releasePointerCapture(e.pointerId);
      if(e.type==='pointerup'&&!g.moved&&g.inside){
        if(g.going!==null)move(g.going>.5?0:1);else toggle();
      }
    }
    for(const k of ['pointerup','pointercancel','lostpointercapture'])rail.addEventListener(k,release);
    b.addEventListener('click',e=>{if(e.detail===0)toggle()});
    b.addEventListener('keydown',e=>{
      const vals={ArrowRight:u+.05,ArrowUp:u+.05,ArrowLeft:u-.05,ArrowDown:u-.05,PageUp:u+.25,PageDown:u-.25,End:1,Home:0};
      if(Object.hasOwn(vals,e.key)){e.preventDefault();cancel();direction=vals[e.key]>u?1:-1;paint(vals[e.key])}
    });
    function highlight(n){
      xp.dataset.active=n;
      for(const img of xp.querySelectorAll('[data-kit]'))img.classList.toggle('selected',img.dataset.kit===n);
      for(const link of xp.querySelectorAll('[data-pin]'))link.classList.toggle('active',link.dataset.pin===n);
    }
    for(const det of items){
      det.addEventListener('toggle',()=>{
        if(det.open){
          for(const other of items)if(other!==det)other.open=false;
          highlight(det.dataset.pin);
        } else if(!items.some(t=>t.open))highlight('');
      });
      det.querySelector('summary').addEventListener('click',()=>{if(!det.open)for(const other of items)if(other!==det&&other.open)other.open=false;if(u<.99)move(1)});
    }
    for(const spot of all('.xp-pin')){
      spot.addEventListener('click',()=>{
        const item=items[Number(spot.dataset.pin)-1];
        for(const other of items)if(other!==item&&other.open)other.open=false;
        item.open=true;highlight(spot.dataset.pin);
        if(matchMedia('(max-width:760px)').matches&&item.getBoundingClientRect().bottom>innerHeight-32)
          item.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
      });
    }
    highlight('3');paint(0);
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
