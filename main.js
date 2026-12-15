// Configurazione CMS Sanity: lascia projectId vuoto per usare data/products.json in locale.
// Quando colleghi Sanity, compila projectId (es. 'abc12345') e dataset (es. 'production').
const SANITY_CONFIG = {
  projectId: '0x5hj624',
  dataset: 'production',
  apiVersion: '2025-01-01',
};

// Configurazione Web3Forms (gratuito fino a 250 invii/mese, risposta in ~1s, honeypot botcheck).
// Genera la tua chiave gratuita in 20 secondi su https://web3forms.com/#start e incollala qui sotto.
const WEB3FORMS_ACCESS_KEY = '59802de6-a5cf-402e-b6dd-efc4ff6a2916';

const PRODUCTS_PER_PAGE = 6;

const STATUS_LABELS = {
  disponibile: 'Disponibile',
  riservata: 'Riservata',
  venduta: 'Venduta',
};

/* Menu mobile */
const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.querySelector('#site-nav');

function setNavOpen(open) {
  if (!navToggle || !siteNav) return;
  navToggle.setAttribute('aria-expanded', String(open));
  siteNav.classList.toggle('is-open', open);
}

if (navToggle && siteNav) {
  navToggle.addEventListener('click', () => {
    const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
    setNavOpen(!isOpen);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
      setNavOpen(false);
      navToggle.focus();
    }
  });
}

/* Pagina Contatti: 4 form intercambiabili, selezione prodotto Negozio e invio Web3Forms */
const contactTabs = Array.from(document.querySelectorAll('.contact-tab'));
const contactPanels = Array.from(document.querySelectorAll('.contact-panel'));
const contactForms = Array.from(document.querySelectorAll('.js-contact-form'));
const purchaseSelect = document.querySelector('#acquisto-prodotto');
const rentalStartInput = document.querySelector('#nol-inizio');
const rentalEndInput = document.querySelector('#nol-fine');

const FORM_CONFIRMATION_COPY = {
  riparazione: {
    title: 'Richiesta ricevuta al banco.',
    body: 'Grazie per averci scritto. Esaminiamo la descrizione della tua macchina e ti rispondiamo personalmente dal laboratorio di Bolzano al più presto. Se hai già qualche foto nitida, tienila pronta: potrai inviarcela su WhatsApp o rispondendo alla nostra email.',
  },
  noleggio: {
    title: 'Richiesta di noleggio inviata.',
    body: 'Grazie! Controlliamo la disponibilità delle macchine meccaniche per le date indicate e ti rispondiamo al più presto dal laboratorio di Bolzano.',
  },
  vendita: {
    title: 'Richiesta sul modello inviata.',
    body: 'Grazie per l’interesse! Ti rispondiamo al più presto dal laboratorio con tutti i dettagli sulla macchina scelta e per concordare un’eventuale prova dal vivo.',
  },
  domande: {
    title: 'Messaggio inviato.',
    body: 'Grazie per aver scritto a TastoVivo. Ti risponderemo personalmente dal laboratorio di Bolzano al più presto.',
  },
};

function activateContactTab(tabKey) {
  if (contactTabs.length === 0) return;
  const normalized = tabKey === 'restauro' ? 'riparazione' : tabKey;
  const validTab = contactTabs.find((btn) => btn.dataset.tab === normalized) ? normalized : 'riparazione';

  contactTabs.forEach((btn) => {
    const isSelected = btn.dataset.tab === validTab;
    btn.classList.toggle('is-active', isSelected);
    btn.setAttribute('aria-selected', String(isSelected));
    btn.setAttribute('tabindex', isSelected ? '0' : '-1');
  });

  contactPanels.forEach((panel) => {
    const matches = panel.id === `panel-${validTab}`;
    panel.hidden = !matches;
  });
}

