import './styles/grating.css';
import { siteConfig } from './config/site.config.js';
import { createAuroraScene } from './scene/auroraScene.js';

// --- 1. Unregister any legacy Service Worker (safe migration from old PWA sites) ---
if (siteConfig.features?.unregisterLegacyServiceWorker && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((registrations) => {
      registrations.forEach((registration) => {
        registration.unregister().catch(() => {});
      });
    })
    .catch(() => {});
}

// --- 2. Hydrate DOM from site.config.js ---
function hydrateSiteContent() {
  const brandTitleEl = document.getElementById('brand-title');
  const brandMottoEl = document.getElementById('brand-motto');
  const portalNav = document.getElementById('portal-nav');
  const contactKicker = document.getElementById('contact-kicker');
  const contactEmail = document.getElementById('contact-email');
  const copyEmailBtn = document.getElementById('copy-email-btn');
  const mailtoLink = document.getElementById('mailto-link');
  const footerEl = document.getElementById('site-footer');

  if (brandTitleEl) brandTitleEl.textContent = siteConfig.brand.title;
  if (brandMottoEl) brandMottoEl.textContent = siteConfig.brand.motto;

  // Render configured portal channels
  const portals = siteConfig.portals || [];
  let contactTriggerEl = null;

  if (portalNav) {
    portalNav.style.setProperty('--portal-cols', String(Math.max(1, portals.length)));
    portalNav.innerHTML = '';

    portals.forEach((portal) => {
      const isContact = portal.type === 'contact';
      const el = document.createElement(isContact ? 'button' : 'a');
      el.className = 'aperture-item';
      el.dataset.portalId = portal.id;

      if (isContact) {
        el.type = 'button';
        el.id = 'contact-trigger';
        el.setAttribute('aria-expanded', 'false');
        el.setAttribute('aria-controls', 'contact-panel');
        contactTriggerEl = el;
      } else {
        el.href = portal.href;
        el.target = '_blank';
        el.rel = 'noopener noreferrer';
        if (siteConfig.features?.disableLinkDrag) {
          el.draggable = false;
        }
      }

      const tick = document.createElement('span');
      tick.className = 'slit-tick';
      tick.setAttribute('aria-hidden', 'true');

      const labelWrap = document.createElement('span');
      labelWrap.className = 'portal-label';

      const labelText = document.createElement('span');
      labelText.textContent = portal.label;

      const indicator = document.createElement('span');
      indicator.className = isContact ? 'arrow-glide contact-dot' : 'arrow-glide';
      indicator.setAttribute('aria-hidden', 'true');
      indicator.textContent = isContact ? '·' : '↗';

      labelWrap.append(labelText, indicator);

      const sub = document.createElement('span');
      sub.className = 'portal-sub';
      sub.textContent = portal.sub || '';

      el.append(tick, labelWrap, sub);
      portalNav.appendChild(el);
    });
  }

  // Hydrate contact optical grating micro-panel
  if (siteConfig.contact) {
    if (contactKicker) contactKicker.textContent = siteConfig.contact.kicker || 'EMAIL';
    if (contactEmail) contactEmail.textContent = siteConfig.contact.email || '';
    if (copyEmailBtn) copyEmailBtn.textContent = siteConfig.contact.copyLabel || '复制邮箱';
    if (mailtoLink) {
      mailtoLink.href = `mailto:${siteConfig.contact.email || ''}`;
      mailtoLink.textContent = siteConfig.contact.mailtoLabel || '写邮件 ↗';
    }
  }

  // Hydrate footer copyright & compliance links
  if (footerEl && siteConfig.footer) {
    footerEl.innerHTML = '';
    const fragments = [];

    if (siteConfig.footer.copyright) {
      const cp = document.createElement('span');
      cp.textContent = siteConfig.footer.copyright;
      fragments.push(cp);
    }

    (siteConfig.footer.links || []).forEach((item) => {
      const a = document.createElement('a');
      a.href = item.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = item.label;
      if (siteConfig.features?.disableLinkDrag) {
        a.draggable = false;
      }
      fragments.push(a);
    });

    fragments.forEach((node, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'footer-sep';
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = '·';
        footerEl.appendChild(sep);
      }
      footerEl.appendChild(node);
    });
  }

  return { contactTriggerEl };
}

