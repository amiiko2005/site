const header = document.getElementById('header');
const burger = document.getElementById('burger');
const nav = document.getElementById('nav');
const lightbox = document.getElementById('lightbox');
const lightboxContent = document.getElementById('lightboxContent');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.getElementById('lightboxClose');
const lightboxPrev = document.getElementById('lightboxPrev');
const lightboxNext = document.getElementById('lightboxNext');
const galleryTrack = document.getElementById('galleryTrack');
const scrollProgress = document.getElementById('scrollProgress');
const navLinks = document.querySelectorAll('.nav__link[data-section]');

let galleryItems = [];
let galleryImages = [];
let currentImageIndex = 0;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildGalleryImages(items = galleryItems) {
  return Array.from(items).map((item) => {
    const img = item.querySelector('img.site-photo');
    const alt = img?.alt || 'Наша работа';
    const src = img?.getAttribute('src') || '';
    const visual = src
      ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" class="lightbox__img site-photo">`
      : item.querySelector('.img-placeholder')?.outerHTML || '';
    return { visual, alt, caption: alt };
  });
}

function createGalleryItem(item, index) {
  const article = document.createElement('div');
  article.className = 'gallery-row__item reveal gallery__item';
  article.dataset.index = String(index);
  article.innerHTML = `
    <img src="${escapeHtml(item.file)}" alt="${escapeHtml(item.alt || 'Наша работа')}" class="gallery-row__img site-photo" loading="lazy">
    <div class="img-placeholder img-placeholder--gallery-row"><span class="img-placeholder__mark">?</span></div>
  `;
  article.addEventListener('click', () => openLightbox(index));
  return article;
}

function bindLightboxHandlers() {
  galleryImages = buildGalleryImages();
}

async function fetchGalleryData() {
  const sources = ['api/gallery.php', 'data/gallery.json'];

  for (const source of sources) {
    try {
      const response = await fetch(source, { cache: 'no-store' });
      if (!response.ok) continue;
      const data = await response.json();
      const items = data.gallery?.items || data.items;
      if (Array.isArray(items)) return items;
    } catch {
      /* try next source */
    }
  }

  return [];
}

async function initGallery() {
  if (!galleryTrack) return;

  const items = await fetchGalleryData();
  galleryTrack.innerHTML = '';

  items.forEach((item, index) => {
    galleryTrack.appendChild(createGalleryItem(item, index));
  });

  galleryItems = [...galleryTrack.querySelectorAll('.gallery__item')];
  bindLightboxHandlers();
  initSitePhotos();

  galleryItems.forEach((item) => {
    revealObserver.observe(item);
  });
}

/* Scroll */
window.addEventListener('scroll', () => {
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  scrollProgress.style.width = `${docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0}%`;

  const sections = [...navLinks].map(link => ({
    id: link.dataset.section,
    el: document.getElementById(link.dataset.section)
  })).filter(s => s.el);

  let current = sections[0]?.id;
  sections.forEach(({ id, el }) => {
    if (window.scrollY >= el.offsetTop - 120) current = id;
  });

  navLinks.forEach(link => {
    link.classList.toggle('active', link.dataset.section === current);
  });
});

