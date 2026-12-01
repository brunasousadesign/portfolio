(() => {
  const P = window.PROJECTS, IMG = window.IMG, MOSAIC = window.MOSAIC;
  const N = P.length;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const motion = hasGsap && !reduce;
  if (motion) document.documentElement.classList.add('js');
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- Ícones (Feather Icons · MIT · feathericons.com) ---------- */
  const ICONS = {
    'arrow-left': '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    'arrow-right': '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    'arrow-up': '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
    'chevron-down': '<polyline points="6 9 12 15 18 9"/>',
    'chevron-up': '<polyline points="18 15 12 9 6 15"/>',
    'mail': '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    'x': '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    'maximize': '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
    'minimize': '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>',
  };
  const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  const paintIcons = (root = document) => $$('i[data-icon]', root).forEach((i) => { i.outerHTML = icon(i.dataset.icon); });
  paintIcons();

  const img = (id, alt = '', lazy = true) => {
    const [w, h] = IMG[id] || [800, 600];
    return `<img src="img/${id}.webp" width="${w}" height="${h}" alt="${alt}" ${lazy ? 'loading="lazy"' : ''} decoding="async" draggable="false">`;
  };
  const projectOf = (imgId) => P.findIndex((p) => imgId.startsWith(p.id + '-'));

  /* ---------- Lenis (rolagem suave) ---------- */
  let lenis = null;
  if (motion && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollTo = (target, offset = 0) => {
    if (lenis) return lenis.scrollTo(target, { offset, duration: 1.4 });
    const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY + offset;
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  };

  /* ---------- S1 · Mosaico (peças clicáveis) ---------- */
  const mosaic = $('.mosaic');
  mosaic.innerHTML = MOSAIC.map((col, ci) => {
    const tiles = (dup) => col.map((id, i) => {
      const p = P[projectOf(id)];
      return `<button class="mosaic__tile" data-p="${projectOf(id)}" ${dup ? 'tabindex="-1" aria-hidden="true"' : `aria-label="Ver o projeto ${p.title}"`}>${img(id, '', dup || i > 1)}</button>`;
    }).join('');
    // conjunto duplicado só para fechar o loop sem emenda
    return `<div class="mosaic__col"><div class="mosaic__lane">${tiles(false)}${tiles(true)}</div></div>`;
  }).join('');
  mosaic.addEventListener('click', (e) => {
    const t = e.target.closest('.mosaic__tile');
    if (t) openProject(+t.dataset.p);
  });
  // o loop só pausa quando a S1 sai 100% da tela
  new IntersectionObserver(([e]) => mosaic.classList.toggle('is-paused', !e.isIntersecting), { threshold: 0 })
    .observe($('.hero'));

  /* ---------- S2 · Carrossel ---------- */
  const track = $('.carousel__track');
  const carousel = $('.carousel');
  const dotsEl = $('.dots');
  track.innerHTML = P.map((p, i) => `
    <article class="slide" data-i="${i}" aria-label="${i + 1} de ${N}: ${p.title}">
      <div class="slide__text">
        <p class="slide__num">${pad(i + 1)} / ${pad(N)}</p>
        <h3 class="slide__title">${p.title}</h3>
        <p class="slide__client">${p.client}</p>
        <ul class="chips">${p.areas.map((a) => `<li>${a}</li>`).join('')}</ul>
        <p class="slide__short">${p.short}</p>
        <button class="btn btn--primary js-open" aria-controls="detalhes" aria-expanded="false">${icon('chevron-down')}<span>Ver detalhes</span></button>
      </div>
      <div class="slide__cover">${img(p.cover, 'Capa do projeto ' + p.title, i > 0)}</div>
    </article>`).join('');
  dotsEl.innerHTML = P.map((p, i) => `<button class="dot" role="tab" aria-label="${p.title}" aria-selected="false" data-i="${i}"></button>`).join('');
  const slides = $$('.slide', track);
  const dots = $$('.dot', dotsEl);
  const [prevBtn, nextBtn] = $$('.arrow');
  let idx = 0, x = 0, open = false;

  const setX = (v, animate) => {
    x = v;
    if (hasGsap && animate && !reduce) gsap.to(track, { x: v, duration: 1.3, ease: 'power3.inOut', overwrite: true });
    else if (hasGsap) gsap.set(track, { x: v });
    else track.style.transform = `translate3d(${v}px,0,0)`;
  };
  const centerX = (i) => {
    const s = slides[i];
    return carousel.clientWidth / 2 - (s.offsetLeft + s.offsetWidth / 2);
  };
  const markActive = () => {
    slides.forEach((s, k) => {
      const on = k === idx;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
      $$('button', s).forEach((b) => (b.tabIndex = on ? 0 : -1));
    });
    dots.forEach((d, k) => d.setAttribute('aria-selected', k === idx ? 'true' : 'false'));
  };
  function go(i, animate = true) {
    const wraps = i < 0 || i >= N;
    idx = (i + N) % N;
    markActive();
    if (wraps && animate && motion) {
      // do último volta ao primeiro (e vice-versa) com fade + desfoque, sem varrer a fila toda
      x = centerX(idx);
      gsap.timeline()
        .to(track, { autoAlpha: 0, filter: 'blur(10px)', duration: 0.6, ease: 'power2.in' })
        .set(track, { x })
        .to(track, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.9, ease: 'power2.out', clearProps: 'filter' });
    } else {
      setX(centerX(idx), animate);
    }
    if (open) renderDetails(true);
    restartAutoplay();
  }
  prevBtn.addEventListener('click', () => go(idx - 1));
  nextBtn.addEventListener('click', () => go(idx + 1));
  dots.forEach((d) => d.addEventListener('click', () => go(+d.dataset.i)));
  carousel.tabIndex = 0;
  carousel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(idx - 1);
    if (e.key === 'ArrowRight') go(idx + 1);
  });
  window.addEventListener('resize', () => setX(centerX(idx), false));

  // arrastar / swipe
  let down = null;
  track.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    down = { x: e.clientX, y: e.clientY, start: x, moved: false, id: e.pointerId };
  });
  track.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.moved) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) { down = null; return; } // gesto vertical = rolagem
      down.moved = true;
      track.setPointerCapture(down.id);
      track.classList.add('is-dragging');
      pause('drag');
    }
    setX(down.start + dx * 0.9, false);
  });
  const up = (e) => {
    if (!down) return;
    const d = down; down = null;
    track.classList.remove('is-dragging');
    if (!d.moved) {
      const s = e.target.closest('.slide');
      if (s && !s.classList.contains('is-active')) go(+s.dataset.i);
      return;
    }
    resume('drag');
    const dx = e.clientX - d.x;
    go(Math.abs(dx) > 60 ? idx - Math.sign(dx) : idx);
  };
  track.addEventListener('pointerup', up);
  track.addEventListener('pointercancel', up);

  /* ---------- S2 · Autoplay (troca a cada ~3,5 s) ---------- */
  const AUTOPLAY = 3.5;
  const autoplayOn = motion;
  const reasons = new Set();
  let timer = null;
  if (autoplayOn) dotsEl.classList.add('is-autoplay');
  function restartAutoplay() {
    if (!autoplayOn) return;
    if (timer) timer.kill();
    timer = gsap.delayedCall(AUTOPLAY, () => go(idx + 1));
    // reinicia a barrinha de progresso do indicador
    dotsEl.classList.remove('is-autoplay'); void dotsEl.offsetWidth; dotsEl.classList.add('is-autoplay');
    if (reasons.size) timer.pause();
  }
  function pause(r) {
    reasons.add(r);
    if (timer) timer.pause();
    dotsEl.classList.add('is-paused');
  }
  function resume(r) {
    reasons.delete(r);
    if (reasons.size) return;
    if (timer) timer.resume();
    dotsEl.classList.remove('is-paused');
  }
  if (autoplayOn) {
    if (canHover) {
      carousel.addEventListener('pointerenter', () => pause('hover'));
      carousel.addEventListener('pointerleave', () => resume('hover'));
    }
    carousel.addEventListener('focusin', () => pause('focus'));
    carousel.addEventListener('focusout', () => resume('focus'));
    document.addEventListener('visibilitychange', () => (document.hidden ? pause('aba') : resume('aba')));
    // só roda quando o carrossel está na tela
    new IntersectionObserver(([e]) => (e.isIntersecting ? resume('fora') : pause('fora')), { threshold: 0.3 }).observe(carousel);
  }

  /* ---------- S2 · Painel de detalhes ---------- */
  const panel = $('#detalhes');
  const inner = $('.details__inner', panel);
  let openedAt = 0;
  let feat = 0; // índice (na galeria do projeto) da peça em destaque

  const detailsHTML = (p) => `
    <div class="details__info">
      <p class="eyebrow">Projeto ${pad(idx + 1)} / ${pad(N)}</p>
      <h3>${p.full}</h3>
      <p class="muted">${p.client}</p>
      <ul class="chips">${p.areas.map((a) => `<li>${a}</li>`).join('')}</ul>
      <div class="details__block"><h4>Desafio</h4><p>${p.desafio}</p></div>
      <div class="details__block"><h4>O que fiz</h4><p>${p.fiz}</p></div>
      <div class="details__block"><h4>${p.resultadoLabel || 'Resultado'}</h4><p>${p.resultado}</p></div>
      <div class="details__nav">
        <button data-step="-1">${icon('arrow-left')}anterior</button>
        <button data-step="1">próximo${icon('arrow-right')}</button>
        <button class="details__close">${icon('x')}fechar</button>
      </div>
    </div>
    <div class="details__pieces">
      <p class="gallery__hint">${p.gallery.length} peças · clique numa peça para vê-la em destaque</p>
      <div class="gallery"></div>
    </div>`;

  /* Galeria em linhas justificadas:
     - 1ª linha: a peça em destaque, grande;
     - demais linhas: todas na mesma altura, cada peça no seu formato (sem corte);
     - a altura das linhas é ajustada para a galeria acompanhar a altura do texto ao lado,
       sem ficar pequena demais para ler (mín. 110px). */
  const ratio = (id) => { const [w, h] = IMG[id] || [4, 3]; return w / h; };
  function layoutGallery() {
    const g = $('.gallery', inner);
    if (!g) return;
    const p = P[idx];
    const W = g.clientWidth, GAP = 10;
    if (!W) return;
    const mobile = W < 560;
    const order = [p.gallery[feat], ...p.gallery.filter((_, k) => k !== feat)];
    const featH = Math.min(W / ratio(order[0]), innerHeight * (mobile ? 0.5 : 0.62));
    const rest = order.slice(1);
    const build = (target) => {
      const rows = []; let row = [], sum = 0;
      for (const id of rest) {
        row.push(id); sum += ratio(id);
        if (sum * target + GAP * (row.length - 1) >= W) {
          const h = (W - GAP * (row.length - 1)) / sum;
          if (h < target * 0.8 && row.length > 1) {
            // a última peça deixaria a linha baixa demais: ela abre a próxima linha
            const last = row.pop(); sum -= ratio(last);
            rows.push({ ids: row, h: Math.min((W - GAP * (row.length - 1)) / sum, target * 1.5) });
            row = [last]; sum = ratio(last);
          } else {
            rows.push({ ids: row, h }); row = []; sum = 0;
          }
        }
      }
      if (row.length) rows.push({ ids: row, h: Math.min(target, (W - GAP * (row.length - 1)) / sum) });
      return rows;
    };
    const total = (rows) => rows.reduce((s, r) => s + r.h + GAP, 0);
    let rows;
    if (mobile) rows = build(130);
    else {
      const want = Math.max($('.details__info', inner).offsetHeight - featH - 40, 0);
      let lo = 110, hi = 300;
      for (let i = 0; i < 16; i++) { const mid = (lo + hi) / 2; if (total(build(mid)) > want) hi = mid; else lo = mid; }
      rows = build(Math.max(110, lo));
    }
    const piece = (id, w, h, isFeat) => `
      <button class="piece${isFeat ? ' is-feature' : ''}" data-id="${id}" style="width:${Math.floor(w)}px;height:${Math.floor(h)}px"
        ${isFeat ? 'tabindex="-1" aria-label="Peça em destaque"' : 'aria-label="Ver esta peça em destaque"'}>
        ${img(id, 'Peça do projeto ' + p.title, !isFeat)}${isFeat ? '' : `<span class="piece__tag" aria-hidden="true">${icon('maximize')}</span>`}
      </button>`;
    g.innerHTML =
      `<div class="gallery__row" style="justify-content:center">${piece(order[0], featH * ratio(order[0]), featH, true)}</div>` +
      rows.map((r) => `<div class="gallery__row">${r.ids.map((id) => piece(id, ratio(id) * r.h, r.h, false)).join('')}</div>`).join('');
  }
  let lastW = 0;
  window.addEventListener('resize', () => {
    const g = $('.gallery', inner);
    if (open && g && g.clientWidth !== lastW) { lastW = g.clientWidth; layoutGallery(); }
  });

  // fundo da página na cor do projeto aberto
  const setTheme = (on) => {
    const root = document.documentElement;
    if (on) { root.style.setProperty('--bg', P[idx].color); root.classList.add('is-dark'); }
    else { root.classList.remove('is-dark'); root.style.removeProperty('--bg'); }
  };

  const staggerIn = () => {
    if (!motion) return;
    gsap.fromTo($$('.piece, .details__info > *', inner),
      { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.03, ease: 'power3.out' });
  };
  const setExpanded = (v) => $$('.js-open').forEach((b) => {
    b.setAttribute('aria-expanded', String(v));
    b.innerHTML = v ? `${icon('chevron-up')}<span>Fechar detalhes</span>` : `${icon('chevron-down')}<span>Ver detalhes</span>`;
  });

  function renderDetails(swap) {
    const p = P[idx];
    feat = 0;
    setTheme(true);
    if (!swap || !motion) { inner.innerHTML = detailsHTML(p); layoutGallery(); if (!swap) staggerIn(); return; }
    // troca de projeto com o painel aberto: crossfade + altura animada
    const h0 = panel.offsetHeight;
    gsap.to(inner, { opacity: 0, duration: 0.25, onComplete: () => {
      inner.innerHTML = detailsHTML(p);
      layoutGallery();
      gsap.set(inner, { opacity: 1 });
      const h1 = panel.scrollHeight;
      gsap.fromTo(panel, { height: h0 }, { height: h1, duration: 0.6, ease: 'power3.inOut',
        onComplete: () => { gsap.set(panel, { height: 'auto' }); ScrollTrigger.refresh(); } });
      staggerIn();
    } });
  }
  function openDetails() {
    open = true;
    openedAt = performance.now();
    pause('aberto');
    panel.hidden = false;
    renderDetails(false);
    setExpanded(true);
    if (motion) {
      gsap.fromTo(panel, { height: 0 }, { height: 'auto', duration: 0.8, ease: 'power3.inOut',
        onComplete: () => { ScrollTrigger.refresh(); scrollTo(panel, -24); } });
    } else {
      scrollTo(panel, -24);
    }
  }
  function closeDetails() {
    if (!open) return;
    open = false;
    setExpanded(false);
    setTheme(false);
    resume('aberto');
    const done = () => { panel.hidden = true; inner.innerHTML = ''; if (hasGsap) ScrollTrigger.refresh(); };
    if (motion) gsap.to(panel, { height: 0, duration: 0.7, ease: 'power3.inOut', onComplete: done });
    else done();
  }
  // vindo do mosaico: posiciona o carrossel no projeto e abre os detalhes
  function openProject(i) {
    go(i, false);
    if (!open) openDetails();
    else { openedAt = performance.now(); scrollTo(panel, -24); }
  }
  track.addEventListener('click', (e) => {
    if (e.target.closest('.js-open')) (open ? closeDetails() : openDetails());
  });
  // clicar numa peça a traz para o destaque; a anterior volta para as linhas
  function featurePiece(btn) {
    const k = P[idx].gallery.indexOf(btn.dataset.id);
    if (k < 0 || k === feat) return;
    feat = k;
    layoutGallery();
    const f = $('.piece.is-feature', inner);
    if (motion) gsap.fromTo(f, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' });
    const r = f.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) scrollTo(f, -80);
  }
  panel.addEventListener('click', (e) => {
    const piece = e.target.closest('.piece');
    if (piece) return featurePiece(piece);
    const step = e.target.closest('[data-step]');
    if (step) go(idx + +step.dataset.step);
    if (e.target.closest('.details__close')) { closeDetails(); scrollTo(carousel, -120); }
  });

  go(0, false);

  /* ---------- Contato: link de e-mail pronto ---------- */
  const subject = 'Contato pelo portfólio';
  const body = 'Olá, Bruna! Vi seu portfólio e gostaria de conversar sobre um projeto.\n\n';
  $$('.js-mailto').forEach((a) => { a.href = `mailto:bsvaz.design@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; });

  /* ---------- Links internos ---------- */
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const el = $(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    scrollTo(el);
  }));

  // O painel aberto encolhe (e o fundo volta ao cinza) quando a pessoa sai da S2:
  // descendo para a S3 ou subindo de volta para a S1. Checa a posição real a cada
  // rolagem (ignora o instante logo após abrir, enquanto a página rola até o painel).
  const sobreEl = $('#sobre'), projEl = $('#projetos');
  window.addEventListener('scroll', () => {
    if (!open || performance.now() - openedAt < 2500) return;
    const vh = window.innerHeight;
    if (sobreEl.getBoundingClientRect().top < vh * 0.85 || projEl.getBoundingClientRect().top > vh * 0.45) closeDetails();
  }, { passive: true });
  if (hasGsap) {
    // Correção do bug: sempre que a altura da página muda (painel abre/fecha, peça
    // ampliada, imagem termina de carregar), recalcula onde cada animação começa.
    let rt = null;
    new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 150); })
      .observe($('main'));
  }
  if (!motion) return;

  /* ---------- Animações de rolagem ---------- */
  const heroEls = $$('.hero [data-reveal]');
  gsap.to(heroEls, { opacity: 1, y: 0, duration: 1, stagger: 0.1, ease: 'power3.out', delay: 0.15 });
  gsap.from('.mosaic__col', { opacity: 0, y: 80, duration: 1.4, stagger: 0.15, ease: 'power3.out', delay: 0.3 });

  ScrollTrigger.batch($$('[data-reveal]').filter((el) => !heroEls.includes(el)), {
    start: 'top 90%', once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: 'power3.out' }),
  });

  // S1 → S2: o texto da S1 se dissolve suavemente enquanto a S2 sobe
  gsap.to('.hero__text', { opacity: 0, y: -40, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'center top+=35%', end: 'bottom top', scrub: true } });
  // S2 → S3: o carrossel perde presença aos poucos
  gsap.to('.carousel, .carousel__controls', { opacity: 0.25, ease: 'none',
    scrollTrigger: { trigger: '#sobre', start: 'top 95%', end: 'top 40%', scrub: true } });
  gsap.from('#sobre', { opacity: 0.4, ease: 'none',
    scrollTrigger: { trigger: '#sobre', start: 'top bottom', end: 'top 45%', scrub: true } });

  // S3 → S4: o "Vamos conversar?" sai do canto da S3, desce para a S4 (seção
  // própria), vem para o centro e cresce. Cada elemento (rótulo, título, e-mail,
  // botões) parte exatamente da posição e do tamanho da versão compacta.
  const KEYS = ['eyebrow', 'title', 'mail', 'actions'];
  const from = (k) => $(`.contact-mini [data-pair="${k}"]`);
  const to = (k) => $(`#contato [data-pair="${k}"]`);
  const toEls = KEYS.map(to);
  const delta = {};
  const measure = () => {
    gsap.set(toEls, { clearProps: 'transform' });
    KEYS.forEach((k) => {
      const a = from(k).getBoundingClientRect(), b = to(k).getBoundingClientRect();
      delta[k] = { x: a.left - b.left, y: a.top - b.top, s: a.width / b.width };
    });
  };
  measure();
  gsap.set(toEls, { autoAlpha: 0 });
  const swap = (inS4) => {
    gsap.set($$('.contact-mini [data-pair]'), { autoAlpha: inS4 ? 0 : 1 });
    gsap.set(toEls, { autoAlpha: inS4 ? 1 : 0 });
  };
  // Transição rápida (≈0,85 s) disparada ao entrar na S4, em vez de presa à rolagem:
  // a página desliza sozinha até a S4 enquanto os elementos vão para o centro.
  // Todos andam juntos, com o mesmo tempo e curva — assim nunca se sobrepõem.
  gsap.set('.contact__footer', { opacity: 0 });
  const tl = gsap.timeline({ paused: true });
  KEYS.forEach((k) => {
    tl.fromTo(to(k),
      { x: () => delta[k].x, y: () => delta[k].y, scale: () => delta[k].s },
      { x: 0, y: 0, scale: 1, duration: 0.85, ease: 'power3.inOut', immediateRender: false }, 0);
  });
  tl.fromTo('.contact__footer', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, immediateRender: false }, 0.5);
  let inS4 = false;
  ScrollTrigger.create({
    trigger: '#contato', start: 'top 70%',
    onEnter: () => {
      if (inS4) return;
      inS4 = true;
      measure(); tl.invalidate(); swap(true);
      if ($('#contato').getBoundingClientRect().top < 80) { tl.progress(1); return; } // já está na S4
      tl.timeScale(1).restart();
      if (lenis) lenis.scrollTo('#contato', { duration: 0.85, easing: (t) => 1 - Math.pow(1 - t, 3), lock: true });
    },
    onLeaveBack: () => {
      inS4 = false;
      tl.eventCallback('onReverseComplete', () => { if (!inS4) swap(false); });
      tl.timeScale(1.6).reverse();
    },
  });

  // recalcula posições quando as imagens carregam
  window.addEventListener('load', () => { ScrollTrigger.refresh(); setX(centerX(idx), false); });
})();
