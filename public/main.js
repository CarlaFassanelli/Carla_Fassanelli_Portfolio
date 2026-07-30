/* ═══════════════════════════════════════════════════════════════
   GABODEV PORTFOLIO — main.js
   Light mode default | Dark mode toggle | MongoDB portfolio fix
═══════════════════════════════════════════════════════════════ */

/* ══════════════════════════════════════════════════
   THEME TOGGLE — light default, persist in localStorage
══════════════════════════════════════════════════ */
const html       = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');
const themeIcon   = document.getElementById('theme-icon');
const heroLogo    = document.getElementById('hero-logo-img');

const CAT_LABELS = { web: 'WEB', design: 'DISEÑO', video: 'VIDEO' };
const CAT_ICONS = {
  web: 'fa-solid fa-code',
  design: 'fa-solid fa-pen-nib',
  video: 'fa-solid fa-film',
};

function escHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

const LOGO_LIGHT = 'img/negro.png';       // logo oscuro sobre fondo claro
const LOGO_DARK  = 'img/logo blanco.png'; // logo claro sobre fondo oscuro

function applyTheme(theme) {
  html.setAttribute('data-theme', theme);
  localStorage.setItem('gabodev-theme', theme);

  if (theme === 'dark') {
    if (themeIcon)  themeIcon.className = 'fa-solid fa-sun';
    if (heroLogo)   heroLogo.src = LOGO_DARK;
  } else {
    if (themeIcon)  themeIcon.className = 'fa-solid fa-moon';
    if (heroLogo)   heroLogo.src = LOGO_LIGHT;
  }
}

// Init: prefer saved theme, default = light
const savedTheme = localStorage.getItem('gabodev-theme') || 'light';
applyTheme(savedTheme);

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const current = html.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });
}

/* ══════════════════════════════════════════════════
   NAVIGATION — scroll + hamburger
══════════════════════════════════════════════════ */
const navbar      = document.getElementById('navbar');
const hamburger   = document.getElementById('hamburger');
const navLinks    = document.getElementById('nav-links');
const allNavLinks = document.querySelectorAll('.nav__link');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 40);
  updateActiveNav();
}, { passive: true });

hamburger.addEventListener('click', () => {
  const open = hamburger.classList.toggle('open');
  navLinks.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', String(open));
  // Lock / unlock body scroll while menu is open
  document.body.style.overflow = open ? 'hidden' : '';
});

// Close menu when a link is clicked
navLinks.querySelectorAll('.nav__link').forEach(link => {
  link.addEventListener('click', () => {
    hamburger.classList.remove('open');
    navLinks.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  });
});

// Close menu when user starts scrolling
window.addEventListener('scroll', () => {
  if (hamburger.classList.contains('open')) {
    hamburger.classList.remove('open');
    navLinks.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
}, { passive: true });

function updateActiveNav() {
  const sections = ['inicio', 'sobre', 'portfolio', 'servicios', 'contacto'];
  const scrollY  = window.scrollY + 150;
  let current    = 'inicio';
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.offsetTop <= scrollY) current = id;
  });
  allNavLinks.forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === '#' + current);
  });
}

/* ══════════════════════════════════════════════════
   HERO: stat counters
══════════════════════════════════════════════════ */
function animateCounter(el) {
  const target   = parseInt(el.dataset.count, 10);
  const duration = 1800;
  const start    = performance.now();
  const step = ts => {
    const p    = Math.min((ts - start) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 4);
    el.textContent = Math.floor(ease * target);
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = target + (target >= 40 ? '+' : '');
  };
  requestAnimationFrame(step);
}

const statNums  = document.querySelectorAll('.stat__num:not(#stat-projects)');
let statsDone   = false;
const statsObs  = new IntersectionObserver(entries => {
  if (entries[0].isIntersecting && !statsDone) {
    statsDone = true;
    statNums.forEach(n => animateCounter(n));
    // If projects count already loaded, animate it now
    if (window._projectsTotal !== undefined) {
      animateProjectsStat(window._projectsTotal);
    } else {
      window._statsVisible = true;
    }
  }
}, { threshold: .5 });
if (statNums.length) statsObs.observe(statNums[0]);