/* Burger */
if (burger && nav) {
  const navBackdrop = document.getElementById('navBackdrop');

  const setMenuOpen = (open) => {
    nav.classList.toggle('open', open);
    burger.classList.toggle('active', open);
    navBackdrop?.classList.toggle('active', open);
    document.body.classList.toggle('menu-open', open);
  };

  burger.addEventListener('click', () => setMenuOpen(!nav.classList.contains('open')));

  nav.querySelectorAll('.nav__link').forEach(link => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  navBackdrop?.addEventListener('click', () => setMenuOpen(false));
}

/* Reveal on scroll */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      setTimeout(() => entry.target.classList.add('visible'), i * 80);
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* Counter animation */
function animateCounter(el) {
  const target = parseFloat(el.dataset.count);
  const decimal = parseInt(el.dataset.decimal || '0', 10);
  const duration = 1800;
  const start = performance.now();

  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = target * eased;
    el.textContent = decimal ? value.toFixed(decimal) : Math.floor(value);
    if (progress < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

const statsObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll('[data-count]').forEach(animateCounter);
      statsObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

const heroExtra = document.querySelector('.hero-extra');
if (heroExtra) statsObserver.observe(heroExtra);

/* Lightbox */
function openLightbox(index) {
  if (!lightbox || !lightboxContent) return;
  currentImageIndex = index;
  lightboxContent.innerHTML = galleryImages[index].visual;
  lightboxContent.setAttribute('aria-label', galleryImages[index].alt);
  if (lightboxCaption) lightboxCaption.textContent = galleryImages[index].caption;
  lightbox.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  lightbox.classList.remove('active');
  document.body.style.overflow = '';
}

function showImage(dir) {
  if (!lightboxContent) return;
  currentImageIndex = (currentImageIndex + dir + galleryImages.length) % galleryImages.length;
  lightboxContent.innerHTML = galleryImages[currentImageIndex].visual;
  lightboxContent.setAttribute('aria-label', galleryImages[currentImageIndex].alt);
  if (lightboxCaption) lightboxCaption.textContent = galleryImages[currentImageIndex].caption;
}

if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
if (lightboxPrev) lightboxPrev.addEventListener('click', () => showImage(-1));
if (lightboxNext) lightboxNext.addEventListener('click', () => showImage(1));
if (lightbox) lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });

/* Site photos — hide placeholder when image loads */
function initSitePhotos() {
  document.querySelectorAll('.site-photo').forEach((img) => {
    const markLoaded = () => {
      img.classList.add('is-loaded');
      const media = img.closest('.services-photo-card__media, .fleet-showcase__thumb-media, .gallery-row__item, .review-card__avatar--photo');
      media?.classList.add('has-photo');
    };
    if (img.complete && img.naturalWidth > 0) markLoaded();
    else {
      img.addEventListener('load', markLoaded, { once: true });
      img.addEventListener('error', () => img.classList.add('is-error'), { once: true });
    }
  });
}

initSitePhotos();

/* Fleet showcase */
const FLEET_DATA = [
  {
    title: 'Газель 1,5 тонны',
    desc: 'Студия, однушка, небольшие перевозки по городу и краю',
    badge: '',
    specs: [['Длина', '3 м'], ['Ширина', '1,95 м'], ['Высота', '1,6 м']]
  },
  {
    title: 'Газель 3 тонны',
    desc: 'Двушка, частичная загрузка, перевозка мебели и техники',
    badge: 'Хит',
    specs: [['Длина', '4,2 м'], ['Ширина', '2,10 м'], ['Высота', '2,30 м']]
  },
  {
    title: 'Газель 5 тонн',
    desc: 'Трёшка, крупная мебель, офис и межгород',
    badge: '',
    specs: [['Длина', '5–6 м'], ['Ширина', '2,30 м'], ['Высота', '2,30 м']]
  }
];

function setFleetShowcase(index) {
  const data = FLEET_DATA[index];
  if (!data) return;

  const title = document.getElementById('fleetTitle');
  const desc = document.getElementById('fleetDesc');
  const badge = document.getElementById('fleetBadge');
  const specs = document.getElementById('fleetSpecs');

  if (title) title.textContent = data.title;
  if (desc) desc.textContent = data.desc;
  if (badge) {
    badge.textContent = data.badge;
    badge.hidden = !data.badge;
  }
  if (specs) {
    specs.innerHTML = data.specs.map(([label, value]) =>
      `<li><span>${label}</span><strong>${value}</strong></li>`
    ).join('');
  }

  document.querySelectorAll('.fleet-showcase__thumb').forEach((btn, i) => {
    const active = i === index;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });
}

document.querySelectorAll('.fleet-showcase__thumb').forEach((btn) => {
  btn.addEventListener('click', () => setFleetShowcase(Number(btn.dataset.fleetIndex)));
});

/* Services slider */
const servicesTrack = document.getElementById('servicesTrack');
const servicesPrev = document.getElementById('servicesPrev');
const servicesNext = document.getElementById('servicesNext');

function getServicesStep() {
  const page = servicesTrack?.querySelector('.services-slider__page');
  if (!page) return servicesTrack?.clientWidth || 320;
  return page.offsetWidth + 20;
}

servicesPrev?.addEventListener('click', () => {
  servicesTrack?.scrollBy({ left: -getServicesStep(), behavior: 'smooth' });
});

servicesNext?.addEventListener('click', () => {
  servicesTrack?.scrollBy({ left: getServicesStep(), behavior: 'smooth' });
});

/* Gallery slider */
const galleryPrev = document.getElementById('galleryPrev');
const galleryNext = document.getElementById('galleryNext');

function getGalleryStep() {
  const item = galleryTrack?.querySelector('.gallery-row__item');
  if (!item) return 320;
  const gap = parseFloat(getComputedStyle(galleryTrack).gap) || 16;
  return item.offsetWidth + gap;
}

galleryPrev?.addEventListener('click', () => {
  galleryTrack?.scrollBy({ left: -getGalleryStep(), behavior: 'smooth' });
});

galleryNext?.addEventListener('click', () => {
  galleryTrack?.scrollBy({ left: getGalleryStep(), behavior: 'smooth' });
});

document.addEventListener('keydown', (e) => {
  if (!lightbox.classList.contains('active')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') showImage(-1);
  if (e.key === 'ArrowRight') showImage(1);
});

/* Reviews slider */
const reviewsTrack = document.getElementById('reviewsTrack');
const reviewsPrev = document.getElementById('reviewsPrev');
const reviewsNext = document.getElementById('reviewsNext');
const reviewsDots = document.getElementById('reviewsDots');
const reviewForm = document.getElementById('reviewForm');
const REVIEWS_STORAGE_KEY = 'pereezdPublishedReviews';

let reviewIndex = 0;

function getReviewCards() {
  return reviewsTrack ? [...reviewsTrack.querySelectorAll('.review-card')] : [];
}

function getReviewStep() {
  const card = getReviewCards()[0];
  return card ? card.offsetWidth + 20 : 320;
}

function updateReviewDots() {
  if (!reviewsDots || !reviewsTrack) return;
  const cards = getReviewCards();
  reviewsDots.innerHTML = '';
  cards.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = `reviews-slider__dot${i === reviewIndex ? ' active' : ''}`;
    dot.setAttribute('aria-label', `Отзыв ${i + 1}`);
    dot.addEventListener('click', () => scrollToReview(i));
    reviewsDots.appendChild(dot);
  });
}

