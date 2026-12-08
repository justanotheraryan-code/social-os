// S[#]CIAL Editorial Brand Website — Calm Scroll Choreography, Dynamic Bracket Morph & Live Venue Sync

let appState = null;
let selectedCategory = 'alcohol';
let selectedOutletId = 'hauz-khas';
let deferredPrompt = null;

const OUTLET_META = {
  'hauz-khas': {
    devaName: 'HAUZ खास',
    pinDeva: '११० ०१६',
    pinPlain: '110016',
    photo: '/assets/photos/hk-signboard.jpg',
    caption: 'HAUZ खास · S[११० ०१६]CIAL · Lakefront Ruins & Rooftop'
  },
  'cyber-hub': {
    devaName: 'CYBER HUB',
    pinDeva: '१२२ ००२',
    pinPlain: '122002',
    photo: '/assets/photos/hk-corridor.jpg',
    caption: 'CYBER HUB · S[१२२ ००२]CIAL · Industrial Loft & Terrace'
  },
  'church-street': {
    devaName: 'CHURCH ST',
    pinDeva: '५६० ००१',
    pinPlain: '560001',
    photo: '/assets/photos/hk-neon.jpg',
    caption: 'CHURCH STREET · S[५६० ००१]CIAL · Work by Day, Bar by Night'
  },
  'khar': {
    devaName: 'KHAR WEST',
    pinDeva: '४०० ०५२',
    pinPlain: '400052',
    photo: '/assets/photos/hk-corridor.jpg',
    caption: 'KHAR · S[४०० ०५२]CIAL · Skate-Ramp Courtyard'
  },
  'indiranagar': {
    devaName: 'INDIRANAGAR',
    pinDeva: '५६० ०७५',
    pinPlain: '560075',
    photo: '/assets/photos/hk-neon.jpg',
    caption: 'INDIRANAGAR · S[५६० ०७५]CIAL · 3-Floor Botanical Concrete'
  }
};

const CAT_MENU_WORDS = {
  alcohol: '#drnk',
  food: '#eat',
  'non-alcohol': '#cool',
  'dope-coffee': '#dope',
  'salty-things': '#salt'
};

function toast(msg) {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

// PWA Install
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

document.getElementById('installPwaBtn')?.addEventListener('click', async () => {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
  } else {
    window.location.href = '/app';
  }
});

// Calm scroll choreography: sticky nav darken, gentle hero parallax, bracket wordmark morph, staggered reveals
const siteNav = document.getElementById('siteNav');
const heroBgWrap = document.getElementById('heroBgWrap');
const navBracketText = document.getElementById('navBracketText');
const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let ticking = false;
window.addEventListener('scroll', () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const y = window.scrollY;
    siteNav?.classList.toggle('scrolled', y > 48);

    if (!prefersReduced && heroBgWrap && y < window.innerHeight * 1.2) {
      heroBgWrap.style.transform = `translate3d(0, ${(y * 0.16).toFixed(1)}px, 0)`;
    }

    // Quietly morph the center S[ ... ]CIAL nav bracket based on chapter in view
    if (navBracketText) {
      const menuEl = document.getElementById('menu');
      const spacesEl = document.getElementById('spaces');
      const pocketEl = document.getElementById('pocket');
      const clubEl = document.getElementById('club');
      let nextWord = '#';
      if (clubEl && y + 320 >= clubEl.offsetTop) nextWord = '#club';
      else if (pocketEl && y + 320 >= pocketEl.offsetTop) nextWord = '#app';
      else if (menuEl && y + 320 >= menuEl.offsetTop) nextWord = '#eat';
      else if (spacesEl && y + 320 >= spacesEl.offsetTop) nextWord = OUTLET_META[selectedOutletId]?.pinDeva || '११० ०१६';
      if (navBracketText.textContent !== nextWord) {
        navBracketText.textContent = nextWord;
      }
    }
    ticking = false;
  });
}, { passive: true });

// IntersectionObserver for unhurried chapter reveals
const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
);
document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