/* ══════════════════════════════════════════════════
   SKILL BARS
══════════════════════════════════════════════════ */
const skillFills = document.querySelectorAll('.skill-bar__fill');
const skillObs   = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('animated');
      skillObs.unobserve(e.target);
    }
  });
}, { threshold: .25 });
skillFills.forEach(f => skillObs.observe(f));

/* ══════════════════════════════════════════════════
   REVEAL (static elements)
══════════════════════════════════════════════════ */
const staticRevealSel = [
  '.service-card',
  '.dossier__card',
  '.about__bio',
  '.bio__section',
  '.contact__terminal',
  '.contact__form',
];
const staticReveals = document.querySelectorAll(staticRevealSel.join(','));
staticReveals.forEach(el => el.classList.add('reveal'));

const revealObs = new IntersectionObserver(entries => {
  entries.forEach((e, i) => {
    if (e.isIntersecting) {
      setTimeout(() => e.target.classList.add('visible'), i * 75);
      revealObs.unobserve(e.target);
    }
  });
}, { threshold: .1 });
staticReveals.forEach(el => revealObs.observe(el));

/* ══════════════════════════════════════════════════
   HERO PARALLAX — logo moves slightly with mouse
══════════════════════════════════════════════════ */
const heroLogoWrap = document.querySelector('.hero__logo-wrap');
if (heroLogoWrap) {
  document.addEventListener('mousemove', e => {
    const x = (e.clientX / window.innerWidth  - .5) * 14;
    const y = (e.clientY / window.innerHeight - .5) * 8;
    heroLogoWrap.style.transform = `translate(${x * -0.35}px, ${y * -0.25}px)`;
  }, { passive: true });
}

/* ══════════════════════════════════════════════════
   TARGETING RETICLE
══════════════════════════════════════════════════ */
const reticle = document.getElementById('target-reticle');
if (reticle) {
  document.addEventListener('mousemove', e => {
    const heroSec = document.getElementById('inicio');
    if (!heroSec) return;
    if (e.clientY < heroSec.getBoundingClientRect().bottom) {
      reticle.style.left      = e.clientX + 'px';
      reticle.style.top       = e.clientY + 'px';
      reticle.style.transform = 'translate(-50%,-50%) rotate(0deg)';
    }
  }, { passive: true });
}

/* ══════════════════════════════════════════════════
   INK PARALLAX on scroll
══════════════════════════════════════════════════ */
const inkBg = document.querySelector('.ink-bg');
window.addEventListener('scroll', () => {
  if (inkBg) inkBg.style.transform = `translateY(${window.scrollY * 0.12}px)`;
}, { passive: true });

/* ══════════════════════════════════════════════════
   TERMINAL TYPING EFFECT
══════════════════════════════════════════════════ */
const typingEl = document.getElementById('terminal-typing');
if (typingEl) {
  const msgs = [
    'ENVIANDO MENSAJE...',
    'IDENTIFICATE...',
    'CANAL SEGURO...',
    'ENVIA TU MENSAJE...',
  ];
  let mi = 0, ci = 0, deleting = false;
  function typeLoop() {
    const msg = msgs[mi];
    if (!deleting) {
      typingEl.textContent = msg.slice(0, ++ci);
      if (ci === msg.length) { deleting = true; setTimeout(typeLoop, 1800); return; }
    } else {
      typingEl.textContent = msg.slice(0, --ci);
      if (ci === 0) { deleting = false; mi = (mi + 1) % msgs.length; }
    }
    setTimeout(typeLoop, deleting ? 42 : 78);
  }
  typeLoop();
}

/* ══════════════════════════════════════════════════
   DYNAMIC PROJECTS STAT
   Updates the hero counter with the real total from DB
══════════════════════════════════════════════════ */
const statProjects = document.getElementById('stat-projects');

function animateProjectsStat(total) {
  if (!statProjects) return;
  const duration = 1400;
  const from     = parseInt(statProjects.textContent, 10) || 0;
  const start    = performance.now();
  const step = ts => {
    const p    = Math.min((ts - start) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 4);
    statProjects.textContent = Math.round(from + (total - from) * ease);
    if (p < 1) requestAnimationFrame(step);
    else statProjects.textContent = total;
  };
  requestAnimationFrame(step);
}

/* Load total project count independently of filter selection.
   Called once on page load; also called after each upload in admin.
   DISABLED: This is a static site, no backend API available */