const { contactTriggerEl } = hydrateSiteContent();

// --- 3. Initialize Three.js Prismatic Fluted Aurora Scene ---
const canvas = document.getElementById('aurora-canvas');
let scene = null;

try {
  scene = createAuroraScene(canvas, siteConfig.scene);
} catch (err) {
  console.warn('WebGL aurora scene fallback active:', err);
}

// --- 4. Smooth Pointer & Mobile Touch Parallax ---
function updatePointerFromClient(clientX, clientY) {
  if (!scene) return;
  const nx = (clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
  const ny = -((clientY / Math.max(window.innerHeight, 1)) * 2 - 1);
  scene.setPointer(nx, ny);
}

window.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'mouse') {
      updatePointerFromClient(e.clientX, e.clientY);
    }
  },
  { passive: true }
);

window.addEventListener('pointerleave', () => {
  scene?.resetPointer();
});

window.addEventListener(
  'touchmove',
  (e) => {
    const touch = e.touches[0];
    if (touch) {
      updatePointerFromClient(touch.clientX, touch.clientY);
    }
  },
  { passive: true }
);

// --- 5. Optical Grating Portal Focus Coupling ---
const portalMap = new Map((siteConfig.portals || []).map((p) => [p.id, p]));
const portalItems = document.querySelectorAll('.aperture-item');
const contactPanel = document.getElementById('contact-panel');
const copyEmailBtn = document.getElementById('copy-email-btn');

let isContactOpen = false;

function focusItemInScene(item) {
  if (!scene || !item) return;
  const rect = item.getBoundingClientRect();
  const xNorm = (rect.left + rect.width * 0.5) / Math.max(window.innerWidth, 1);
  const portal = portalMap.get(item.dataset.portalId);
  scene.setFocus(xNorm, portal?.palette);
}

portalItems.forEach((item) => {
  item.addEventListener('mouseenter', () => focusItemInScene(item));
  item.addEventListener('focus', () => focusItemInScene(item));

  item.addEventListener('mouseleave', () => {
    if (isContactOpen && contactTriggerEl) {
      focusItemInScene(contactTriggerEl);
    } else {
      scene?.clearFocus();
    }
  });

  item.addEventListener('blur', () => {
    if (!isContactOpen) scene?.clearFocus();
  });

  item.addEventListener('touchstart', () => focusItemInScene(item), { passive: true });
});

// --- 6. Contact Optical Grating Micro-Panel ---
function setContactOpen(open) {
  if (!contactTriggerEl || !contactPanel) return;
  isContactOpen = open;
  contactTriggerEl.classList.toggle('is-open', open);
  contactTriggerEl.setAttribute('aria-expanded', String(open));
  contactPanel.classList.toggle('is-visible', open);
  contactPanel.setAttribute('aria-hidden', String(!open));

  if (open) {
    focusItemInScene(contactTriggerEl);
  } else {
    scene?.clearFocus();
  }
}

if (contactTriggerEl) {
  contactTriggerEl.addEventListener('click', (e) => {
    e.stopPropagation();
    setContactOpen(!isContactOpen);
  });

  document.addEventListener('click', (e) => {
    if (!isContactOpen) return;
    if (!contactPanel.contains(e.target) && e.target !== contactTriggerEl) {
      setContactOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isContactOpen) {
      setContactOpen(false);
      contactTriggerEl.focus();
    }
  });
}

// --- 7. One-Click Email Copy with Reliable Fallback ---
let copyTimer = 0;