function scrollToReview(index) {
  if (!reviewsTrack) return;
  const cards = getReviewCards();
  reviewIndex = Math.max(0, Math.min(index, cards.length - 1));
  reviewsTrack.scrollTo({ left: reviewIndex * getReviewStep(), behavior: 'smooth' });
  updateReviewDots();
}

function formatReviewDate(date = new Date()) {
  const months = [
    'январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
    'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'
  ];
  return `${months[date.getMonth()]} ${date.getFullYear()}`;
}

function renderStars(rating) {
  return '★'.repeat(rating) + '☆'.repeat(5 - rating);
}

function getInitial(name) {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
}

function createReviewCard({ name, text, rating, service, dateLabel }) {
  const article = document.createElement('article');
  article.className = 'review-card review-card--user';
  article.dataset.userReview = 'true';

  const meta = service
    ? `${service} · ${dateLabel}`
    : `Отзыв клиента · ${dateLabel}`;

  article.innerHTML = `
    <div class="review-card__quote">"</div>
    <div class="review-card__stars" aria-label="Оценка ${rating} из 5">${renderStars(rating)}</div>
    <p class="review-card__text"></p>
    <div class="review-card__author">
      <div class="review-card__avatar"></div>
      <div><strong></strong><span></span></div>
    </div>
  `;

  article.querySelector('.review-card__text').textContent = text;
  article.querySelector('.review-card__avatar').textContent = getInitial(name);
  article.querySelector('strong').textContent = name.trim();
  article.querySelector('.review-card__author span').textContent = meta;

  return article;
}