function crowdVibeText(level) {
  if (level >= 88) return 'Full house vibe';
  if (level >= 76) return 'Warm & buzzing';
  return 'Easy, relaxed seating';
}

function renderAll() {
  if (!appState) return;
  const sum = appState.computed.summary;
  const currentOutlet = appState.outlets.find((o) => o.id === selectedOutletId) || appState.outlets[0];
  const meta = OUTLET_META[selectedOutletId] || OUTLET_META['hauz-khas'];
  const wait = selectedOutletId === 'cyber-hub' ? sum.estimatedWalkInWaitMin : currentOutlet.liveWaitMin;

  const heroLabel = document.getElementById('heroOutletLabel');
  const heroMood = document.getElementById('heroMoodLine');
  const heroOpen = document.getElementById('heroOpenLine');
  if (heroLabel) heroLabel.textContent = `${meta.devaName} · ${meta.pinDeva}`;
  if (heroMood) heroMood.textContent = `${crowdVibeText(currentOutlet.crowdLevel)} · ~${wait} min table wait`;
  if (heroOpen) heroOpen.textContent = `${sum.availableTables} tables open · Bar pouring steady`;

  renderOutlets();
  renderMenuTabs();
  renderMenuPaper();
}

function renderOutlets() {
  const wrap = document.getElementById('outletCards');
  if (!wrap || !appState) return;
  const sum = appState.computed.summary;

  wrap.innerHTML = appState.outlets.map((o) => {
    const meta = OUTLET_META[o.id] || { devaName: o.name, pinDeva: '', pinPlain: '' };
    const wait = o.id === 'cyber-hub' ? sum.estimatedWalkInWaitMin : o.liveWaitMin;
    const isSelected = o.id === selectedOutletId;
    return `
      <button type="button" class="outlet-row b-box ${isSelected ? 'active' : ''}" data-outlet="${o.id}">
        <div>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <strong style="font-size:1.04rem; letter-spacing:0.01em;">${o.name}</strong>
            <span class="outlet-pin">[${meta.pinDeva}]</span>
          </div>
          <div style="font-size:0.82rem; color:var(--social-muted); margin-top:4px;">
            ${o.city} · ${o.vibe}
          </div>
        </div>
        <div style="text-align:right; flex-shrink:0;">
          <div class="mono" style="font-size:0.82rem; font-weight:700; color:${isSelected ? 'var(--social-orange)' : '#F7F3EC'};">~${wait} min</div>
          <div style="font-size:0.72rem; color:var(--social-muted); margin-top:2px;">${crowdVibeText(o.crowdLevel)}</div>
        </div>
      </button>
    `;
  }).join('');

  wrap.querySelectorAll('[data-outlet]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedOutletId = btn.dataset.outlet;
      const meta = OUTLET_META[selectedOutletId];
      const img = document.getElementById('spaceFeatureImg');
      const cap = document.getElementById('spacePhotoCaption');
      if (img && meta) {
        img.style.opacity = '0.35';
        setTimeout(() => {
          img.src = meta.photo;
          img.style.opacity = '1';
        }, 180);
      }
      if (cap && meta) cap.textContent = meta.caption;
      renderAll();
    });
  });
}

function renderMenuTabs() {
  const wrap = document.getElementById('siteCategoryTabs');
  if (!wrap || !appState) return;

  const shortLabels = {
    alcohol: '#DRNK',
    food: '#EAT',
    'non-alcohol': 'COOLERS',
    'dope-coffee': 'DOPE COFFEE',
    'salty-things': 'CHAKHNA'
  };

  wrap.innerHTML = appState.categories.map((cat) => `
    <button type="button" class="paper-tab ${selectedCategory === cat.id ? 'active' : ''}" data-cat="${cat.id}">
      ${shortLabels[cat.id] || cat.label}
    </button>
  `).join('');

  const bracketWord = document.getElementById('menuBracketWord');
  if (bracketWord) bracketWord.textContent = CAT_MENU_WORDS[selectedCategory] || '#eat';

  wrap.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCategory = btn.dataset.cat;
      renderMenuTabs();
      renderMenuPaper();
    });
  });
}