async function copyEmail() {
  const email = siteConfig.contact?.email;
  if (!email || !copyEmailBtn) return;

  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(email);
      copied = true;
    }
  } catch {
    copied = false;
  }

  if (!copied) {
    const textarea = document.createElement('textarea');
    textarea.value = email;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      copied = true;
    } catch {
      copied = false;
    }
    document.body.removeChild(textarea);
  }

  if (copied) {
    clearTimeout(copyTimer);
    copyEmailBtn.textContent = siteConfig.contact?.copiedLabel || '已复制 ✓';
    copyTimer = window.setTimeout(() => {
      copyEmailBtn.textContent = siteConfig.contact?.copyLabel || '复制邮箱';
    }, 1800);
  }
}

copyEmailBtn?.addEventListener('click', copyEmail);

// --- 8. Configurable Quiet Interaction Guards ---
if (siteConfig.features?.disableLinkDrag) {
  document.addEventListener('dragstart', (e) => {
    e.preventDefault();
  });
}

if (siteConfig.features?.disableContextMenu) {
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });
}

if (siteConfig.features?.disableDevtoolsShortcuts) {
  document.addEventListener('keydown', (e) => {
    const key = e.key?.toLowerCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;

    if (
      e.key === 'F12' ||
      (ctrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
      (ctrlOrMeta && key === 'u')
    ) {
      e.preventDefault();
    }
  });
}

// Release GPU animation/filter layers after entrance finishes so Windows DirectWrite stays crisp
document.querySelectorAll('.brand-title, .brand-motto, .portal-zone, .site-footer').forEach((el) => {
  el.addEventListener(
    'animationend',
    () => {
      el.classList.add('is-settled');
    },
    { once: true }
  );
});

// --- 9. Desktop-Only Dual-Layer Optical Grating Cursor ---
const opticalCursorDot = document.getElementById('optical-cursor-dot');
const opticalCursor = document.getElementById('optical-cursor');
const supportsFineHover =
  siteConfig.features?.customCursor &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (opticalCursor && opticalCursorDot && supportsFineHover) {
  document.documentElement.classList.add('has-custom-cursor');

  let cursorVisible = false;
  let cx = window.innerWidth * 0.5;
  let cy = window.innerHeight * 0.5;
  let tx = cx;
  let ty = cy;
  let rafCursor = 0;

  function renderCursor() {
    cx += (tx - cx) * 0.16;
    cy += (ty - cy) * 0.16;
    opticalCursor.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;

    if (Math.abs(tx - cx) > 0.1 || Math.abs(ty - cy) > 0.1) {
      rafCursor = requestAnimationFrame(renderCursor);
    } else {
      rafCursor = 0;
    }
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      opticalCursorDot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;

      if (!cursorVisible) {
        cx = tx;
        cy = ty;
        cursorVisible = true;
        opticalCursorDot.classList.add('is-visible');
        opticalCursor.classList.add('is-visible');
      }
      if (!rafCursor) {
        rafCursor = requestAnimationFrame(renderCursor);
      }
    },
    { passive: true }
  );

  document.addEventListener('pointerleave', () => {
    cursorVisible = false;
    opticalCursorDot.classList.remove('is-visible', 'is-slit');
    opticalCursor.classList.remove('is-visible', 'is-slit', 'is-pressed');
  });

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') opticalCursor.classList.add('is-pressed');
  });

  window.addEventListener('pointerup', () => {
    opticalCursor.classList.remove('is-pressed');
  });

  const interactiveSelector = '.aperture-item, .contact-action-btn, .site-footer a';
  document.addEventListener(
    'pointerover',
    (e) => {
      if (e.pointerType === 'mouse' && e.target.closest?.(interactiveSelector)) {
        opticalCursor.classList.add('is-slit');
        opticalCursorDot.classList.add('is-slit');
      }
    },
    { passive: true }
  );

  document.addEventListener(
    'pointerout',
    (e) => {
      if (
        e.pointerType === 'mouse' &&
        e.target.closest?.(interactiveSelector) &&
        !e.relatedTarget?.closest?.(interactiveSelector)
      ) {
        opticalCursor.classList.remove('is-slit');
        opticalCursorDot.classList.remove('is-slit');
      }
    },
    { passive: true }
  );
}