if (contactTabs.length > 0) {
  contactTabs.forEach((btn, index) => {
    btn.addEventListener('click', () => activateContactTab(btn.dataset.tab));
    btn.addEventListener('keydown', (event) => {
      let nextIndex = null;
      if (event.key === 'ArrowRight') {
        nextIndex = (index + 1) % contactTabs.length;
      } else if (event.key === 'ArrowLeft') {
        nextIndex = (index - 1 + contactTabs.length) % contactTabs.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = contactTabs.length - 1;
      }
      if (nextIndex !== null) {
        event.preventDefault();
        const targetTab = contactTabs[nextIndex];
        activateContactTab(targetTab.dataset.tab);
        targetTab.focus();
      }
    });
  });

  const urlParams = new URLSearchParams(window.location.search);
  const reqParam = urlParams.get('richiesta');
  const modelParam = urlParams.get('modello');

  if (reqParam) {
    activateContactTab(reqParam);
  }

  if (purchaseSelect) {
    fetchProducts()
      .then((products) => {
        purchaseSelect.textContent = '';
        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = 'Seleziona una macchina dal negozio...';
        purchaseSelect.appendChild(placeholder);

        products.forEach((product) => {
          const opt = document.createElement('option');
          const label = `${product.title || 'Macchina da scrivere'} — ${formatProductPrice(product)}`;
          opt.value = product.title || label;
          opt.textContent =
            normalizeStatus(product.status) === 'venduta' ? `${label} (Venduta)` : label;
          purchaseSelect.appendChild(opt);
        });

        const otherOpt = document.createElement('option');
        otherOpt.value = 'Altro modello / richiesta generica';
        otherOpt.textContent = 'Altro modello o richiesta generica';
        purchaseSelect.appendChild(otherOpt);

        if (modelParam) {
          const match = Array.from(purchaseSelect.options).find(
            (opt) => opt.value.toLowerCase() === modelParam.toLowerCase()
          );
          if (match) {
            purchaseSelect.value = match.value;
          }
        }
      })
      .catch(() => {
        purchaseSelect.textContent = '';
        const fallback = document.createElement('option');
        fallback.value = modelParam || 'Richiesta prodotto in negozio';
        fallback.textContent = modelParam || 'Altro modello o richiesta generica';
        purchaseSelect.appendChild(fallback);
      });
  }
}

if (rentalStartInput && rentalEndInput) {
  rentalStartInput.addEventListener('change', () => {
    rentalEndInput.min = rentalStartInput.value || '';
  });
}

