(() => {
  'use strict';
  const group = document.querySelector('.bloom-films');
  if (!group) return;
  const views = Array.from(group.querySelectorAll('[data-film-view]'));
  const controls = Array.from(group.querySelectorAll('.movie-nav a'));
  const feature = group.querySelector('#capture-view video');
  const start = group.querySelector('.capture-start');
  if (views.length !== 2 || controls.length !== 2 || !feature || !start) return;
  function show(id) {
    views.forEach(view => {
      const active = view.dataset.filmView === id;
      const player = view.querySelector('video');
      if (!active && player && !player.paused) player.pause();
      view.hidden = !active;
    });
    controls.forEach(link => {
      if (link.hash === '#' + id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }
  function openFromHash(initial) {
    const route = window.location.hash;
    if (route === '#film' || route === '#capture' || initial) {
      const reveal = route === '#film' && views[1].hidden;
      show(route === '#film' ? 'film' : 'capture');
      if (reveal && !initial) group.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  start.hidden = false;
  // Native controls remain available if enhancement never runs. A single play control covers the poster.
  for (const view of views) {
    const player = view.querySelector('video');
    const play = view.querySelector('button');
    if (!player || !play) continue;
    player.controls = false;
    play.addEventListener('click', () => {player.controls = true;}, {capture:true});
    player.addEventListener('play', () => {player.controls = true;});
    player.addEventListener('ended', () => {player.controls = false;});
  }
  feature.addEventListener('play', () => { start.hidden = true; });
  feature.addEventListener('ended', () => { start.hidden = false; });
  start.addEventListener('click', () => {
    feature.play().then(() => feature.focus({preventScroll:true}))
      .catch(() => {start.hidden = true;feature.controls = true;feature.focus({preventScroll:true});});
  });
  controls.forEach(link => link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    show(link.hash.slice(1));
    if (location.hash !== link.hash) {
      const previous = location.href;
      history.replaceState(history.state, '', link.hash);
      window.dispatchEvent(new HashChangeEvent('hashchange', {oldURL:previous,newURL:location.href}));
    }
  }));
  window.addEventListener('hashchange', () => openFromHash(false));
  openFromHash(true);
  group.dataset.ready = 'true';
})();