function renderMenuPaper() {
  const wrap = document.getElementById('siteMenuList');
  if (!wrap || !appState) return;
  const vegOnly = document.getElementById('siteVegOnly')?.checked;

  const items = appState.menu.filter((m) => m.category === selectedCategory && (!vegOnly || m.veg));
  const countsMap = new Map((appState.computed.socialProof.trendingItems || []).map((t) => [t.id, t.orderedUnits]));

  const livePour = document.getElementById('livePourNote');
  if (livePour) {
    livePour.textContent = `${appState.computed.socialProof.liveTablesOrdering} tables pouring right now`;
  }

  if (items.length === 0) {
    wrap.innerHTML = `<p style="color:#6D645D; padding:18px 0;">Nothing under that filter right now.</p>`;
    return;
  }

  wrap.innerHTML = items.map((m) => {
    const liveUnits = countsMap.get(m.id);
    const addon = m.customizationGroups?.[0]?.options?.[1];
    return `
      <div class="v1-dish">
        <div class="v1-dish-top">
          <span class="v1-dish-name">
            <span class="diet-mark ${m.veg ? 'veg' : 'nonveg'}"></span>
            ${m.name}
          </span>
          <span class="v1-leader"></span>
          <span class="v1-price">${m.price}</span>
        </div>
        <p class="v1-desc">${m.description}</p>
        ${addon && addon.priceDelta > 0 ? `<span class="v1-callout">upgrade: ${addon.label.toLowerCase()} .... +${addon.priceDelta}</span>` : ''}
        ${!addon?.priceDelta && liveUnits ? `<span class="v1-callout" style="background:#141110;">pouring at nearby tables now</span>` : ''}
      </div>
    `;
  }).join('');
}

document.getElementById('siteVegOnly')?.addEventListener('change', renderMenuPaper);

// Calm Entry QR drawer toggle
document.getElementById('toggleEntryDrawerBtn')?.addEventListener('click', () => {
  const drawer = document.getElementById('entryDrawer');
  const btn = document.getElementById('toggleEntryDrawerBtn');
  if (!drawer) return;
  const isOpen = drawer.classList.toggle('open');
  if (btn) btn.textContent = isOpen ? 'Close' : 'Hold My Spot';
});

// Entry QR Pass form submit
document.getElementById('waitlistForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target).entries());
  try {
    const res = await fetch('/api/waitlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, reservationType: 'Entry QR Scan' })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not issue pass');

    appState = data.state;
    renderAll();

    const pass = document.getElementById('waitlistPassResult');
    pass.style.display = 'block';
    pass.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="mono" style="font-size:0.72rem; color:#4ADE80; font-weight:700;">GUARD GATE PASS ISSUED</span>
        <strong class="stencil" style="font-size:1.5rem; color:var(--social-orange);">${data.entry.token}</strong>
      </div>
      <div style="font-weight:600; font-size:0.94rem; margin-top:6px;">
        ${data.entry.guestName} · ${data.entry.partySize} guests (${data.entry.zonePreference})
      </div>
      <div style="font-size:0.8rem; color:var(--social-muted); margin-top:4px;">
        Estimated wait ~${data.entry.quotedWaitMin} mins. Show this pass at the gate when it turns green.
      </div>
    `;
    e.target.reset();
    toast(`Gate Pass ${data.entry.token} issued — synced live with Venue Ops.`);
  } catch (err) {
    toast(err.message);
  }
});

document.getElementById('replaySplashBtn')?.addEventListener('click', () => {
  window.openSocialSplashGame?.(false);
});

async function init() {
  const res = await fetch('/api/state');
  appState = await res.json();
  renderAll();

  const ev = new EventSource('/api/events');
  const onUpdate = (e) => {
    try {
      appState = JSON.parse(e.data);
      renderAll();
    } catch {}
  };
  ['init', 'state', 'waitlist_joined', 'waitlist_updated', 'table_updated', 'order_placed', 'item_updated', 'bar_batch_updated', 'bill_paid', 'reset'].forEach((n) => {
    ev.addEventListener(n, onUpdate);
  });
}

init();