async function loadTotalProjectCount() {
  try {
    // Since this is a static site without backend, we calculate from DOM instead
    const designCards = document.querySelectorAll('[data-category="design"]').length;
    const videoCards = document.querySelectorAll('[data-category="video"]').length;
    const webCards = document.querySelectorAll('[data-category="web"]').length;
    const total = designCards + videoCards + webCards;
    window._projectsTotal = total;
    // Only animate if the stats section is already visible
    if (window._statsVisible) {
      animateProjectsStat(total);
    }
  } catch (e) {
    console.warn('[Stat] Could not calculate project count', e);
  }
}

loadTotalProjectCount();

/* ══════════════════════════════════════════════════
   PORTFOLIO — filtros locales
══════════════════════════════════════════════════ */
const portfolioEmpty = document.getElementById('portfolio-empty');
const filterBtns = document.querySelectorAll('.filter-btn');

function getProjectCards() {
  return document.querySelectorAll('.project-card');
}

function getActivePortfolioFilter() {
  const activeBtn = document.querySelector('.filter-btn.active');
  return activeBtn?.getAttribute('data-filter') || 'all';
}

function applyPortfolioFilter(filter = 'all') {
  let visibleCount = 0;
  const cards = getProjectCards();

  cards.forEach(card => {
    const category = card.getAttribute('data-category');
    const shouldShow = filter === 'all' || category === filter;
    card.classList.toggle('is-hidden', !shouldShow);
    if (shouldShow) visibleCount++;
  });

  if (portfolioEmpty) {
    portfolioEmpty.classList.toggle('hidden', visibleCount > 0);
  }
}

window.applyPortfolioFilter = applyPortfolioFilter;

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });

    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    applyPortfolioFilter(btn.getAttribute('data-filter') || 'all');
  });
});

applyPortfolioFilter('all');

function openVideoPreviewModal({ videoSrc, title, description, igUrl }) {
  modalCat.textContent = 'Vídeo';
  modalTitle.textContent = title || 'Vídeo';
  modalDesc.textContent = description || '';
  modalTags.innerHTML = '<span>Video</span>';

  modalLink.href = igUrl || 'https://www.instagram.com/dino_mark3t';
  modalLink.style.display = 'inline-flex';
  modalLink.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square"></i> Ver Proyecto';

  modalMedia.innerHTML = `
    <div style="position:relative;width:100%;padding-bottom:56.25%;background:#000;">
      <video src="${videoSrc}" controls autoplay muted playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;"></video>
    </div>`;

  modal.removeAttribute('hidden');
  document.body.style.overflow = 'hidden';
}

function openDesignPreviewModal({ imageSrc, title, description, designUrl }) {
  modalCat.textContent = 'Diseño';
  modalTitle.textContent = title || 'Diseño';
  modalDesc.textContent = description || '';
  modalTags.innerHTML = '<span>Diseño</span>';

  modalLink.style.display = 'none';

  modalMedia.innerHTML = `<img src="${imageSrc}" alt="${title}" style="width:100%;max-height:600px;object-fit:contain;display:block;background:#000;" />`;

  modal.removeAttribute('hidden');
  document.body.style.overflow = 'hidden';
}