function loadPublishedReviews() {
  if (!reviewsTrack) return;
  const sanitize = window.SiteSecurity?.sanitizeText || ((value, max) => String(value || '').trim().slice(0, max));
  try {
    const saved = JSON.parse(localStorage.getItem(REVIEWS_STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) return;
    saved.forEach((review) => {
      const rating = Number(review?.rating);
      const name = sanitize(review?.name, 60);
      const text = sanitize(review?.text, 600);
      const service = sanitize(review?.service, 80);
      const dateLabel = sanitize(review?.dateLabel, 40);
      if (!name || !text || rating < 4 || rating > 5) return;
      reviewsTrack.prepend(createReviewCard({ name, text, rating, service, dateLabel }));
    });
  } catch {
    localStorage.removeItem(REVIEWS_STORAGE_KEY);
  }
}

function savePublishedReview(review) {
  const sanitize = window.SiteSecurity?.sanitizeText || ((value, max) => String(value || '').trim().slice(0, max));
  const safeReview = {
    name: sanitize(review.name, 60),
    text: sanitize(review.text, 600),
    service: sanitize(review.service, 80),
    rating: Math.min(5, Math.max(1, Number(review.rating) || 0)),
    dateLabel: sanitize(review.dateLabel, 40)
  };
  let saved = [];
  try {
    saved = JSON.parse(localStorage.getItem(REVIEWS_STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) saved = [];
  } catch {
    saved = [];
  }
  saved.unshift(safeReview);
  localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(saved.slice(0, 30)));
}

if (reviewsTrack) {
  loadPublishedReviews();

  reviewsPrev?.addEventListener('click', () => scrollToReview(reviewIndex - 1));
  reviewsNext?.addEventListener('click', () => scrollToReview(reviewIndex + 1));

  reviewsTrack.addEventListener('scroll', () => {
    reviewIndex = Math.round(reviewsTrack.scrollLeft / getReviewStep());
    reviewsDots?.querySelectorAll('.reviews-slider__dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === reviewIndex);
    });
  });

  updateReviewDots();
}

