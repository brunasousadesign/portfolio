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
    'copy': '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    'check': '<polyline points="20 6 9 17 4 12"/>',
    'pause': '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
    'play': '<polygon points="5 3 19 12 5 21 5 3"/>',
    'x': '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    'maximize': '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
    'minimize': '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>',
  };
  const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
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
  // autoScroll: verdadeiro enquanto a própria página rola até um alvo (abrir detalhes,
  // links do menu). Nesse intervalo, nada reage como se fosse a pessoa rolando.
  let autoScroll = false, autoTimer = null;
  const scrollTo = (target, offset = 0) => {
    autoScroll = true; clearTimeout(autoTimer);
    const done = () => { autoScroll = false; };
    autoTimer = setTimeout(done, 3000); // rede de segurança
    if (lenis) return lenis.scrollTo(target, { offset, duration: 1.4, onComplete: done });
    const top = typeof target === 'number' ? target : target.getBoundingClientRect().top + scrollY + offset;
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    autoTimer = setTimeout(done, reduce ? 50 : 1000);
  };

  /* ---------- S1 · Mosaico (peças clicáveis) ---------- */
  const mosaic = $('.mosaic');
  mosaic.innerHTML = MOSAIC.map((col, ci) => {
    const tiles = (dup) => col.map((id, i) => {
      const p = P[projectOf(id)];
      // a primeira peça de cada coluna aparece logo na abertura: carrega com prioridade
      const pic = img(id, '', false).replace('<img ', !dup && i === 0 ? '<img fetchpriority="high" ' : '<img ');
      return `<button class="mosaic__tile" type="button" data-p="${projectOf(id)}" ${dup ? 'tabindex="-1" aria-hidden="true"' : `aria-label="Ver o projeto ${p.title}"`}>${pic}</button>`;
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
  // botão para pausar o movimento (conteúdo que se move por mais de 5 s precisa de pausa)
  const mosaicToggle = $('.mosaic__toggle');
  if (!reduce) {
    const paintToggle = (paused) => {
      mosaicToggle.setAttribute('aria-pressed', String(paused));
      mosaicToggle.setAttribute('aria-label', paused ? 'Retomar o movimento das peças' : 'Pausar o movimento das peças');
      mosaicToggle.innerHTML = icon(paused ? 'play' : 'pause');
    };
    paintToggle(false);
    mosaicToggle.hidden = false;
    mosaicToggle.addEventListener('click', () => {
      const paused = !mosaic.classList.contains('is-user-paused');
      mosaic.classList.toggle('is-user-paused', paused);
      paintToggle(paused);
    });
  }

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
  // o botão tem área de toque de 24×24; a barrinha visível fica dentro dele
  dotsEl.innerHTML = P.map((p, i) => `<button class="dot" type="button" aria-label="${p.title}" data-i="${i}"><span class="dot__bar"></span></button>`).join('');
  const slides = $$('.slide', track);
  const dots = $$('.dot', dotsEl);
  const [prevBtn, nextBtn] = $$('.arrow');
  let idx = 0, x = 0, open = false;

  const setX = (v, animate) => {
    x = v;
    if (hasGsap && animate && !reduce) gsap.to(track, { x: v, duration: 1, ease: 'power3.inOut', overwrite: true });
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
    dots.forEach((d, k) => (k === idx ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
  };
  function go(i, animate = true) {
    const wraps = i < 0 || i >= N;
    idx = (i + N) % N;
    markActive();
    if (wraps && animate && motion) {
      // do último volta ao primeiro (e vice-versa) com um fade, sem varrer a fila toda
      x = centerX(idx);
      gsap.timeline()
        .to(track, { autoAlpha: 0, duration: 0.4, ease: 'power3.inOut' })
        .set(track, { x })
        .to(track, { autoAlpha: 1, duration: 0.6, ease: 'power3.out' });
    } else {
      setX(centerX(idx), animate);
    }
    if (open) renderDetails(true);
    restartAutoplay();
  }
  prevBtn.addEventListener('click', () => { takeOver(); go(idx - 1); });
  nextBtn.addEventListener('click', () => { takeOver(); go(idx + 1); });
  dots.forEach((d) => d.addEventListener('click', () => { takeOver(); go(+d.dataset.i); }));
  carousel.tabIndex = 0;
  carousel.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { takeOver(); go(idx - 1); }
    if (e.key === 'ArrowRight') { takeOver(); go(idx + 1); }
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
    takeOver();
    const dx = e.clientX - d.x;
    go(Math.abs(dx) > 60 ? idx - Math.sign(dx) : idx);
  };
  track.addEventListener('pointerup', up);
  track.addEventListener('pointercancel', up);

  /* ---------- S2 · Autoplay (troca a cada 7 s, tempo de ler o card) ----------
     Só em telas com mouse: no celular não há "hover" para pausar, e o card
     trocaria no meio da leitura. E para de vez quando a pessoa assume o controle
     (seta, indicador, teclado ou arraste). */
  const AUTOPLAY = 7;
  const autoplayOn = motion && canHover;
  const reasons = new Set();
  let timer = null, userTook = false;
  if (autoplayOn) dotsEl.classList.add('is-autoplay');
  function takeOver() {
    if (userTook) return;
    userTook = true;
    if (timer) { timer.kill(); timer = null; }
    dotsEl.classList.remove('is-autoplay');
  }
  function restartAutoplay() {
    if (!autoplayOn || userTook) return;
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
      <div class="details__head">
        <p class="eyebrow">Projeto ${pad(idx + 1)} / ${pad(N)}</p>
        <h3>${p.full}</h3>
        <p class="muted">${p.client}</p>
        <ul class="chips">${p.areas.map((a) => `<li>${a}</li>`).join('')}</ul>
      </div>
      <div class="details__body">
        <div class="details__block"><h4>Desafio</h4><p>${p.desafio}</p></div>
        <div class="details__block"><h4>O que fiz</h4><p>${p.fiz}</p></div>
        <div class="details__block"><h4>${p.resultadoLabel || 'Resultado'}</h4><p>${p.resultado}</p></div>
        <div class="details__nav">
          <button data-step="-1">${icon('arrow-left')}Anterior</button>
          <button data-step="1">Próximo${icon('arrow-right')}</button>
          <button class="details__close">${icon('x')}Fechar</button>
        </div>
      </div>
    </div>
    <div class="details__pieces">
      <p class="gallery__hint">${p.gallery.length} peças · ${canHover ? 'clique' : 'toque'} numa peça para ampliar</p>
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
    const W = g.clientWidth, GAP = 12;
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
  const themeMeta = $('meta[name="theme-color"]');
  const setTheme = (on) => {
    const root = document.documentElement;
    if (on) { root.style.setProperty('--bg', P[idx].color); root.classList.add('is-dark'); }
    else { root.classList.remove('is-dark'); root.style.removeProperty('--bg'); }
    // a barra do navegador (celular) acompanha o fundo; o esquema de cor também
    if (themeMeta) themeMeta.content = on ? P[idx].color : '#EDEDED';
    root.style.colorScheme = on ? 'dark' : 'light';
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

  // o endereço guarda o projeto aberto (?projeto=amz): dá para mandar o link direto
  const setUrl = (id) => {
    const u = new URL(location.href);
    if (id) u.searchParams.set('projeto', id); else u.searchParams.delete('projeto');
    history.replaceState(null, '', u);
  };
  function renderDetails(swap) {
    const p = P[idx];
    feat = 0;
    setTheme(true);
    setUrl(p.id);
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
    openedAt = performance.now(); autoScroll = true; // até o scroll até o painel terminar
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
  // Rolagem imediata que mantém o Lenis em sincronia (usada para "segurar" a tela)
  const jumpTo = (y) => {
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  };
  let collapsing = false;
  /* anchor: elemento que deve ficar parado na tela enquanto o painel encolhe.
     Descendo para a S3, o painel some por cima dela sem a página "pular":
     o início da S3 fica onde está e desliza com suavidade até o topo da tela,
     em vez de a rolagem cair direto na S4 (o que disparava o "Vamos conversar"). */
  function closeDetails(anchor) {
    if (!open) return;
    open = false;
    setUrl(null);
    setExpanded(false);
    setTheme(false);
    resume('aberto');
    const done = () => {
      panel.hidden = true; inner.innerHTML = ''; panel.style.height = '';
      // garante que a S3 termine exatamente no topo, sem sobra de rolagem (toque no celular)
      if (anchor && motion) jumpTo(anchor.getBoundingClientRect().top + scrollY);
      collapsing = false;
      if (lenis) lenis.start();
      if (hasGsap) ScrollTrigger.refresh();
    };
    if (!motion) {
      const top0 = anchor ? anchor.getBoundingClientRect().top : 0;
      panel.hidden = true; inner.innerHTML = '';
      if (anchor) window.scrollTo(0, scrollY + anchor.getBoundingClientRect().top - Math.max(top0, 0));
      return done();
    }
    if (!anchor) { gsap.to(panel, { height: 0, duration: 0.7, ease: 'power3.inOut', onComplete: done }); return; }
    collapsing = true;
    if (lenis) lenis.stop(); // segura a rolagem do usuário durante a transição (~1 s)
    const h0 = panel.offsetHeight;
    const a0 = anchor.getBoundingClientRect().top; // onde a S3 está na tela agora
    const st = { p: 0 };
    gsap.to(st, {
      p: 1, duration: 1, ease: 'power3.inOut',
      onUpdate: () => {
        panel.style.height = `${h0 * (1 - st.p)}px`;
        // a S3 vai da posição atual até o topo da tela, sem saltos
        const want = a0 * (1 - st.p);
        const now = anchor.getBoundingClientRect().top;
        jumpTo(scrollY + (now - want));
      },
      onComplete: done,
    });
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
  // link direto para um projeto: abre os detalhes dele quando a página termina de carregar
  const linked = P.findIndex((p) => p.id === new URLSearchParams(location.search).get('projeto'));
  if (linked >= 0) window.addEventListener('load', () => openProject(linked), { once: true });

  /* ---------- Contato: link de e-mail pronto ---------- */
  const subject = 'Contato pelo portfólio';
  const body = 'Olá, Bruna! Vi seu portfólio e gostaria de conversar sobre um projeto.\n\n';
  $$('.js-mailto').forEach((a) => { a.href = `mailto:bsvaz.design@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; });

  // Copiar o e-mail (para quem não usa app de e-mail no celular)
  const EMAIL = 'bsvaz.design@gmail.com';
  const copyText = async (t) => {
    try { await navigator.clipboard.writeText(t); return true; } catch (_) {}
    const ta = document.createElement('textarea');
    ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
    ta.remove(); return ok;
  };
  $$('.js-copy').forEach((b) => {
    b.innerHTML = `${icon('copy')}<span>Copiar</span>`;
    let t = null;
    b.addEventListener('click', async () => {
      const ok = await copyText(EMAIL);
      b.innerHTML = ok ? `${icon('check')}<span>Copiado</span>` : `${icon('x')}<span>Não copiou</span>`;
      clearTimeout(t);
      t = setTimeout(() => { b.innerHTML = `${icon('copy')}<span>Copiar</span>`; }, 2000);
    });
  });

  /* ---------- Cabeçalho: some ao descer, volta ao subir ---------- */
  const navEl = $('.nav');
  let lastY = scrollY;
  const onNavScroll = () => {
    const y = scrollY;
    // durante o encolhimento do painel a página "sobe" por baixo: o cabeçalho
    // não pode reaparecer e cobrir o começo da S3
    if (collapsing) { navEl.classList.add('is-scrolled', 'is-hidden'); lastY = y; return; }
    if (y < 80) navEl.classList.remove('is-scrolled', 'is-hidden');
    else {
      navEl.classList.add('is-scrolled');
      if (y > lastY + 4) navEl.classList.add('is-hidden');
      else if (y < lastY - 4) navEl.classList.remove('is-hidden');
    }
    if (Math.abs(y - lastY) > 4) lastY = y;
  };
  window.addEventListener('scroll', onNavScroll, { passive: true });
  // com o teclado, o cabeçalho reaparece ao receber foco
  navEl.addEventListener('focusin', () => navEl.classList.remove('is-hidden'));

  /* ---------- Alinhamento das seções ao parar de rolar ----------
     Quando a rolagem termina perto do começo de uma seção (até 30% da altura da
     tela), a página desliza até ela, para a seção ficar inteira e alinhada.
     Seção mais alta que a tela tem dois pontos: o começo e o fim. No meio dela,
     a rolagem fica livre. Desligado com o painel de detalhes aberto. */
  const SNAP_SECTIONS = ['#topo', '#projetos', '#sobre', '#contato'].map((s) => $(s));
  let snapTimer = null, snapping = false, touching = false, dir = 1, prevY = scrollY;
  const snapPoints = () => {
    const vh = innerHeight, pts = [];
    SNAP_SECTIONS.forEach((el) => {
      const top = Math.round(el.getBoundingClientRect().top + scrollY);
      pts.push(top);
      if (el.offsetHeight > vh + 8) pts.push(top + el.offsetHeight - vh);
    });
    const max = document.documentElement.scrollHeight - vh;
    return [...new Set(pts.map((p) => Math.min(p, max)))].sort((a, b) => a - b);
  };
  function doSnap() {
    if (reduce || open || collapsing || snapping || touching || autoScroll) return;
    if (lenis && (lenis.isStopped || lenis.isLocked)) return;
    if (lenis && lenis.isScrolling) return queueSnap(); // ainda desacelerando
    const y = scrollY, vh = innerHeight, pts = snapPoints();
    let i = pts.findIndex((p) => p > y);           // próximo ponto abaixo
    const prev = i === -1 ? pts[pts.length - 1] : pts[Math.max(i - 1, 0)];
    const next = i === -1 ? prev : pts[i];
    let best;
    if (next - prev <= vh + 8) {
      // trecho que cabe na tela: segue a direção do gesto (um toque curto já basta)
      const prog = next === prev ? 0 : (y - prev) / (next - prev);
      best = dir > 0 ? (prog > 0.1 ? next : prev) : (prog < 0.9 ? prev : next);
    } else {
      // conteúdo mais alto que a tela: só alinha se parou perto de um ponto
      best = Math.abs(y - prev) <= Math.abs(next - y) ? prev : next;
      if (Math.abs(best - y) > vh * 0.25) return;
    }
    if (Math.abs(best - y) < 2) return;
    snapping = true;
    const done = () => { snapping = false; };
    if (lenis) lenis.scrollTo(best, { duration: 0.7, easing: (t) => 1 - Math.pow(1 - t, 4), onComplete: done });
    else { window.scrollTo({ top: best, behavior: 'smooth' }); setTimeout(done, 700); }
  }
  function queueSnap() { clearTimeout(snapTimer); snapTimer = setTimeout(doSnap, 180); }
  window.addEventListener('scroll', () => {
    const y = scrollY;
    if (!snapping) { if (Math.abs(y - prevY) > 1) dir = y > prevY ? 1 : -1; queueSnap(); }
    prevY = y;
  }, { passive: true });
  window.addEventListener('touchstart', () => { touching = true; clearTimeout(snapTimer); }, { passive: true });
  window.addEventListener('touchend', () => { touching = false; queueSnap(); }, { passive: true });

  /* ---------- Links internos ---------- */
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const el = $(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    // as seções têm respiro no topo maior que o cabeçalho: alinhar no começo basta
    scrollTo(el);
  }));

  // O painel aberto encolhe (e o fundo volta ao cinza) quando a pessoa sai da S2:
  // descendo para a S3 ou subindo de volta para a S1. Checa a posição real a cada
  // rolagem (ignora o instante logo após abrir, enquanto a página rola até o painel).
  const sobreEl = $('#sobre'), projEl = $('#projetos');
  window.addEventListener('scroll', () => {
    if (!open || autoScroll || performance.now() - openedAt < 1000) return; // ignora a rolagem automática até o painel
    const vh = window.innerHeight;
    if (sobreEl.getBoundingClientRect().top < vh * 0.85) closeDetails(sobreEl); // descendo: encolhe e começa a S3 do início
    else if (projEl.getBoundingClientRect().top > vh * 0.45) closeDetails();    // subindo para a S1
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
  // Títulos [data-split]: cada palavra sobe de dentro de uma máscara (o texto
  // continua inteiro no HTML; só ganha um invólucro por palavra)
  const splitWords = (el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((w, i) => {
      const outer = document.createElement('span'); outer.className = 'w';
      const innerW = document.createElement('span'); innerW.className = 'wi'; innerW.textContent = w;
      outer.appendChild(innerW); el.appendChild(outer);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
    return $$('.wi', el);
  };
  const wordsIn = (el, vars = {}) => gsap.from(splitWords(el),
    { yPercent: 110, duration: 0.9, stagger: 0.05, ease: 'power3.out', ...vars });

  const heroEls = $$('.hero [data-reveal]');
  const heroTitle = $('.hero [data-split]');
  // entrada da S1: rótulo, título palavra a palavra, texto e botões em sequência
  gsap.timeline({ delay: 0.15 })
    .to(heroEls[0], { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0)
    .add(wordsIn(heroTitle), 0.1)
    .to(heroEls.slice(1), { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out' }, 0.45);
  gsap.from('.mosaic__col', { opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out', delay: 0.3 });

  $$('[data-split]').filter((el) => el !== heroTitle).forEach((el) => {
    wordsIn(el, { scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  ScrollTrigger.batch($$('[data-reveal]').filter((el) => !heroEls.includes(el)), {
    start: 'top 90%', once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }),
  });

  // Blocos [data-stagger]: os itens entram um a um (listas entram item por item)
  $$('[data-stagger]').forEach((box) => {
    const items = [...box.children].flatMap((c) => (c.tagName === 'UL' ? [...c.children] : [c]));
    gsap.from(items, {
      opacity: 0, y: 24, duration: 0.8, stagger: 0.06, ease: 'power3.out',
      scrollTrigger: { trigger: box, start: 'top 88%', once: true },
    });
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
      // no celular a versão compacta não existe: os elementos só sobem e aparecem
      delta[k] = a.width ? { x: a.left - b.left, y: a.top - b.top, s: a.width / b.width, o: 1 }
                         : { x: 0, y: 24, s: 1, o: 0 };
    });
  };
  measure();
  gsap.set(toEls, { opacity: 0 }); // só opacidade: continuam alcançáveis pelo teclado
  const swap = (inS4) => {
    gsap.set($$('.contact-mini [data-pair]'), { autoAlpha: inS4 ? 0 : 1 });
    gsap.set(toEls, { opacity: inS4 ? 1 : 0 });
  };
  // Transição rápida (≈0,85 s) disparada ao entrar na S4, em vez de presa à rolagem:
  // a página desliza sozinha até a S4 enquanto os elementos vão para o centro.
  // Todos andam juntos, com o mesmo tempo e curva — assim nunca se sobrepõem.
  gsap.set('.contact__footer', { opacity: 0 });
  const tl = gsap.timeline({ paused: true });
  KEYS.forEach((k) => {
    tl.fromTo(to(k),
      { x: () => delta[k].x, y: () => delta[k].y, scale: () => delta[k].s, opacity: () => delta[k].o },
      { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.85, ease: 'power3.inOut', immediateRender: false }, 0);
  });
  tl.fromTo('.contact__footer', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, immediateRender: false }, 0.5);
  let inS4 = false;
  ScrollTrigger.create({
    trigger: '#contato', start: 'top 70%',
    onEnter: () => {
      if (inS4 || collapsing) return; // nunca durante o encolhimento do painel
      // rolagem rápida com os detalhes abertos: em vez de cair na S4, encolhe o
      // painel e leva a pessoa ao início da S3
      if (open) { closeDetails(sobreEl); return; }
      inS4 = true;
      measure(); tl.invalidate(); swap(true);
      if ($('#contato').getBoundingClientRect().top < 80) { tl.progress(1); return; } // já está na S4
      tl.timeScale(1).restart();
      if (lenis) lenis.scrollTo('#contato', { duration: 0.85, easing: (t) => 1 - Math.pow(1 - t, 4), lock: true });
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