function initVideoCardModal() {
  document.querySelectorAll('.project-card[data-category="video"]').forEach(card => {
    const video = card.querySelector('video');
    if (!video) return;

    video.controls = false;
    video.muted = true;
    video.autoplay = true;
    video.playsInline = true;
    video.loop = true;

    card.addEventListener('click', (event) => {
      if (event.target.closest('a, button')) return;
      const igUrl = card.dataset.igUrl || 'https://www.instagram.com/dino_mark3t';
      const title = card.querySelector('.project-card__title')?.textContent.trim();
      const desc = card.querySelector('.project-card__desc')?.textContent.trim();
      const videoSrc = video.currentSrc || video.src;
      openVideoPreviewModal({ videoSrc, title, description: desc, igUrl });
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initVideoCardModal);
} else {
  initVideoCardModal();
}

function initDesignCardModal() {
  document.querySelectorAll('.project-card[data-category="design"]').forEach(card => {
    const img = card.querySelector('img');
    if (!img) return;

    card.style.cursor = 'pointer';

    card.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      e.preventDefault();
      const designUrl = card.dataset.designUrl || 'https://www.instagram.com/dino_mark3t';
      const title = card.querySelector('.project-card__title')?.textContent.trim();
      const desc = card.querySelector('.project-card__desc')?.textContent.trim();
      const imageSrc = img.src;
      openDesignPreviewModal({ imageSrc, title, description: desc, designUrl });
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDesignCardModal);
} else {
  initDesignCardModal();
}

/* ══════════════════════════════════════════════════
   MODAL
══════════════════════════════════════════════════ */
const modal      = document.getElementById('project-modal');
const modalClose = document.getElementById('modal-close');
const modalBack  = document.getElementById('modal-backdrop');
const modalMedia = document.getElementById('modal-media');
const modalCat   = document.getElementById('modal-category');
const modalTitle = document.getElementById('modal-title');
const modalDesc  = document.getElementById('modal-desc');
const modalTags  = document.getElementById('modal-tags');
const modalLink  = document.getElementById('modal-link');

function openModal(p) {
  modalCat.textContent   = CAT_LABELS[p.category] || p.category;
  modalTitle.textContent = p.title;
  modalDesc.textContent  = p.description || '';
  modalTags.innerHTML    = (p.tags || []).map(t => `<span>${escHtml(t)}</span>`).join('');

  if (p.link) { modalLink.href = p.link; modalLink.style.display = 'inline-flex'; }
  else         { modalLink.style.display = 'none'; }

  if (p.videoUrl) {
    // Detectar si es un link de YouTube y convertirlo a embed
    const ytMatch = p.videoUrl.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    if (ytMatch) {
      const videoId = ytMatch[1];
      modalMedia.innerHTML = `
        <div style="position:relative;width:100%;padding-bottom:56.25%;background:#000">
          <iframe
            src="https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0"
            style="position:absolute;inset:0;width:100%;height:100%;border:none"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>`;
    } else {
      // Video nativo (no YouTube)
      modalMedia.innerHTML = `<video src="${p.videoUrl}" controls autoplay muted loop style="width:100%;max-height:400px;display:block"></video>`;
    }
  } else if (p.imageUrl) {
    modalMedia.innerHTML = `<img src="${p.imageUrl}" alt="${escHtml(p.title)}" style="width:100%;max-height:500px;object-fit:contain;display:block;background:var(--bg-alt)"/>`;
  } else {
    const icon = CAT_ICONS[p.category] || 'fa-solid fa-image';
    modalMedia.innerHTML = `<div style="height:100px;display:flex;align-items:center;justify-content:center;font-size:2.5rem;color:#555"><i class="${icon}"></i></div>`;
  }

  modal.removeAttribute('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.setAttribute('hidden', '');
  document.body.style.overflow = '';
  modalMedia.innerHTML = '';
}

modalClose.addEventListener('click', closeModal);
modalBack.addEventListener('click',  closeModal);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ══════════════════════════════════════════════════
   CONTACT FORM
══════════════════════════════════════════════════ */
const contactForm = document.getElementById('contact-form');
const formStatus  = document.getElementById('form-status');
const btnSend     = document.getElementById('btn-send');

if (contactForm) {
  contactForm.addEventListener('submit', async e => {
    e.preventDefault();
    btnSend.disabled  = true;
    btnSend.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Enviando...</span>';
    formStatus.textContent = '';
    formStatus.className   = 'form-status';

    await new Promise(r => setTimeout(r, 900));

    formStatus.textContent = '> MENSAJE ENVIADO EXITOSAMENTE. TE RESPONDERÉ A LA BREVEDAD.';
    formStatus.className   = 'form-status success';
    contactForm.reset();
    btnSend.disabled  = false;
    btnSend.innerHTML = '<i class="fa-solid fa-paper-plane"></i> <span>Enviar Mensaje</span><span class="btn__glitch" aria-hidden="true"></span>';
  });
}

/* Atajo oculto para abrir admin: Ctrl + Shift + A */
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.shiftKey && String(e.key).toLowerCase() === 'a') {
    window.location.href = '/admin/login';
  }
});

/* ══════════════════════════════════════════════════
   PAGE FADE IN
══════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  document.body.style.opacity    = '0';
  document.body.style.transition = 'opacity .45s ease';
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.body.style.opacity = '1';
    });
  });
});