function showFormConfirmation(form) {
  const tabKey = form.dataset.tabKey || 'domande';
  const copy = FORM_CONFIRMATION_COPY[tabKey] || FORM_CONFIRMATION_COPY.domande;
  const panel = form.closest('.contact-panel');
  if (!panel) return;

  const existing = panel.querySelector('.form-confirmation');
  if (existing) existing.remove();

  const card = document.createElement('div');
  card.className = 'form-confirmation';
  card.setAttribute('role', 'status');
  card.setAttribute('aria-live', 'polite');

  const kicker = document.createElement('p');
  kicker.className = 'form-confirmation-kicker';

  const svgNs = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(svgNs, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('fill', 'none');
  icon.setAttribute('stroke', 'currentColor');
  icon.setAttribute('stroke-width', '2.2');
  icon.setAttribute('stroke-linecap', 'round');
  icon.setAttribute('stroke-linejoin', 'round');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('class', 'form-confirmation-icon');
  const path = document.createElementNS(svgNs, 'path');
  path.setAttribute('d', 'M20 6 9 17l-5-5');
  icon.appendChild(path);

  const kickerText = document.createElement('span');
  kickerText.textContent = 'Invio confermato';
  kicker.appendChild(icon);
  kicker.appendChild(kickerText);

  const title = document.createElement('h3');
  title.className = 'form-confirmation-title';
  title.tabIndex = -1;
  title.textContent = copy.title;

  const body = document.createElement('p');
  body.className = 'form-confirmation-body';
  body.textContent = copy.body;

  const actions = document.createElement('div');
  actions.className = 'form-confirmation-actions';
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'btn btn-secondary';
  resetBtn.textContent = 'Invia un’altra richiesta';
  resetBtn.addEventListener('click', () => {
    card.remove();
    form.hidden = false;
    const firstInput = form.querySelector('input:not([type="hidden"]):not(.hp-field), select, textarea');
    if (firstInput) firstInput.focus();
  });
  actions.appendChild(resetBtn);

  card.appendChild(kicker);
  card.appendChild(title);
  card.appendChild(body);
  card.appendChild(actions);

  form.hidden = true;
  form.insertAdjacentElement('afterend', card);
  title.focus();
}

contactForms.forEach((form) => {
  const statusEl = form.querySelector('.form-status');
  const submitBtn = form.querySelector('button[type="submit"]');
  const defaultBtnLabel = submitBtn ? submitBtn.textContent : '';

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!statusEl) return;

    statusEl.classList.remove('is-error');

    if (!form.reportValidity()) {
      statusEl.classList.add('is-error');
      statusEl.textContent = 'Compila tutti i campi obbligatori prima di inviare.';
      return;
    }

    if (form.contains(rentalStartInput) && rentalStartInput && rentalEndInput) {
      if (rentalEndInput.value && rentalStartInput.value && rentalEndInput.value < rentalStartInput.value) {
        statusEl.classList.add('is-error');
        statusEl.textContent = 'La data di fine noleggio deve essere uguale o successiva alla data di inizio.';
        return;
      }
    }

    if (!WEB3FORMS_ACCESS_KEY) {
      statusEl.classList.add('is-error');
      statusEl.textContent =
        'Invio non ancora attivo: inserisci WEB3FORMS_ACCESS_KEY in main.js (chiave gratuita da web3forms.com).';
      return;
    }

    const formData = new FormData(form);
    formData.append('access_key', WEB3FORMS_ACCESS_KEY);

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Invio in corso...';
    }
    statusEl.textContent = 'Invio della richiesta in corso...';

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      const result = await response.json().catch(() => null);
      if (!response.ok || !result || result.success !== true) {
        throw new Error(result && result.message ? result.message : 'Errore invio');
      }

      form.reset();
      statusEl.textContent = '';
      showFormConfirmation(form);
    } catch (error) {
      statusEl.classList.add('is-error');
      statusEl.textContent =
        error && error.name === 'AbortError'
          ? 'La richiesta sta impiegando troppo tempo. Riprova tra un attimo oppure chiamaci al +39 0471 000 000.'
          : 'Invio non riuscito in questo momento. Riprova tra poco oppure chiamaci al +39 0471 000 000.';
    } finally {
      window.clearTimeout(timeoutId);
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultBtnLabel;
      }
    }
  });
});

/* Pagina Negozio: caricamento prodotti (Sanity o JSON locale), paginazione e modale */
const catalogGrid = document.querySelector('#negozio-grid');
const paginationNav = document.querySelector('#negozio-pagination');
const paginationPrev = document.querySelector('#pagination-prev');
const paginationNext = document.querySelector('#pagination-next');
const paginationInfo = document.querySelector('#pagination-info');
const productModal = document.querySelector('#product-modal');