/* Review form */
if (reviewForm && reviewsTrack) {
  const reviewRating = document.getElementById('reviewRating');
  const reviewStarsHint = document.getElementById('reviewStarsHint');
  const reviewFormMessage = document.getElementById('reviewFormMessage');
  const starButtons = [...reviewForm.querySelectorAll('.review-form__star')];

  function setRating(value) {
    reviewRating.value = String(value);
    starButtons.forEach((btn) => {
      const active = Number(btn.dataset.value) <= value;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    reviewStarsHint.textContent = `Выбрано: ${value} из 5`;
    reviewStarsHint.classList.remove('is-error');
  }

  starButtons.forEach((btn) => {
    btn.addEventListener('click', () => setRating(Number(btn.dataset.value)));

    btn.addEventListener('mouseenter', () => {
      const hoverValue = Number(btn.dataset.value);
      starButtons.forEach((star) => {
        star.classList.toggle('is-hover', Number(star.dataset.value) <= hoverValue);
      });
    });

    btn.addEventListener('mouseleave', () => {
      starButtons.forEach((star) => star.classList.remove('is-hover'));
    });
  });

  function showReviewMessage(text, type) {
    reviewFormMessage.hidden = false;
    reviewFormMessage.textContent = text;
    reviewFormMessage.className = `review-form__message review-form__message--${type}`;
  }

  reviewForm.addEventListener('submit', (e) => {
    e.preventDefault();
    reviewFormMessage.hidden = true;

    const sec = window.SiteSecurity;

    if (sec?.isHoneypotFilled(reviewForm)) {
      return;
    }

    if (sec && !sec.checkFormTiming(reviewForm, 3)) {
      showReviewMessage('Подождите несколько секунд и попробуйте снова.', 'error');
      return;
    }

    if (sec && !sec.checkRateLimit('review_form', 60000)) {
      showReviewMessage('Слишком частые отправки. Попробуйте через минуту.', 'error');
      return;
    }

    const sanitize = sec?.sanitizeText || ((value, max) => String(value || '').trim().slice(0, max));
    const name = sanitize(reviewForm.name.value, 60);
    const text = sanitize(reviewForm.text.value, 600);
    const service = sanitize(reviewForm.service.value, 80);
    const rating = Number(reviewRating.value);

    if (!rating) {
      reviewStarsHint.textContent = 'Поставьте оценку — это обязательное поле';
      reviewStarsHint.classList.add('is-error');
      reviewStarsHint.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (!name || !text) {
      showReviewMessage('Заполните имя и текст отзыва.', 'error');
      return;
    }

    const submitBtn = reviewForm.querySelector('[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Отправка…';

    setTimeout(() => {
      if (rating >= 4) {
        const review = {
          name,
          text,
          rating,
          service,
          dateLabel: formatReviewDate()
        };

        savePublishedReview(review);
        reviewsTrack.prepend(createReviewCard(review));
        reviewIndex = 0;
        updateReviewDots();
        reviewsTrack.scrollTo({ left: 0, behavior: 'smooth' });

        showReviewMessage('Спасибо! Ваш отзыв опубликован на сайте.', 'success');
      } else {
        showReviewMessage(
          'Спасибо! Отзыв отправлен на проверку модератору и не будет опубликован автоматически.',
          'moderation'
        );
      }

      reviewForm.reset();
      reviewRating.value = '';
      starButtons.forEach((btn) => {
        btn.classList.remove('is-active', 'is-hover');
        btn.removeAttribute('aria-pressed');
      });
      reviewStarsHint.textContent = 'Выберите оценку — обязательное поле';
      reviewStarsHint.classList.remove('is-error');

      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }, 500);
  });
}

/* ===== FUN FEATURES ===== */

const themeToggle = document.getElementById('themeToggle');
const savedTheme = localStorage.getItem('theme');

if (themeToggle) {
  if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    themeToggle.textContent = '☀️';
  }

  themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      themeToggle.textContent = '🌙';
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      themeToggle.textContent = '☀️';
      localStorage.setItem('theme', 'dark');
    }
  });
} else if (savedTheme === 'dark') {
  document.documentElement.removeAttribute('data-theme');
  localStorage.setItem('theme', 'light');
}

const stressSlider = document.getElementById('stressSlider');
const stressEmoji = document.getElementById('stressEmoji');
const stressText = document.getElementById('stressText');

const stressLevels = [
  { max: 20, emoji: '😎', text: 'Вы спокойны как удав — мы просто подтвердим детали!' },
  { max: 40, emoji: '🙂', text: 'Лёгкий переезд — пара часов и вы на новом месте.' },
  { max: 60, emoji: '😐', text: 'Нормально волнуетесь — мы делаем 500+ переездов в год.' },
  { max: 80, emoji: '😰', text: 'Не переживайте — мы заберём весь стресс на себя!' },
  { max: 100, emoji: '🤯', text: 'SOS! Срочно звоните — спасём вас от переезда!' }
];

stressSlider.addEventListener('input', () => {
  const val = parseInt(stressSlider.value, 10);
  const level = stressLevels.find(l => val <= l.max);
  stressEmoji.textContent = level.emoji;
  stressText.textContent = level.text;
  stressEmoji.classList.remove('bounce');
  void stressEmoji.offsetWidth;
  stressEmoji.classList.add('bounce');
});

const scrollTruck = document.getElementById('scrollTruck');
const truckBody = scrollTruck?.querySelector('.scroll-truck__body');
let scrollTruckRaf = null;

function updateScrollTruck() {
  scrollTruckRaf = null;
  if (!truckBody) return;

  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? window.scrollY / docHeight : 0;
  const maxX = window.innerWidth - 60;
  const x = pct * maxX - 10;

  truckBody.style.transform = `translate3d(${x}px, 0, 0) scaleX(-1)`;
}

window.addEventListener('scroll', () => {
  if (!scrollTruckRaf) scrollTruckRaf = requestAnimationFrame(updateScrollTruck);
}, { passive: true });

