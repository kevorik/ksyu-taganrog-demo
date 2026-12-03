(() => {
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const travel = () => motion.matches ? 'instant' : 'smooth';
  const normalClick = event => !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0;
  const photos = JSON.parse(one('#photo-data').textContent);

  const mast = one('.mast');
  const menu = one('.menu');
  const hero = one('.hero');
  const move = one('.hero-move');
  const menuSummary = one('summary', menu);
  let scheduled = false;
  function scrollEffects() {
    scheduled = false;
    mast.classList.toggle('solid', scrollY > 26);
    if (!motion.matches && scrollY <= hero.offsetHeight + 50) {
      move.style.setProperty('--pan', Math.round(Math.max(scrollY, 0) * .14) + 'px');
    }
  }
  function requestEffects() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(scrollEffects);
    }
  }
  addEventListener('scroll', requestEffects, { passive: true });
  motion.addEventListener('change', requestEffects);
  scrollEffects();
  const reactToMouse = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  function lookAt(event) {
    const bounds = hero.getBoundingClientRect();
    move.style.setProperty('--look-x', ((event.clientX - bounds.left) / bounds.width * 2 - 1) * 5 + 'px');
    move.style.setProperty('--look-y', ((event.clientY - bounds.top) / bounds.height * 2 - 1) * 3 + 'px');
  }
  function centerCover() {
    move.style.removeProperty('--look-x');
    move.style.removeProperty('--look-y');
  }
  function activateLook() {
    hero.removeEventListener('pointermove', lookAt);
    if (reactToMouse.matches) hero.addEventListener('pointermove', lookAt, { passive: true });
    else centerCover();
  }
  activateLook();
  reactToMouse.addEventListener('change', activateLook);
  hero.addEventListener('pointerleave', centerCover);
  document.addEventListener('click', event => {
    if (menu.open && (!menu.contains(event.target) || event.target.closest('a'))) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menuSummary.focus();
    }
  });
  menu.addEventListener('toggle', () => menuSummary.setAttribute('aria-label', menu.open ? 'Закрыть меню' : 'Открыть меню'));
  matchMedia('(min-width: 801px)').addEventListener('change', event => { if (event.matches) menu.open = false; });
  if ('IntersectionObserver' in window) {
    const links = all('.desktop-nav a');
    const sectionObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const link = links.find(a => a.hash === '#' + entry.target.id);
        if (entry.isIntersecting) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }, { rootMargin: '-15% 0px -68%' });
    for (const link of links) sectionObserver.observe(one(link.hash));
    const albumObserver = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        one('.album').classList.add('in-view');
        albumObserver.disconnect();
      }
    }, { threshold: .12 });
    albumObserver.observe(one('.album'));
  }

  const collections = all('[data-collection]');
  const groups = all('.album-group');
  const railButtons = all('[data-rail]');
  let albumKey = 'hair';
  const activeStrip = () => one('.filmstrip', groups.find(group => group.dataset.group === albumKey));
  function updateArrows() {
    const strip = activeStrip();
    railButtons[0].disabled = strip.scrollLeft < 3;
    railButtons[1].disabled = strip.scrollWidth - strip.clientWidth - strip.scrollLeft < 3;
  }
  function chooseCollection(key) {
    albumKey = key;
    for (const item of collections) item.setAttribute('aria-pressed', String(item.dataset.collection === key));
    for (const group of groups) group.hidden = group.dataset.group !== key;
    updateArrows();
  }
  for (const item of collections) item.addEventListener('click', () => chooseCollection(item.dataset.collection));
  for (const strip of all('.filmstrip')) strip.addEventListener('scroll', updateArrows, { passive: true });
  for (const button of railButtons) button.addEventListener('click', () => {
    const strip = activeStrip();
    const current = strip.scrollLeft;
    const left = strip.getBoundingClientRect().left;
    const positions = [...strip.children].map(card => current + card.getBoundingClientRect().left - left);
    const forward = button.dataset.rail === '1';
    const next = forward ? positions.find(x => x > current + 3) : positions.reverse().find(x => x < current - 3);
    strip.scrollTo({ left: next ?? (forward ? strip.scrollWidth : 0), behavior: travel() });
  });
  addEventListener('resize', updateArrows, { passive: true });
  chooseCollection(albumKey);

  const category = one('#category');
  const master = one('#master');
  const search = one('#search');
  const more = one('#more-prices');
  const empty = one('#empty');
  const status = one('#result-count');
  const normalize = value => value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
  const rows = all('.service').map(el => ({
    el, title: normalize(one('strong', el).textContent), category: el.dataset.cat,
    masters: el.dataset.masters.split(' '), bookings: all('[data-for-master]', el)
  }));
  const previewSize = 5;
  let expanded = false;
  function filterServices() {
    const query = normalize(search.value).split(/\s+/).filter(Boolean);
    const filtered = Boolean(query.length || category.value || master.value);
    let total = 0;
    for (const row of rows) {
      const match = (!category.value || row.category === category.value)
        && (!master.value || row.masters.includes(master.value))
        && query.every(word => row.title.includes(word));
      if (match) total++;
      row.el.hidden = !match || (!filtered && !expanded && total > previewSize);
      if (row.el.hidden) row.el.open = false;
      for (const link of row.bookings) link.hidden = Boolean(master.value) && link.dataset.forMaster !== master.value;
    }
    empty.hidden = total !== 0;
    status.textContent = filtered ? `Найдено услуг: ${total}` : `Услуг в прайсе: ${total}`;
    more.hidden = filtered || total <= previewSize;
    more.textContent = expanded ? 'Свернуть прайс' : `Показать все услуги (${total})`;
    more.setAttribute('aria-expanded', String(expanded));
  }
  function resetPrices() {
    search.value = category.value = master.value = '';
    expanded = false;
    filterServices();
  }
  for (const select of [category, master]) select.addEventListener('change', () => { expanded = false; filterServices(); });
  search.addEventListener('input', () => { expanded = false; filterServices(); });
  more.addEventListener('click', () => {
    expanded = !expanded;
    filterServices();
    if (!expanded) one('.filters').scrollIntoView({ block: 'center', behavior: travel() });
  });
  one('#reset').addEventListener('click', () => { resetPrices(); search.focus(); });
  for (const link of all('[data-member-prices]')) link.addEventListener('click', event => {
    if (!normalClick(event)) return;
    event.preventDefault();
    search.value = category.value = '';
    master.value = link.dataset.memberPrices;
    expanded = false;
    filterServices();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    const list = one('.price-list');
    list.focus({ preventScroll: true });
    list.scrollIntoView({ behavior: travel(), block: 'start' });
  });
  filterServices();

  const roster = one('.roster');
  const tabs = all('[data-member]');
  const panels = all('.profile');
  roster.setAttribute('role', 'tablist');
  function chooseMaster(index, keyboard = false) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', tab.id);
    });
    if (keyboard) tabs[index].focus({ preventScroll: true });
    if (roster.scrollWidth > roster.clientWidth) {
      const rect = tabs[index].getBoundingClientRect();
      const edge = roster.getBoundingClientRect();
      const offset = rect.left < edge.left ? rect.left - edge.left : Math.max(0, rect.right - edge.right);
      if (offset) roster.scrollBy({ left: offset, behavior: travel() });
    }
  }
  const smallRoster = matchMedia('(max-width: 800px)');
  const orientRoster = () => roster.setAttribute('aria-orientation', smallRoster.matches ? 'horizontal' : 'vertical');
  orientRoster();
  smallRoster.addEventListener('change', orientRoster);
  for (const [i, tab] of tabs.entries()) {
    tab.addEventListener('click', () => chooseMaster(i));
    tab.addEventListener('keydown', event => {
      const keys = smallRoster.matches ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
      const nav = { [keys[0]]: (i + tabs.length - 1) % tabs.length, [keys[1]]: (i + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!(event.key in nav)) return;
      event.preventDefault();
      chooseMaster(nav[event.key], true);
    });
  }
  chooseMaster(0);

  const viewer = one('#viewer');
  const image = one('#viewer-image');
  const tourButton = one('#tour-toggle');
  const progress = one('.timer i');
  const caption = one('#view-caption');
  const slideDuration = 4800;
  let series = [];
  let slide = 0;
  let playing = false;
  let timer = 0;
  let timeLeft = slideDuration;
  let due = 0;
  let progressMotion, photoMotion, cameraMotion;
  function resetSlideClock() {
    clearTimeout(timer);
    timer = 0;
    timeLeft = slideDuration;
    progressMotion?.cancel();
    cameraMotion?.cancel();
    progressMotion = cameraMotion = undefined;
  }
  function scheduleSlide() {
    if (!playing || !viewer.open) return;
    if (!motion.matches) {
      progressMotion ??= progress.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: slideDuration, fill: 'both' });
      cameraMotion ??= image.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.035)' }], { duration: slideDuration, easing: 'ease-out', fill: 'both' });
      progressMotion.play();
      cameraMotion.play();
    }
    due = performance.now() + timeLeft;
    timer = setTimeout(() => { slide = (slide + 1) % series.length; renderPhoto(); }, timeLeft);
  }
  function setPlaying(value) {
    playing = value;
    tourButton.setAttribute('aria-pressed', String(value));
    one('#tour-label').textContent = value ? 'Пауза' : 'Слайд-шоу';
    caption.setAttribute('aria-live', value ? 'off' : 'polite');
    if (value) scheduleSlide();
    else if (timer) {
      timeLeft = Math.max(0, due - performance.now());
      clearTimeout(timer);
      timer = 0;
      progressMotion?.pause();
      cameraMotion?.pause();
    }
  }
  function renderPhoto() {
    resetSlideClock();
    const photo = series[slide];
    image.alt = photo.alt;
    image.src = '../' + photo.src;
    one('#viewer-title').textContent = photo.title;
    one('#viewer-index').textContent = `${String(slide + 1).padStart(2, '0')} / ${String(series.length).padStart(2, '0')}`;
    one('#viewer-group').textContent = photo.category === 'hair' ? 'Работы мастеров' : 'В салоне';
    photoMotion?.cancel();
    if (!motion.matches) photoMotion = image.animate([{ opacity: .58 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    const next = new Image();
    next.src = '../' + series[(slide + 1) % series.length].src;
    scheduleSlide();
  }
  function showPhoto(photo, auto = false) {
    series = photos.filter(item => item.category === photo.category);
    slide = series.indexOf(photo);
    if (!viewer.open) viewer.showModal();
    setPlaying(false);
    renderPhoto();
    if (auto) setPlaying(true);
  }
  const step = direction => {
    setPlaying(false);
    slide = (slide + direction + series.length) % series.length;
    renderPhoto();
  };
  for (const link of all('[data-photo], [data-tour], [data-entrance]')) link.addEventListener('click', event => {
    if (!normalClick(event) || typeof viewer.showModal !== 'function') return;
    event.preventDefault();
    const key = link.dataset.tour === 'active' ? albumKey : link.dataset.tour;
    const photo = link.hasAttribute('data-entrance') ? photos.find(item => item.src.endsWith('/entrance.jpg'))
      : key ? photos.find(item => item.category === key) : photos[Number(link.dataset.photo)];
    showPhoto(photo, link.dataset.tour === 'active');
  });
  for (const button of all('[data-step]')) button.addEventListener('click', () => step(Number(button.dataset.step)));
  tourButton.addEventListener('click', () => setPlaying(!playing));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  let touchStart;
  const imageFrame = one('.view-image');
  imageFrame.addEventListener('touchstart', event => {
    touchStart = event.touches.length === 1 ? [event.touches[0].clientX, event.touches[0].clientY] : null;
  }, { passive: true });
  imageFrame.addEventListener('touchend', event => {
    if (!touchStart || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - touchStart[0];
    const dy = event.changedTouches[0].clientY - touchStart[1];
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.4 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
    touchStart = null;
  }, { passive: true });
  imageFrame.addEventListener('touchcancel', () => { touchStart = null; });
  viewer.addEventListener('close', () => { setPlaying(false); resetSlideClock(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setPlaying(false); });
  motion.addEventListener('change', () => {
    if (motion.matches) {
      setPlaying(false);
      resetSlideClock();
      photoMotion?.cancel();
    }
  });

  const mapDialog = one('#map-dialog');
  const mapCanvas = one('#map-canvas');
  let mapRequest;
  for (const link of all('[data-map]')) link.addEventListener('click', async event => {
    if (!normalClick(event) || typeof mapDialog.showModal !== 'function') return;
    event.preventDefault();
    mapDialog.showModal();
    mapCanvas.setAttribute('aria-busy', 'true');
    try {
      mapRequest ??= import('./map.mjs').then(module => module.createMap(mapCanvas));
      const atlas = await mapRequest;
      if (mapDialog.open) atlas.center();
    } catch {
      mapRequest = undefined;
      one('#center-map').hidden = true;
      mapCanvas.setAttribute('aria-label', 'Схема квартала. Подробная карта доступна по ссылке «Яндекс Карты».');
    } finally {
      mapCanvas.removeAttribute('aria-busy');
    }
  });
  for (const button of all('[data-close]')) button.addEventListener('click', () => button.closest('dialog').close());
  for (const dialog of all('dialog')) dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });

  document.documentElement.classList.add('enhanced');
  updateArrows();
})();