async function fetchProducts() {
  if (SANITY_CONFIG.projectId) {
    const query = encodeURIComponent(
      '*[_type == "product"] | order(orderRank asc, _createdAt desc) { "id": _id, title, year, price, priceOnRequest, priceAmount, status, shortDescription, description, details, "photos": photos[]{ "url": asset->url, alt, isCover }, "image": image.asset->url, imageAlt, "gallery": gallery[]{ "url": asset->url, alt } }'
    );
    const url = `https://${SANITY_CONFIG.projectId}.api.sanity.io/v${SANITY_CONFIG.apiVersion}/data/query/${SANITY_CONFIG.dataset}?perspective=published&query=${query}`;
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error('Errore nel caricamento da Sanity');
    const data = await response.json();
    return Array.isArray(data.result) ? data.result : [];
  }

  const response = await fetch('data/products.json');
  if (!response.ok) throw new Error('Errore nel caricamento di data/products.json');
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

function normalizeStatus(status) {
  const key = String(status || 'disponibile').toLowerCase();
  return STATUS_LABELS[key] ? key : 'disponibile';
}

function formatProductPrice(product) {
  if (product.priceOnRequest) return 'Su richiesta';
  if (typeof product.priceAmount === 'number' && !Number.isNaN(product.priceAmount)) {
    return `€ ${product.priceAmount.toLocaleString('it-IT')}`;
  }
  return product.price || 'Su richiesta';
}

function getProductPhotos(product) {
  const fallbackAlt = product.imageAlt || product.title || 'Macchina da scrivere meccanica';
  const photos = [];

  if (Array.isArray(product.photos) && product.photos.length > 0) {
    const valid = product.photos.filter((item) => item && item.url);
    const coverIndex = valid.findIndex((item) => item.isCover);
    const ordered =
      coverIndex > 0
        ? [valid[coverIndex], ...valid.slice(0, coverIndex), ...valid.slice(coverIndex + 1)]
        : valid;
    ordered.forEach((item, index) => {
      photos.push({
        url: item.url,
        alt: item.alt || `${product.title || 'Macchina da scrivere'} — foto ${index + 1}`,
      });
    });
  } else {
    if (product.image) {
      photos.push({ url: product.image, alt: fallbackAlt });
    }
    if (Array.isArray(product.gallery)) {
      product.gallery.forEach((item, index) => {
        if (typeof item === 'string' && item) {
          photos.push({ url: item, alt: `${product.title || 'Prodotto'} — foto ${index + 2}` });
        } else if (item && item.url) {
          photos.push({
            url: item.url,
            alt: item.alt || `${product.title || 'Prodotto'} — foto ${index + 2}`,
          });
        }
      });
    }
  }

  if (photos.length === 0) {
    photos.push({ url: 'assets/vendita-esempio-1.jpg', alt: fallbackAlt });
  }
  return photos;
}

function createProductCard(product, onOpen) {
  const statusKey = normalizeStatus(product.status);
  const coverPhoto = getProductPhotos(product)[0];
  const article = document.createElement('article');
  article.className = 'product-card';

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'product-card-media';

  const img = document.createElement('img');
  img.src = coverPhoto.url;
  img.alt = coverPhoto.alt;
  img.width = 800;
  img.height = 640;
  img.loading = 'lazy';
  mediaWrap.appendChild(img);

  const body = document.createElement('div');
  body.className = 'product-card-body';

  const meta = document.createElement('div');
  meta.className = 'product-card-meta';

  const badge = document.createElement('span');
  badge.className = `status-badge status-${statusKey}`;
  badge.textContent = STATUS_LABELS[statusKey];
  meta.appendChild(badge);

  if (product.year) {
    const year = document.createElement('span');
    year.className = 'product-year';
    year.textContent = product.year;
    meta.appendChild(year);
  }

  const title = document.createElement('h2');
  title.className = 'product-card-title';
  title.textContent = product.title || 'Macchina da scrivere';

  const excerpt = document.createElement('p');
  excerpt.className = 'product-card-excerpt';
  excerpt.textContent = product.shortDescription || '';

  const footer = document.createElement('div');
  footer.className = 'product-card-footer';

  const price = document.createElement('span');
  price.className = 'product-price';
  price.textContent = formatProductPrice(product);

  const openBtn = document.createElement('button');
  openBtn.type = 'button';
  openBtn.className = 'link-arrow product-card-btn';
  openBtn.addEventListener('click', () => onOpen(product));

  const btnLabel = document.createElement('span');
  btnLabel.textContent = 'Vedi dettagli';
  const btnArrow = document.createElement('span');
  btnArrow.className = 'arrow';
  btnArrow.setAttribute('aria-hidden', 'true');
  btnArrow.textContent = '→';
  openBtn.append(btnLabel, btnArrow);

  footer.append(price, openBtn);
  body.append(meta, title, excerpt, footer);
  article.append(mediaWrap, body);

  return article;
}

function renderEmptyCatalog(container, isError) {
  container.textContent = '';
  const box = document.createElement('div');
  box.className = 'catalog-empty';

  const heading = document.createElement('h2');
  heading.textContent = isError
    ? 'Impossibile caricare il negozio al momento.'
    : 'Nessuna macchina pronta in negozio in questo momento.';

  const text = document.createElement('p');
  text.textContent = isError
    ? 'Riprova tra qualche istante oppure scrivici direttamente per sapere quali pezzi sono disponibili.'
    : 'Lavoriamo su pochi pezzi revisionati alla volta. Scrivici se cerchi un modello preciso o vuoi sapere cosa stiamo preparando sul banco.';

  const actions = document.createElement('div');
  actions.className = 'section-actions';
  const cta = document.createElement('a');
  cta.href = 'contatti.html?richiesta=vendita';
  cta.className = 'btn btn-primary';
  cta.textContent = 'Scrivici in laboratorio';
  actions.appendChild(cta);

  box.append(heading, text, actions);
  container.appendChild(box);
}

if (catalogGrid) {
  let allProducts = [];
  let currentPage = 1;

  const modalClose = productModal ? productModal.querySelector('.modal-close') : null;
  const zoomStage = document.querySelector('#modal-zoom-stage');
  const zoomOutBtn = document.querySelector('#zoom-out');
  const zoomResetBtn = document.querySelector('#zoom-reset');
  const zoomInBtn = document.querySelector('#zoom-in');
  const galleryPrevBtn = document.querySelector('#gallery-prev');
  const galleryNextBtn = document.querySelector('#gallery-next');
  const galleryCounter = document.querySelector('#gallery-counter');
  const modalImage = document.querySelector('#modal-image');
  const modalStatus = document.querySelector('#modal-status');
  const modalYear = document.querySelector('#modal-year');
  const modalTitle = document.querySelector('#modal-title');
  const modalPrice = document.querySelector('#modal-price');
  const modalDescription = document.querySelector('#modal-description');
  const modalDetails = document.querySelector('#modal-details');
  const modalCta = document.querySelector('#modal-cta');

  const MIN_ZOOM = 1;
  const MAX_ZOOM = 3.5;
  const SWIPE_THRESHOLD = 45;
  let modalPhotos = [];
  let currentPhotoIndex = 0;
  let zoomScale = 1;
  let panX = 0;
  let panY = 0;
  let isPanning = false;
  let isSwiping = false;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let swipeOffsetX = 0;
  let pinchStartDist = 0;
  let pinchStartScale = 1;

  function isOverlayControl(target) {
    return Boolean(target.closest('.modal-zoom-controls, .gallery-arrow'));
  }

  function clampPan() {
    if (!zoomStage || zoomScale <= 1) {
      panX = 0;
      panY = 0;
      return;
    }
    const maxX = ((zoomScale - 1) * zoomStage.clientWidth) / 2;
    const maxY = ((zoomScale - 1) * zoomStage.clientHeight) / 2;
    panX = Math.min(maxX, Math.max(-maxX, panX));
    panY = Math.min(maxY, Math.max(-maxY, panY));
  }

  function applyZoomTransform() {
    if (!modalImage || !zoomStage) return;
    clampPan();
    const tx = zoomScale > 1 ? panX : swipeOffsetX;
    const ty = zoomScale > 1 ? panY : 0;
    modalImage.style.transform = `translate(${tx}px, ${ty}px) scale(${zoomScale})`;
    zoomStage.classList.toggle('is-zoomed', zoomScale > 1);
    if (zoomResetBtn) {
      zoomResetBtn.textContent = `${Math.round(zoomScale * 100)}%`;
    }
  }

  function setZoom(nextScale) {
    zoomScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextScale));
    if (zoomScale === 1) {
      panX = 0;
      panY = 0;
    }
    swipeOffsetX = 0;
    applyZoomTransform();
  }

  function resetZoom() {
    zoomScale = 1;
    panX = 0;
    panY = 0;
    swipeOffsetX = 0;
    isPanning = false;
    isSwiping = false;
    if (zoomStage) zoomStage.classList.remove('is-dragging');
    applyZoomTransform();
  }

  function renderModalPhoto(index) {
    if (!modalImage || modalPhotos.length === 0) return;
    const total = modalPhotos.length;
    currentPhotoIndex = ((index % total) + total) % total;
    const active = modalPhotos[currentPhotoIndex];
    modalImage.src = active.url;
    modalImage.alt = active.alt;
    resetZoom();

    const hasMultiple = total > 1;
    if (galleryPrevBtn) galleryPrevBtn.hidden = !hasMultiple;
    if (galleryNextBtn) galleryNextBtn.hidden = !hasMultiple;
    if (galleryCounter) {
      galleryCounter.hidden = !hasMultiple;
      galleryCounter.textContent = `${currentPhotoIndex + 1} / ${total}`;
    }
  }

  function stepModalPhoto(delta) {
    if (modalPhotos.length <= 1) return;
    renderModalPhoto(currentPhotoIndex + delta);
  }

  if (zoomStage && modalImage) {
    zoomStage.addEventListener('dblclick', (event) => {
      if (isOverlayControl(event.target)) return;
      setZoom(zoomScale > 1 ? 1 : 2);
    });

    zoomStage.addEventListener('mousedown', (event) => {
      if (event.button !== 0 || isOverlayControl(event.target)) return;
      if (zoomScale > 1) {
        isPanning = true;
        pointerStartX = event.clientX - panX;
        pointerStartY = event.clientY - panY;
        zoomStage.classList.add('is-dragging');
      } else if (modalPhotos.length > 1) {
        isSwiping = true;
        pointerStartX = event.clientX;
        swipeOffsetX = 0;
      }
    });

    window.addEventListener('mousemove', (event) => {
      if (isPanning) {
        panX = event.clientX - pointerStartX;
        panY = event.clientY - pointerStartY;
        applyZoomTransform();
      } else if (isSwiping && zoomScale === 1) {
        swipeOffsetX = Math.max(-120, Math.min(120, event.clientX - pointerStartX));
        applyZoomTransform();
      }
    });

    window.addEventListener('mouseup', () => {
      if (isPanning) {
        isPanning = false;
        zoomStage.classList.remove('is-dragging');
      }
      if (isSwiping) {
        const dx = swipeOffsetX;
        isSwiping = false;
        swipeOffsetX = 0;
        if (Math.abs(dx) >= SWIPE_THRESHOLD) {
          stepModalPhoto(dx < 0 ? 1 : -1);
        } else {
          applyZoomTransform();
        }
      }
    });

    zoomStage.addEventListener(
      'touchstart',
      (event) => {
        if (isOverlayControl(event.target)) return;
        if (event.touches.length === 2) {
          const dx = event.touches[0].clientX - event.touches[1].clientX;
          const dy = event.touches[0].clientY - event.touches[1].clientY;
          pinchStartDist = Math.hypot(dx, dy);
          pinchStartScale = zoomScale;
          isPanning = false;
          isSwiping = false;
          swipeOffsetX = 0;
        } else if (event.touches.length === 1) {
          if (zoomScale > 1) {
            isPanning = true;
            pointerStartX = event.touches[0].clientX - panX;
            pointerStartY = event.touches[0].clientY - panY;
          } else if (modalPhotos.length > 1) {
            isSwiping = true;
            pointerStartX = event.touches[0].clientX;
            pointerStartY = event.touches[0].clientY;
            swipeOffsetX = 0;
          }
        }
      },
      { passive: true }
    );

    zoomStage.addEventListener(
      'touchmove',
      (event) => {
        if (event.touches.length === 2 && pinchStartDist > 0) {
          event.preventDefault();
          const dx = event.touches[0].clientX - event.touches[1].clientX;
          const dy = event.touches[0].clientY - event.touches[1].clientY;
          const dist = Math.hypot(dx, dy);
          setZoom(pinchStartScale * (dist / pinchStartDist));
        } else if (event.touches.length === 1 && isPanning && zoomScale > 1) {
          event.preventDefault();
          panX = event.touches[0].clientX - pointerStartX;
          panY = event.touches[0].clientY - pointerStartY;
          applyZoomTransform();
        } else if (event.touches.length === 1 && isSwiping && zoomScale === 1) {
          const dx = event.touches[0].clientX - pointerStartX;
          const dy = event.touches[0].clientY - pointerStartY;
          if (Math.abs(dx) > Math.abs(dy)) {
            event.preventDefault();
            swipeOffsetX = Math.max(-120, Math.min(120, dx));
            applyZoomTransform();
          }
        }
      },
      { passive: false }
    );

    zoomStage.addEventListener('touchend', () => {
      isPanning = false;
      pinchStartDist = 0;
      if (isSwiping) {
        const dx = swipeOffsetX;
        isSwiping = false;
        swipeOffsetX = 0;
        if (Math.abs(dx) >= SWIPE_THRESHOLD) {
          stepModalPhoto(dx < 0 ? 1 : -1);
        } else {
          applyZoomTransform();
        }
      }
    });

    if (zoomInBtn) zoomInBtn.addEventListener('click', () => setZoom(zoomScale + 0.5));
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => setZoom(zoomScale - 0.5));
    if (zoomResetBtn) zoomResetBtn.addEventListener('click', resetZoom);
    if (galleryPrevBtn) galleryPrevBtn.addEventListener('click', () => stepModalPhoto(-1));
    if (galleryNextBtn) galleryNextBtn.addEventListener('click', () => stepModalPhoto(1));

    document.addEventListener('keydown', (event) => {
      if (!productModal || !productModal.open) return;
      if (event.key === 'ArrowLeft') stepModalPhoto(-1);
      if (event.key === 'ArrowRight') stepModalPhoto(1);
    });
  }

  function openProductModal(product) {
    if (!productModal) return;
    const statusKey = normalizeStatus(product.status);
    modalPhotos = getProductPhotos(product);
    renderModalPhoto(0);

    if (modalStatus) {
      modalStatus.className = `status-badge status-${statusKey}`;
      modalStatus.textContent = STATUS_LABELS[statusKey];
    }
    if (modalYear) modalYear.textContent = product.year || '';
    if (modalTitle) modalTitle.textContent = product.title || 'Macchina da scrivere';
    if (modalPrice) modalPrice.textContent = formatProductPrice(product);
    if (modalDescription) {
      modalDescription.textContent = product.description || product.shortDescription || '';
    }
    if (modalDetails) {
      modalDetails.textContent = '';
      const details = Array.isArray(product.details)
        ? product.details.filter((item) => typeof item === 'string' && item.trim())
        : [];
      details.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        modalDetails.appendChild(li);
      });
      modalDetails.hidden = details.length === 0;
    }
    if (modalCta) {
      const modelQuery = encodeURIComponent(product.title || '');
      modalCta.href = `contatti.html?richiesta=vendita&modello=${modelQuery}`;
      modalCta.textContent =
        statusKey === 'venduta' ? 'Cerca un modello simile' : 'Chiedi informazioni';
    }

    productModal.showModal();
  }

  let isClosingModal = false;

  function closeProductModal() {
    if (!productModal || !productModal.open || isClosingModal) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      productModal.close();
      return;
    }
    isClosingModal = true;
    productModal.classList.add('is-closing');
    const finishClose = () => {
      productModal.classList.remove('is-closing');
      isClosingModal = false;
      if (productModal.open) productModal.close();
    };
    productModal.addEventListener('animationend', finishClose, { once: true });
    window.setTimeout(() => {
      if (isClosingModal) finishClose();
    }, 200);
  }

  if (productModal && modalClose) {
    modalClose.addEventListener('click', closeProductModal);
    productModal.addEventListener('click', (event) => {
      if (event.target === productModal) {
        closeProductModal();
      }
    });
    productModal.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeProductModal();
    });
  }

  function renderPage(page) {
    const totalPages = Math.max(1, Math.ceil(allProducts.length / PRODUCTS_PER_PAGE));
    currentPage = Math.min(Math.max(1, page), totalPages);

    catalogGrid.textContent = '';

    if (allProducts.length === 0) {
      renderEmptyCatalog(catalogGrid, false);
      if (paginationNav) paginationNav.hidden = true;
      return;
    }

    const start = (currentPage - 1) * PRODUCTS_PER_PAGE;
    const slice = allProducts.slice(start, start + PRODUCTS_PER_PAGE);
    const fragment = document.createDocumentFragment();
    slice.forEach((product) => {
      fragment.appendChild(createProductCard(product, openProductModal));
    });
    catalogGrid.appendChild(fragment);

    if (paginationNav) {
      paginationNav.hidden = totalPages <= 1;
      if (paginationInfo) {
        paginationInfo.textContent = `Pagina ${currentPage} di ${totalPages}`;
      }
      if (paginationPrev) paginationPrev.disabled = currentPage <= 1;
      if (paginationNext) paginationNext.disabled = currentPage >= totalPages;
    }
  }

  if (paginationPrev) {
    paginationPrev.addEventListener('click', () => {
      renderPage(currentPage - 1);
      catalogGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  if (paginationNext) {
    paginationNext.addEventListener('click', () => {
      renderPage(currentPage + 1);
      catalogGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  fetchProducts()
    .then((products) => {
      allProducts = products;
      const requestedId = new URLSearchParams(window.location.search).get('prodotto');
      const requestedIndex = requestedId
        ? allProducts.findIndex((item) => item.id === requestedId)
        : -1;

      if (requestedIndex >= 0) {
        const targetPage = Math.floor(requestedIndex / PRODUCTS_PER_PAGE) + 1;
        renderPage(targetPage);
        openProductModal(allProducts[requestedIndex]);
      } else {
        renderPage(1);
      }
    })
    .catch(() => {
      renderEmptyCatalog(catalogGrid, true);
      if (paginationNav) paginationNav.hidden = true;
    });
}

/* Anteprima dei primi 2 prodotti del Negozio nella sezione Vendita di servizi.html */
const salesPreviewGallery = document.querySelector('#sales-preview-gallery');

if (salesPreviewGallery) {
  fetchProducts()
    .then((products) => {
      const topTwo = products.slice(0, 2);
      if (topTwo.length === 0) return;

      salesPreviewGallery.textContent = '';
      const fragment = document.createDocumentFragment();

      topTwo.forEach((product) => {
        const cover = getProductPhotos(product)[0];
        const card = document.createElement('article');
        card.className = 'sales-sample-card';

        const figure = document.createElement('figure');
        figure.className = 'media-frame';

        const img = document.createElement('img');
        img.src = cover.url;
        img.alt = cover.alt;
        img.width = 800;
        img.height = 640;
        img.loading = 'lazy';
        figure.appendChild(img);

        const footer = document.createElement('div');
        footer.className = 'sales-sample-footer';

        const title = document.createElement('span');
        title.className = 'sales-sample-title';
        title.textContent = `${product.title || 'Macchina da scrivere'} · ${formatProductPrice(product)}`;

        const cta = document.createElement('a');
        cta.href = `negozio.html?prodotto=${encodeURIComponent(product.id || '')}`;
        cta.className = 'link-arrow';
        const ctaText = document.createElement('span');
        ctaText.textContent = 'Apri scheda';
        const ctaArrow = document.createElement('span');
        ctaArrow.className = 'arrow';
        ctaArrow.setAttribute('aria-hidden', 'true');
        ctaArrow.textContent = '→';
        cta.append(ctaText, ctaArrow);

        footer.append(title, cta);
        card.append(figure, footer);
        fragment.appendChild(card);
      });

      salesPreviewGallery.appendChild(fragment);
    })
    .catch(() => { });
}

/* Home: pressione meccanica completa dei 3 tasti servizio prima della navigazione */
const serviceKeyItems = document.querySelectorAll('.service-key-item');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

serviceKeyItems.forEach((item) => {
  const link = item.querySelector('.link-arrow');
  if (!link) return;

  link.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      prefersReducedMotion.matches
    ) {
      return;
    }

    event.preventDefault();
    item.classList.add('is-pressed');
    window.setTimeout(() => {
      window.location.href = link.href;
    }, 130);
  });
});

/* Avanzamento discreto dei marcatori laterali ▲ ▼ legato allo scroll (desktop/tablet) */
const pageMainEl = document.querySelector('.page-main');
const desktopMarginQuery = window.matchMedia('(min-width: 768px)');

if (pageMainEl && !prefersReducedMotion.matches) {
  let marginRaf = 0;

  const updateMarginShift = () => {
    marginRaf = 0;
    if (!desktopMarginQuery.matches) {
      const rulerShift = -((window.scrollY * 0.25) % 100);
      pageMainEl.style.setProperty('--margin-shift', '0px');
      pageMainEl.style.setProperty('--ruler-shift', `${rulerShift.toFixed(1)}px`);
      return;
    }
    const shift = (window.scrollY * 0.16) % 840;
    pageMainEl.style.setProperty('--margin-shift', `${shift.toFixed(1)}px`);
    pageMainEl.style.setProperty('--ruler-shift', '0px');
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!marginRaf) {
        marginRaf = window.requestAnimationFrame(updateMarginShift);
      }
    },
    { passive: true }
  );

  updateMarginShift();
}