window.addEventListener('resize', updateScrollTruck);
updateScrollTruck();

/* Scroll to top — mobile */
const scrollTopBtn = document.getElementById('scrollTop');
const mobileScrollTopMq = window.matchMedia('(max-width: 768px)');
let scrollTopRaf = null;

function updateScrollTopBtn() {
  scrollTopRaf = null;
  if (!scrollTopBtn) return;

  if (!mobileScrollTopMq.matches || window.scrollY < 320) {
    scrollTopBtn.classList.remove('is-visible');
    scrollTopBtn.hidden = true;
    return;
  }

  scrollTopBtn.hidden = false;
  scrollTopBtn.classList.add('is-visible');
}

scrollTopBtn?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

window.addEventListener('scroll', () => {
  if (!scrollTopRaf) scrollTopRaf = requestAnimationFrame(updateScrollTopBtn);
}, { passive: true });

window.addEventListener('resize', updateScrollTopBtn);
updateScrollTopBtn();

const heroCollage = document.getElementById('heroCollage');
if (heroCollage && window.matchMedia('(min-width: 769px)').matches) {
  document.addEventListener('mousemove', (e) => {
    const x = (e.clientX / window.innerWidth - 0.5) * 16;
    const y = (e.clientY / window.innerHeight - 0.5) * 12;
    heroCollage.style.transform = `perspective(800px) rotateY(${x * 0.3}deg) rotateX(${-y * 0.3}deg) translate(${x}px, ${y}px)`;
  });
}

const confettiCanvas = document.getElementById('confettiCanvas');
const confettiCtx = confettiCanvas.getContext('2d');
let confettiPieces = [];
let confettiRunning = false;

function resizeConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}

resizeConfetti();
window.addEventListener('resize', resizeConfetti);

function launchConfetti() {
  const colors = ['#ffcc00', '#ffe066', '#2b2b2b', '#ffffff', '#f5b041', '#666666'];
  confettiPieces = Array.from({ length: 120 }, () => ({
    x: Math.random() * confettiCanvas.width,
    y: -20 - Math.random() * 200,
    w: 6 + Math.random() * 8,
    h: 4 + Math.random() * 6,
    color: colors[Math.floor(Math.random() * colors.length)],
    vx: (Math.random() - 0.5) * 4,
    vy: 2 + Math.random() * 4,
    rot: Math.random() * 360,
    vr: (Math.random() - 0.5) * 10
  }));
  if (!confettiRunning) {
    confettiRunning = true;
    animateConfetti();
  }
}

function animateConfetti() {
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiPieces = confettiPieces.filter(p => p.y < confettiCanvas.height + 20);
  confettiPieces.forEach(p => {
    p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.rot += p.vr;
    confettiCtx.save();
    confettiCtx.translate(p.x, p.y);
    confettiCtx.rotate(p.rot * Math.PI / 180);
    confettiCtx.fillStyle = p.color;
    confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    confettiCtx.restore();
  });
  if (confettiPieces.length > 0) requestAnimationFrame(animateConfetti);
  else { confettiRunning = false; confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height); }
}

const logo = document.getElementById('logo');
const secretModal = document.getElementById('secretModal');
let logoClicks = 0, logoTimer;

logo.addEventListener('click', (e) => {
  e.preventDefault();
  logoClicks++;
  clearTimeout(logoTimer);
  logoTimer = setTimeout(() => { logoClicks = 0; }, 2000);
  if (logoClicks >= 5) {
    logoClicks = 0;
    secretModal.classList.add('active');
    launchConfetti();
    document.body.style.overflow = 'hidden';
  }
});

document.getElementById('secretClose').addEventListener('click', () => {
  secretModal.classList.remove('active');
  document.body.style.overflow = '';
});

document.getElementById('secretCopy').addEventListener('click', () => {
  navigator.clipboard.writeText('PEREEZD15').then(() => {
    const btn = document.getElementById('secretCopy');
    btn.textContent = 'Скопировано ✓';
    setTimeout(() => { btn.textContent = 'Скопировать код'; }, 2000);
  });
});

secretModal.addEventListener('click', (e) => {
  if (e.target === secretModal) {
    secretModal.classList.remove('active');
    document.body.style.overflow = '';
  }
});

const gameModal = document.getElementById('gameModal');
const gameArena = document.getElementById('gameArena');
const gameScore = document.getElementById('gameScore');
const gameMiss = document.getElementById('gameMiss');
const gameTimer = document.getElementById('gameTimer');
const gameStart = document.getElementById('gameStart');

let gameActive = false, score = 0, misses = 0, timeLeft = 30;
let spawnInterval, timerInterval;

document.getElementById('gameBtn').addEventListener('click', () => {
  gameModal.classList.add('active');
  document.body.style.overflow = 'hidden';
});

document.getElementById('gameClose').addEventListener('click', closeGame);
gameModal.addEventListener('click', (e) => { if (e.target === gameModal) closeGame(); });

function closeGame() {
  gameModal.classList.remove('active');
  document.body.style.overflow = '';
  stopGame();
}

function stopGame() {
  gameActive = false;
  clearInterval(spawnInterval);
  clearInterval(timerInterval);
  gameArena.classList.remove('playing');
  gameArena.querySelectorAll('.game-box, .game__over').forEach(el => el.remove());
  gameStart.textContent = 'Играть!';
  gameStart.disabled = false;
}

function spawnBox() {
  if (!gameActive) return;
  const box = document.createElement('div');
  box.className = 'game-box';
  box.textContent = '📦';
  box.style.left = `${10 + Math.random() * (gameArena.offsetWidth - 50)}px`;
  box.style.animationDuration = `${1.8 + Math.random() * 1.5}s`;
  box.addEventListener('click', () => {
    if (box.classList.contains('caught')) return;
    box.classList.add('caught');
    score++;
    gameScore.textContent = score;
    setTimeout(() => box.remove(), 300);
  });
  box.addEventListener('animationend', () => {
    if (!box.classList.contains('caught') && gameActive) {
      misses++;
      gameMiss.textContent = misses;
      box.remove();
      if (misses >= 3) endGame(false);
    }
  });
  gameArena.appendChild(box);
}

function endGame(won) {
  stopGame();
  const over = document.createElement('div');
  over.className = 'game__over';
  over.innerHTML = won
    ? `<strong>${score}</strong><p>Отлично! Вы — супер-грузчик 🏆</p>`
    : `<p>Game Over 😅</p><p>Очки: <strong>${score}</strong></p><p>Зато переезд мы сделаем за вас!</p>`;
  gameArena.appendChild(over);
  if (won || score >= 10) launchConfetti();
}

gameStart.addEventListener('click', () => {
  if (gameActive) return;
  gameArena.querySelectorAll('.game-box, .game__over').forEach(el => el.remove());
  score = 0; misses = 0; timeLeft = 30;
  gameScore.textContent = '0';
  gameMiss.textContent = '0';
  gameTimer.textContent = '30';
  gameActive = true;
  gameArena.classList.add('playing');
  gameStart.textContent = 'Игра идёт...';
  gameStart.disabled = true;
  spawnInterval = setInterval(spawnBox, 700);
  spawnBox();
  timerInterval = setInterval(() => {
    timeLeft--;
    gameTimer.textContent = timeLeft;
    if (timeLeft <= 0) endGame(true);
  }, 1000);
});

/* Hero messengers dropdown */
const MESSENGER_LINKS = {
  telegram: {
    title: 'Telegram',
    app: 'tg://resolve?phone=79333352109',
    web: 'https://t.me/+79333352109'
  },
  max: {
    title: 'MAX',
    app: 'https://max.ru/u/f9LHodD0cOLy2ge0COAM4ooB7Qe2swKgPES74KLC7r_2fg0cbao0xTDts3U',
    web: 'https://max.ru/u/f9LHodD0cOLy2ge0COAM4ooB7Qe2swKgPES74KLC7r_2fg0cbao0xTDts3U'
  }
};

const messengerModal = document.getElementById('messengerModal');
const messengerModalClose = document.getElementById('messengerModalClose');
const messengerModalTitle = document.getElementById('messengerModalTitle');
const messengerAppBtn = document.getElementById('messengerAppBtn');
const messengerWebBtn = document.getElementById('messengerWebBtn');
let activeMessenger = null;

function closeMessengerModal() {
  messengerModal?.classList.remove('active');
  messengerModal?.setAttribute('aria-hidden', 'true');
  activeMessenger = null;
}

function openMessengerModal(type) {
  const data = MESSENGER_LINKS[type];
  if (!data || !messengerModal) return;

  activeMessenger = data;
  if (messengerModalTitle) messengerModalTitle.textContent = data.title;
  messengerModal.classList.add('active');
  messengerModal.setAttribute('aria-hidden', 'false');
}

document.querySelectorAll('[data-messenger-open]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    window.closeHeroMessengers?.();
    openMessengerModal(el.dataset.messengerOpen);
  });
});

messengerModalClose?.addEventListener('click', closeMessengerModal);

messengerModal?.addEventListener('click', (e) => {
  if (e.target === messengerModal) closeMessengerModal();
});

messengerAppBtn?.addEventListener('click', () => {
  if (!activeMessenger) return;
  window.location.href = activeMessenger.app;
  closeMessengerModal();
});

messengerWebBtn?.addEventListener('click', () => {
  if (!activeMessenger) return;
  window.open(activeMessenger.web, '_blank', 'noopener,noreferrer');
  closeMessengerModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && messengerModal?.classList.contains('active')) {
    closeMessengerModal();
  }
});

const heroMessengersBtn = document.getElementById('heroMessengersBtn');
const heroMessengersMenu = document.getElementById('heroMessengersMenu');

if (heroMessengersBtn && heroMessengersMenu) {
  const heroMessengersWrap = heroMessengersBtn.closest('.hero__messengers');
  const heroSection = heroMessengersBtn.closest('.hero');

  const positionHeroMessengersMenu = () => {
    if (heroMessengersMenu.hidden) return;

    const rect = heroMessengersBtn.getBoundingClientRect();
    const gap = 6;
    const menuWidth = Math.max(rect.width, 196);

    heroMessengersMenu.style.position = 'fixed';
    heroMessengersMenu.style.top = `${rect.bottom + gap}px`;
    heroMessengersMenu.style.left = `${rect.left}px`;
    heroMessengersMenu.style.width = `${menuWidth}px`;
    heroMessengersMenu.style.zIndex = '220';
  };

  const resetHeroMessengersMenu = () => {
    heroMessengersMenu.style.position = '';
    heroMessengersMenu.style.top = '';
    heroMessengersMenu.style.left = '';
    heroMessengersMenu.style.width = '';
    heroMessengersMenu.style.zIndex = '';
    heroSection?.classList.remove('hero--messengers-open');
  };

  const closeHeroMessengers = () => {
    heroMessengersMenu.hidden = true;
    heroMessengersBtn.setAttribute('aria-expanded', 'false');
    heroMessengersWrap?.classList.remove('is-open');
    resetHeroMessengersMenu();
  };

  window.closeHeroMessengers = closeHeroMessengers;

  const openHeroMessengers = () => {
    heroMessengersMenu.hidden = false;
    heroMessengersBtn.setAttribute('aria-expanded', 'true');
    heroMessengersWrap?.classList.add('is-open');
    heroSection?.classList.add('hero--messengers-open');
    positionHeroMessengersMenu();
  };

  heroMessengersBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (heroMessengersMenu.hidden) {
      openHeroMessengers();
    } else {
      closeHeroMessengers();
    }
  });

  document.addEventListener('click', closeHeroMessengers);
  heroMessengersMenu.addEventListener('click', (e) => e.stopPropagation());

  window.addEventListener('resize', positionHeroMessengersMenu);
  window.addEventListener('scroll', positionHeroMessengersMenu, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeHeroMessengers();
  });
}

initGallery();

