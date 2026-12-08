// S(#)CIAL Guest Mobile App v2 — Full Co-Ordering, Synced Timers + Nudge + ₹50 Comp,
// Lockable Pay Bill (1 Reversal), Bottom Split, Center # Entry QR Scanner, Customizations & Gamified Club

let state = null;
let currentTableId = new URLSearchParams(location.search).get('table') || 'T-24';
let activeDinerName = 'Aryan Sharma';
let currentTab = 'menu';
let selectedCategory = 'alcohol';
let selectedSubCategory = 'All';
let vegOnly = false;
let searchQuery = '';
let cart = []; // [{ key, menuId, name, price, priceDelta, variant, qty, veg }]
let splitMode = 'equal'; // 'equal' | 'diner' | 'split_fd' | 'items'
let splitPeople = 4;
let selectedSplitItemIds = new Set();
let activeGuardPassId = null;
let serverOffsetMs = 0;

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

function toast(msg) {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function nowSynced() {
  return Date.now() + serverOffsetMs;
}

function fmtCountdown(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function getActiveTable() {
  return state?.tables?.find((t) => t.id === currentTableId) || state?.tables?.[0];
}

function getActiveOrder() {
  const table = getActiveTable();
  if (!table || !table.currentOrderId) return null;
  return state.orders.find((o) => o.id === table.currentOrderId) || null;
}

function isOrderingLocked() {
  const ord = getActiveOrder();
  return ord && ord.billLockState && ord.billLockState !== 'ordering';
}

function updateHeaderAndBadges() {
  const table = getActiveTable();
  const lp = state?.loyaltyProfile;
  if (!table || !lp) return;

  document.getElementById('activeTableLabel').textContent = `Table: ${table.id}`;
  document.getElementById('activeDinerBadge').textContent = activeDinerName;
  document.getElementById('tierHeaderBadge').textContent = `Tier ${lp.tierLevel} · ${lp.tierName}`;
  document.getElementById('tableMatesCountBadge').textContent = `${(table.tablemates || [table.guestName]).filter(Boolean).length} AT TABLE`;
  document.getElementById('cartOrderingAs').textContent = activeDinerName.split(' ')[0];

  const ord = getActiveOrder();
  const liveCount = ord
    ? ord.rounds.flatMap((r) => r.items).filter((i) => i.status !== 'served').length
    : 0;
  const badge = document.getElementById('activeOrdersBadge');
  if (badge) {
    badge.style.display = liveCount > 0 ? 'inline-block' : 'none';
    badge.textContent = liveCount;
  }

  const lockBadge = document.getElementById('billLockBadge');
  if (lockBadge) {
    lockBadge.textContent = isOrderingLocked() ? '✓' : '🔒';
    lockBadge.style.background = isOrderingLocked() ? '#16A34A' : '#FF6900';
  }

  const totalQty = cart.reduce((s, c) => s + c.qty, 0);
  const floatEl = document.getElementById('cartFloat');
  if (totalQty > 0 && currentTab === 'menu' && !isOrderingLocked()) {
    floatEl.classList.add('show');
    document.getElementById('cartSummaryTop').textContent = `${totalQty} ITEM${totalQty > 1 ? 'S' : ''} READY TO FIRE`;
  } else {
    floatEl.classList.remove('show');
  }
}

// ---------- CART & CUSTOMIZATION FLOW (Repeat Same vs Customize New) ----------

function addItemToCartDirect(item, variantLabel, priceDelta = 0) {
  const key = `${item.id}::${variantLabel}`;
  const existing = cart.find((c) => c.key === key);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      key,
      menuId: item.id,
      name: item.name,
      price: item.price + priceDelta,
      priceDelta,
      variant: variantLabel,
      qty: 1,
      veg: item.veg
    });
  }
  updateHeaderAndBadges();
  renderCurrentTab();
}

function getCartItemsForMenuId(menuId) {
  return cart.filter((c) => c.menuId === menuId);
}

function handleMenuAddClick(menuId) {
  if (isOrderingLocked()) {
    toast('Ordering is locked for Pay Bill! Go to Pay Bill to finish or use your 1-time reopen.');
    return;
  }
  const item = state.menu.find((m) => m.id === menuId);
  if (!item) return;
  if (item.available === false) {
    toast(window.SocialVoice.say('soldOut', { name: item.name }, 'app'));
    return;
  }

  const existingEntries = getCartItemsForMenuId(menuId);
  if (item.customizable && item.customizationGroups?.length) {
    if (existingEntries.length > 0) {
      openRepeatOrCustomizeDialog(item, existingEntries[existingEntries.length - 1]);
    } else {
      openCustomizeDialog(item);
    }
  } else {
    addItemToCartDirect(item, item.defaultVariant || 'Regular', 0);
  }
}

function openCustomizeDialog(item) {
  const dlg = document.getElementById('customizeDialog');
  document.getElementById('custTitle').textContent = `CUSTOMIZE · ${item.name}`;
  const body = document.getElementById('customizeBody');

  const selections = {};
  item.customizationGroups.forEach((g, gi) => {
    selections[gi] = g.type === 'radio' ? [0] : [];
  });

  function renderCust() {
    let delta = 0;
    const labels = [];
    item.customizationGroups.forEach((g, gi) => {
      for (const oi of selections[gi]) {
        const opt = g.options[oi];
        if (opt) {
          delta += opt.priceDelta || 0;
          labels.push(opt.label);
        }
      }
    });

    body.innerHTML = `
      <div style="font-size:0.78rem; color:#6E655F; margin-bottom:12px;">${item.description}</div>
      ${item.customizationGroups.map((g, gi) => `
        <div style="margin-bottom:14px;">
          <div style="font-size:0.74rem; font-weight:800; text-transform:uppercase; color:#171717; margin-bottom:6px;">
            ${g.title} <span style="color:#9E9691; font-weight:500;">(${g.type === 'radio' ? 'Pick 1' : 'Optional'})</span>
          </div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            ${g.options.map((opt, oi) => {
              const checked = selections[gi].includes(oi);
              return `
                <label style="display:flex; justify-content:space-between; align-items:center; padding:9px 11px; border:1.5px solid ${checked ? '#FF6900' : '#E8E3DC'}; background:${checked ? '#FFF6F0' : '#FFFFFF'}; border-radius:10px; cursor:pointer; font-size:0.84rem; font-weight:600;">
                  <span style="display:flex; align-items:center; gap:8px;">
                    <input type="${g.type === 'radio' ? 'radio' : 'checkbox'}" name="cg_${gi}" data-gi="${gi}" data-oi="${oi}" ${checked ? 'checked' : ''} style="accent-color:#FF6900;" />
                    ${opt.label}
                  </span>
                  <span class="mono" style="font-size:0.78rem; color:${opt.priceDelta ? '#FF6900' : '#6E655F'};">
                    ${opt.priceDelta ? `+₹${opt.priceDelta}` : 'Included'}
                  </span>
                </label>
              `;
            }).join('')}
          </div>
        </div>
      `).join('')}

      <button type="button" id="confirmCustAdd" class="btn btn-orange" style="width:100%; margin-top:6px;">
        Add to Round · ₹${item.price + delta}
      </button>
    `;

    body.querySelectorAll('input[data-gi]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const gi = Number(inp.dataset.gi);
        const oi = Number(inp.dataset.oi);
        const group = item.customizationGroups[gi];
        if (group.type === 'radio') {
          selections[gi] = [oi];
        } else {
          if (selections[gi].includes(oi)) selections[gi] = selections[gi].filter((x) => x !== oi);
          else selections[gi].push(oi);
        }
        renderCust();
      });
    });

    body.querySelector('#confirmCustAdd')?.addEventListener('click', () => {
      addItemToCartDirect(item, labels.join(' · ') || item.defaultVariant, delta);
      dlg.close();
      toast(`Added ${item.name} (${labels.join(', ')})`);
    });
  }

  renderCust();
  dlg.showModal();
}

function openRepeatOrCustomizeDialog(item, lastEntry) {
  const dlg = document.getElementById('repeatDialog');
  const body = document.getElementById('repeatBody');
  body.innerHTML = `
    <div style="font-weight:800; font-size:0.96rem; margin-bottom:4px;">${item.name}</div>
    <div style="background:#FFF6F0; border:1.5px solid #FF6900; border-radius:12px; padding:12px; margin:10px 0 16px;">
      <div class="mono" style="font-size:0.66rem; color:#FF6900; font-weight:800;">YOUR LAST CUSTOMIZATION</div>
      <div style="font-size:0.86rem; font-weight:700; margin-top:4px;">${lastEntry.variant}</div>
      <div class="mono" style="font-size:0.78rem; color:#6E655F; margin-top:2px;">₹${lastEntry.price} each · Currently ${lastEntry.qty} in round</div>
    </div>
    <div style="display:flex; flex-direction:column; gap:9px;">
      <button type="button" id="btnRepeatSame" class="btn btn-orange" style="width:100%;">
        Repeat Same (+1) →
      </button>
      <button type="button" id="btnCustomizeNew" class="btn btn-outline-orange" style="width:100%;">
        + I'll Choose (Customize New)
      </button>
    </div>
  `;
  body.querySelector('#btnRepeatSame').addEventListener('click', () => {
    lastEntry.qty += 1;
    dlg.close();
    updateHeaderAndBadges();
    renderCurrentTab();
    toast(`Added +1 ${item.name} (${lastEntry.variant})`);
  });
  body.querySelector('#btnCustomizeNew').addEventListener('click', () => {
    dlg.close();
    openCustomizeDialog(item);
  });
  dlg.showModal();
}

function decrementCartByMenuId(menuId) {
  for (let i = cart.length - 1; i >= 0; i--) {
    if (cart[i].menuId === menuId) {
      cart[i].qty -= 1;
      if (cart[i].qty <= 0) cart.splice(i, 1);
      break;
    }
  }
  updateHeaderAndBadges();
  renderCurrentTab();
}

function changeCartKeyQty(key, delta) {
  const idx = cart.findIndex((c) => c.key === key);
  if (idx < 0) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  updateHeaderAndBadges();
  renderCurrentTab();
  if (document.getElementById('cartDialog').open) renderCartDialog();
}

async function sendTablePing(type, note) {
  const res = await fetch(`/api/tables/${encodeURIComponent(currentTableId)}/ping`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, note })
  });
  const data = await res.json();
  if (res.ok) {
    state = data.state;
    const table = getActiveTable();
    toast(`${type} sent to ${table?.serverName || 'your server'}!`);
  }
}

async function fireOrderRound(itemsToPlace) {
  if (isOrderingLocked()) {
    toast('Ordering is locked — reopen from Pay Bill if you still have your 1 reversal.');
    return;
  }
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tableId: currentTableId, items: itemsToPlace, orderedBy: activeDinerName })
  });
  const data = await res.json();
  if (!res.ok) return toast(data.error || window.SocialVoice.say('genericError', {}, 'app'));
  state = data.state;
  cart = [];
  document.getElementById('cartDialog').close();
  currentTab = 'orders';
  syncNavButtons();
  renderAll();
  toast(window.SocialVoice.say('orderPlaced', { n: data.round.roundNumber }, 'app'));
}

// ---------- TAB 1: MENU (With Tier > 1 "Your Usuals" below Menu Decisions!) ----------

function renderMenuTab(body) {
  const table = getActiveTable();
  const lp = state.loyaltyProfile;
  const locked = isOrderingLocked();
  const trending = state.computed.socialProof.trendingItems.filter((t) => t.available !== false).slice(0, 3);
  const usualItems = (lp.frequentMenuIds || []).map((id) => state.menu.find((m) => m.id === id)).filter(Boolean);

  let items = state.menu.filter((m) => {
    if (vegOnly && !m.veg) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return m.name.toLowerCase().includes(q) || m.subCategory.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
    }
    if (m.category !== selectedCategory) return false;
    if (selectedSubCategory !== 'All' && m.subCategory !== selectedSubCategory) return false;
    return true;
  });
  // Sold-out (86'd) items sink to the bottom but stay visible, so guests know it exists and isn't just missing.
  items = [...items.filter((m) => m.available !== false), ...items.filter((m) => m.available === false)];

  const subCats = ['All', ...new Set(state.menu.filter((m) => m.category === selectedCategory).map((m) => m.subCategory))];

  body.innerHTML = `
    ${locked ? `
      <div style="background:#FFF6F0; border:1.5px solid var(--social-orange); border-radius:12px; padding:11px 12px; margin-bottom:11px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div style="font-size:0.78rem; font-weight:700;">🔒 Ordering concluded for Pay Bill.</div>
        <button type="button" id="jumpBillBtn" class="btn btn-orange btn-sm" style="padding:5px 10px; font-size:0.72rem;">Go to Pay Bill →</button>
      </div>
    ` : ''}

    <div class="quick-pings">
      <button class="ping-chip" data-ping="#paani" data-note="Fresh #paani water glasses please">💧 #paani</button>
      <button class="ping-chip" data-ping="Clear Plates" data-note="Ready to clear empty glasses & plates">🍽️ Clear Plates</button>
      <button class="ping-chip" data-ping="Call Server" data-note="Guest wants quick assistance">🙋 ${table?.serverName || 'Server'}</button>
      <button class="ping-chip" data-ping="Move Table" data-note="Requesting quieter spot if available">🔇 Quieter Spot</button>
    </div>

    <div class="filter-bar">
      <input id="appSearch" class="search-input" type="search" placeholder="Search Patiala, Momos, Grenade..." value="${searchQuery}" />
      <label class="veg-toggle">
        <input id="appVegOnly" type="checkbox" ${vegOnly ? 'checked' : ''} style="accent-color:#16A34A;" />
        Veg Only
      </label>
    </div>

    ${!searchQuery.trim() ? `
      <!-- Top-Level Menu Decisions -->
      <div class="cat-grid">
        ${state.categories.map((cat) => `
          <button type="button" class="cat-tile ${selectedCategory === cat.id ? 'active' : ''}" data-cat="${cat.id}">
            <img src="${cat.image}" alt="" />
            <span class="st">${cat.bracketLabel}</span>
            <span class="lb">${cat.label}</span>
          </button>
        `).join('')}
      </div>

      <!-- TIER > 1 EXCLUSIVE: FREQUENTLY ORDERED ("YOUR USUALS") BELOW MENU DECISIONS -->
      ${lp.tierLevel > 1 ? `
        <div class="usuals-strip">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="mono" style="font-size:0.68rem; font-weight:800; color:var(--social-orange);">⚡ YOUR USUALS · TIER ${lp.tierLevel} ${lp.tierName.toUpperCase()}</span>
            <span style="font-size:0.66rem; color:#D4CEC9;">Order on the go</span>
          </div>
          <div class="usuals-rail">
            ${usualItems.map((u) => `
              <div class="usual-card">
                <div>
                  <div style="font-size:0.78rem; font-weight:800; line-height:1.2;">${u.name}</div>
                  <div style="font-size:0.66rem; color:#9E9691; margin-top:2px;">${u.defaultVariant}</div>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <strong class="mono" style="font-size:0.78rem; color:#FF6900;">₹${u.price}</strong>
                  ${u.available === false ? `<span class="stamp deva red" style="font-size:0.66rem;">ख़त्म</span>` : `<button type="button" data-usual-add="${u.id}" style="background:#FF6900; color:#fff; border:none; border-radius:6px; padding:4px 8px; font-size:0.68rem; font-weight:800; cursor:pointer;" ${locked ? 'disabled' : ''}>+1 GO</button>`}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : `
        <div style="background:#F7F5F2; border:1px dashed #D6CEC6; border-radius:11px; padding:9px 11px; margin-bottom:12px; font-size:0.74rem; color:#6E655F;">
          🔒 Unlock <strong>Tier 2 VIP</strong> in the Club tab to pin <strong>Your Usuals</strong> right here for 1-tap ordering!
        </div>
      `}

      <div class="subcat-strip">
        ${subCats.map((sc) => `
          <button type="button" class="subcat-pill ${selectedSubCategory === sc ? 'active' : ''}" data-subcat="${sc}">${sc}</button>
        `).join('')}
      </div>

      <div class="others-plate">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:7px;">
          <span class="mono" style="font-size:0.66rem; font-weight:800; color:var(--social-orange);">● LIVE FROM ${state.computed.socialProof.liveTablesOrdering} ACTIVE TABLES</span>
          <span style="font-size:0.66rem; color:#9E9691;">What's on others' plates</span>
        </div>
        <div style="display:flex; gap:8px; overflow-x:auto;">
          ${trending.map((t) => `
            <button type="button" data-quickadd="${t.id}" style="flex-shrink:0; background:#231F1F; border:1px solid rgba(255,105,0,0.35); color:#fff; border-radius:10px; padding:7px 10px; text-align:left; cursor:pointer; min-width:150px;" ${locked ? 'disabled' : ''}>
              <div style="font-size:0.74rem; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${t.name}</div>
              <div style="display:flex; justify-content:space-between; margin-top:3px; font-size:0.66rem;">
                <span class="mono" style="color:#FF6900;">🔥 ${t.orderedUnits} pouring</span>
                <span style="font-weight:800;">+ ₹${t.price}</span>
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <!-- Dish List -->
    <div>
      ${items.length === 0 ? `<p style="text-align:center; color:#6E655F; padding:24px 0;">No items match that filter.</p>` : items.map((m) => {
        const entries = getCartItemsForMenuId(m.id);
        const totalInCart = entries.reduce((s, e) => s + e.qty, 0);
        const soldOut = m.available === false;
        return `
          <div class="dish-row ${soldOut ? 'is-86' : ''}">
            <div class="dish-thumb-wrap">
              <img src="${m.image}" alt="${m.name}" />
              ${m.flavorTag ? `<span class="dish-flavor-tag" style="background:${m.accentColor || '#171717'};">${m.flavorTag}</span>` : ''}
            </div>
            <div>
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span class="diet-mark ${m.veg ? 'veg' : 'nonveg'}"></span>
                ${m.badge ? `<span class="mono" style="font-size:0.6rem; font-weight:800; color:var(--social-orange); background:#FFF3EB; padding:2px 6px; border-radius:4px;">${m.badge}</span>` : ''}
                <span style="font-size:0.68rem; color:#6E655F;">⏱ ~${m.prepMinutes}m</span>
              </div>
              <div style="font-weight:800; font-size:0.92rem; margin-top:3px;">${m.name}</div>
              <div style="font-size:0.75rem; color:#6E655F; margin:3px 0 7px; line-height:1.35;">${m.description}</div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <strong class="mono" style="font-size:0.93rem;">₹${m.price}</strong>
                  ${m.customizable ? `<div style="font-size:0.63rem; color:#FF6900; font-weight:700;">Customizable</div>` : ''}
                </div>
                ${soldOut ? `<span class="stamp deva red" title="Sold out tonight">ख़त्म</span>` : totalInCart > 0 ? `
                  <div style="display:inline-flex; align-items:center; gap:8px; background:var(--social-orange); color:#fff; border-radius:8px; padding:4px 8px; font-weight:800;">
                    <button type="button" data-dec="${m.id}" style="border:none; background:none; color:#fff; font-weight:900; cursor:pointer; font-size:1rem;">−</button>
                    <span class="mono" style="font-size:0.84rem;">${totalInCart}</span>
                    <button type="button" data-add="${m.id}" style="border:none; background:none; color:#fff; font-weight:900; cursor:pointer; font-size:1rem;">+</button>
                  </div>
                ` : `
                  <button type="button" class="add-btn" data-add="${m.id}" ${locked ? 'disabled style="opacity:0.45;"' : ''}>ADD +</button>
                `}
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <div style="margin-top:18px; padding:13px; background:var(--social-offwhite); border-radius:12px; text-align:center; font-size:0.7rem; color:#6E655F;">
      <div class="social-logo" style="font-size:1.1rem; color:#171717;">S<span class="hash-o">(#)</span>CIAL</div>
      <div style="margin-top:3px;">100% Owned Brand App · Zero White-Label Lag · Cached Offline</div>
    </div>
  `;

  body.querySelector('#jumpBillBtn')?.addEventListener('click', () => { currentTab = 'bill'; syncNavButtons(); renderAll(); });
  body.querySelectorAll('.ping-chip').forEach((b) => b.addEventListener('click', () => sendTablePing(b.dataset.ping, b.dataset.note)));
  body.querySelector('#appSearch')?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderMenuTab(body);
    const inp = body.querySelector('#appSearch');
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });
  body.querySelector('#appVegOnly')?.addEventListener('change', (e) => { vegOnly = e.target.checked; renderMenuTab(body); });
  body.querySelectorAll('.cat-tile').forEach((b) => b.addEventListener('click', () => { selectedCategory = b.dataset.cat; selectedSubCategory = 'All'; renderMenuTab(body); }));
  body.querySelectorAll('.subcat-pill').forEach((b) => b.addEventListener('click', () => { selectedSubCategory = b.dataset.subcat; renderMenuTab(body); }));
  body.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => handleMenuAddClick(b.dataset.add)));
  body.querySelectorAll('[data-usual-add]').forEach((b) => b.addEventListener('click', () => {
    const item = state.menu.find((m) => m.id === b.dataset.usualAdd);
    if (item && item.available === false) return toast(window.SocialVoice.say('soldOut', { name: item.name }, 'app'));
    if (item && !isOrderingLocked()) {
      addItemToCartDirect(item, item.defaultVariant || 'Regular', 0);
      toast(`Quick-added your usual: ${item.name}!`);
    }
  }));
  body.querySelectorAll('[data-quickadd]').forEach((b) => b.addEventListener('click', () => handleMenuAddClick(b.dataset.quickadd)));
  body.querySelectorAll('[data-dec]').forEach((b) => b.addEventListener('click', () => decrementCartByMenuId(b.dataset.dec)));
}

// ---------- TAB 2: ORDERS (NO PRICES! "Ordered by" Attribution + Synced Timer + 1-Time Nudge + ₹50 Comp) ----------

function statusLabel(st, station) {
  if (st === 'queued') return station.startsWith('bar') ? 'Queued · Bar' : 'Queued · Kitchen';
  if (st === 'preparing') return station.startsWith('bar') ? 'Mixing at Bar' : 'Cooking Now';
  if (st === 'ready') return 'Ready · On Runner';
  return 'Delivered ✓';
}

function renderItemTimerBlock(it) {
  if (it.status === 'served') return '';
  const now = nowSynced();
  const dueMs = new Date(it.dueAt).getTime();
  const nudgeDueMs = it.nudgeDueAt ? new Date(it.nudgeDueAt).getTime() : 0;

  if (it.delayCompApplied) {
    return `
      <div class="comp-banner">
        🎉 <strong>₹50 OFF CREDITED!</strong> We missed the extended grace timer on this order — ₹50 has been automatically discounted from your final bill.
      </div>
    `;
  }

  if (it.nudged) {
    const remGrace = (nudgeDueMs - now) / 1000;
    if (remGrace > 0) {
      return `
        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:6px;">
          <span class="timer-pill grace" data-live-timer="${it.id}" data-deadline="${it.nudgeDueAt}" data-mode="grace">
            ⏱ GRACE +20%: ${fmtCountdown(remGrace)}
          </span>
          <span style="font-size:0.66rem; color:#B45309; font-weight:700;">Nudged Bar/Kitchen · ₹50 off if missed</span>
          <button type="button" data-ff-timer="${it.id}" style="border:none; background:none; color:#6E655F; font-size:0.64rem; text-decoration:underline; cursor:pointer;">⏩ Demo Expire</button>
        </div>
      `;
    }
    return `<div class="comp-banner">🎉 <strong>₹50 OFF CREDITED!</strong> Delay compensation applied automatically.</div>`;
  }

  const remInit = (dueMs - now) / 1000;
  if (remInit > 0) {
    return `
      <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap; margin-top:6px;">
        <span class="timer-pill" data-live-timer="${it.id}" data-deadline="${it.dueAt}" data-mode="initial">
          ⏱ ARRIVING IN ${fmtCountdown(remInit)}
        </span>
        <button type="button" data-ff-timer="${it.id}" style="border:none; background:none; color:#6E655F; font-size:0.64rem; text-decoration:underline; cursor:pointer;">⏩ Demo Expire</button>
      </div>
    `;
  }

  // Initial timer elapsed & not nudged yet -> show 1-time NUDGE button (+20% grace)!
  const graceSec = Math.max(15, Math.round((it.initialPrepSec || 300) * 0.20));
  const graceLabel = graceSec >= 60 ? `+${(graceSec / 60).toFixed(graceSec % 60 === 0 ? 0 : 1)}m` : `+${graceSec}s`;
  return `
    <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap; margin-top:6px;">
      <span class="timer-pill overdue">⏱ TIME ELAPSED</span>
      <button type="button" class="btn btn-orange btn-sm" style="padding:4px 11px; font-size:0.7rem;" data-nudge-item="${it.id}">
        🔔 NUDGE ONCE (${graceLabel} grace)
      </button>
    </div>
  `;
}

function renderOrdersTab(body) {
  const table = getActiveTable();
  const order = getActiveOrder();
  const locked = isOrderingLocked();

  if (!order || order.rounds.length === 0) {
    body.innerHTML = `
      <div style="text-align:center; padding:42px 16px;">
        <div class="stencil" style="font-size:1.4rem;">NO ROUNDS YET ON ${table?.id}</div>
        <p style="font-size:0.86rem; color:#6E655F;">Tap Menu to fire your first round straight to the Bar &amp; Kitchen.</p>
      </div>
    `;
    return;
  }

  const roundsRev = [...order.rounds].reverse();
  const tickerItems = state.computed.socialProof.tickerText.join(' · ');

  body.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <div>
        <div class="stencil" style="font-size:1.28rem;">TABLE ${table.id} LIVE ORDERS</div>
        <div class="mono" style="font-size:0.7rem; color:#6E655F;">Order #${order.id} · Synced Bar &amp; Kitchen Timers · Prices hidden until Pay Bill</div>
      </div>
    </div>

    ${roundsRev.map((r) => `
      <div class="round-block">
        <div class="round-head">
          <div>
            <strong class="mono" style="font-size:0.8rem;">ROUND ${r.roundNumber}</strong>
            <span style="font-size:0.7rem; color:#6E655F; margin-left:6px;">${new Date(r.placedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          ${!locked ? `
            <button type="button" class="btn btn-outline-orange btn-sm" style="padding:4px 9px; font-size:0.68rem;" data-repeat-round="${r.roundNumber}">
              ↻ REPEAT ROUND
            </button>
          ` : ''}
        </div>

        ${r.items.map((it) => {
          const isMe = (it.orderedBy || '') === activeDinerName;
          return `
            <div class="order-item-line">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                <div style="flex:1;">
                  <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <span class="diet-mark ${it.veg ? 'veg' : 'nonveg'}"></span>
                    <strong style="font-size:0.86rem;">${it.qty}× ${it.name}</strong>
                  </div>
                  <div style="font-size:0.72rem; color:#6E655F; margin:2px 0 5px;">${it.variant}</div>
                  <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <span class="ordered-by-pill ${isMe ? '' : 'peer'}">Ordered by ${it.orderedBy || order.guestName}</span>
                    <span class="status-chip st-${it.status}">${statusLabel(it.status, it.station)}</span>
                  </div>
                  ${renderItemTimerBlock(it)}
                </div>
                ${!locked ? `
                  <button type="button" class="add-btn" style="padding:5px 9px; font-size:0.68rem;" data-reorder-item="${it.menuId}" data-reorder-var="${it.variant}">REORDER</button>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `).join('')}

    <div style="background:#171717; color:#FFFFFF; border-radius:12px; padding:11px 13px; margin-top:8px;">
      <div class="mono" style="font-size:0.64rem; color:var(--social-orange); font-weight:800;">▶ LIVE FROM NEARBY TABLES</div>
      <div style="font-size:0.75rem; color:#E5E5E5; margin-top:3px;">${tickerItems}</div>
    </div>
  `;

  body.querySelectorAll('[data-reorder-item]').forEach((b) =>
    b.addEventListener('click', () => fireOrderRound([{ menuId: b.dataset.reorderItem, variant: b.dataset.reorderVar, qty: 1 }]))
  );
  body.querySelectorAll('[data-repeat-round]').forEach((b) =>
    b.addEventListener('click', () => {
      const round = order.rounds.find((x) => x.roundNumber === Number(b.dataset.repeatRound));
      if (round) fireOrderRound(round.items.map((it) => ({ menuId: it.menuId, variant: it.variant, qty: it.qty })));
    })
  );
  body.querySelectorAll('[data-nudge-item]').forEach((b) =>
    b.addEventListener('click', async () => {
      const res = await fetch(`/api/orders/items/${encodeURIComponent(b.dataset.nudgeItem)}/nudge`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) return toast(data.error);
      state = data.state;
      renderAll();
      toast(`Nudge sent to Bar/Kitchen! +${data.item.nudgeAddedSec}s (+20%) grace started — ₹50 off if missed.`);
    })
  );
  body.querySelectorAll('[data-ff-timer]').forEach((b) =>
    b.addEventListener('click', async () => {
      const res = await fetch(`/api/orders/items/${encodeURIComponent(b.dataset.ffTimer)}/fast-forward`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        state = data.state;
        renderAll();
        if (data.item.delayCompApplied) toast('🎉 Grace timer elapsed — ₹50 Delay Compensation auto-applied!');
        else toast('Timer expired — tap NUDGE ONCE (+20% grace)!');
      }
    })
  );
}

// ---------- TAB 3: PAY BILL (Lock/Unlock with 1 Reversal, Qty × Price, Lump-Sum Discount, Split at Bottom) ----------

function renderBillTab(body) {
  const table = getActiveTable();
  const bill = state.computed.bills[table?.id];
  if (!bill) {
    body.innerHTML = `<div style="text-align:center; padding:42px 16px; color:#6E655F;">No active bill for ${table?.id} yet.</div>`;
    return;
  }

  // GATE: Payable only unlocks when user clicks Unlock Payable (concluding ordering drive, 1 reversal allowed!)
  if (bill.billLockState === 'ordering' && !bill.paid) {
    body.innerHTML = `
      <div style="background:#171717; color:#FFFFFF; border-radius:18px; padding:24px 20px; border:1.5px solid var(--social-orange); text-align:center;">
        <div style="font-size:2.2rem;">🔒</div>
        <div class="stencil" style="font-size:1.55rem; margin-top:8px; color:#FF6900;">UNLOCK PAYABLE &amp; E-BILL</div>
        <p style="font-size:0.86rem; color:#D4CEC9; margin:10px 0 16px; line-height:1.5;">
          Tapping <strong>Conclude Ordering</strong> locks your table's ordering drive and reveals the complete itemized bill with prices, lump-sum SOCIAL Club discount, and split options.
        </p>
        <div style="background:#231F1F; border:1px solid rgba(255,255,255,0.12); border-radius:12px; padding:12px; font-size:0.78rem; color:#FDE68A; margin-bottom:18px;">
          ${bill.reopenUsed
            ? '⚠️ <strong>Final Lock:</strong> You already used your 1-time reorder reversal. Locking now will permanently conclude ordering for this session.'
            : '↻ <strong>1 Reversal Allowed:</strong> Changed your mind after checking the bill? You can reverse back to Menu &amp; reorder <strong>once</strong>.'}
        </div>
        <button type="button" id="unlockPayableBtn" class="btn btn-orange" style="width:100%; padding:14px;">
          Conclude Ordering &amp; Unlock Bill →
        </button>
      </div>
    `;
    body.querySelector('#unlockPayableBtn').addEventListener('click', async () => {
      const res = await fetch(`/api/bills/${encodeURIComponent(table.id)}/lock`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        state = data.state;
        renderAll();
        toast('Payable unlocked! Complete bill & prices are now visible.');
      }
    });
    return;
  }

  // Split Calculator HTML (rendered cleanly AT THE BOTTOM after the user sees the full bill!)
  let splitHtml = '';
  if (splitMode === 'equal') {
    const perPerson = (bill.payableAmount / splitPeople).toFixed(2);
    splitHtml = `
      <div style="display:flex; align-items:center; justify-content:space-between; background:#FFF6F0; border:1px solid #FFD4B8; border-radius:10px; padding:10px 12px;">
        <div>
          <div style="font-size:0.7rem; color:#6E655F; font-weight:700;">SPLIT EQUALLY AMONG</div>
          <div style="display:flex; align-items:center; gap:8px; margin-top:4px;">
            <button type="button" id="decSplit" class="add-btn" style="padding:2px 9px;">−</button>
            <strong class="mono">${splitPeople} Guests</strong>
            <button type="button" id="incSplit" class="add-btn" style="padding:2px 9px;">+</button>
          </div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:0.68rem; color:#6E655F;">PER PERSON</div>
          <div class="mono" style="font-size:1.22rem; font-weight:800; color:var(--social-orange);">₹${perPerson}</div>
        </div>
      </div>
    `;
  } else if (splitMode === 'diner') {
    splitHtml = `
      <div style="display:flex; flex-direction:column; gap:6px;">
        ${bill.byDiner.map((d) => `
          <div style="display:flex; justify-content:space-between; align-items:center; background:#F7F5F2; border-radius:9px; padding:8px 11px;">
            <div>
              <strong style="font-size:0.82rem;">${d.name}</strong>
              <div style="font-size:0.68rem; color:#6E655F;">${d.itemCount} items · incl. proportional club off &amp; tax</div>
            </div>
            <strong class="mono" style="color:var(--social-orange); font-size:0.98rem;">₹${d.sharePayable.toLocaleString('en-IN')}</strong>
          </div>
        `).join('')}
      </div>
    `;
  } else if (splitMode === 'split_fd') {
    const foodWithTax = Number((bill.foodNet + bill.cgst + bill.sgst).toFixed(2));
    const alcWithTax = Number((bill.alcoholNet + bill.vat).toFixed(2));
    splitHtml = `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:10px; padding:10px;">
          <div style="font-size:0.68rem; font-weight:800; color:#15803D;">FOOD + 5% GST</div>
          <div class="mono" style="font-size:1.05rem; font-weight:800; margin-top:2px;">₹${foodWithTax.toLocaleString('en-IN')}</div>
        </div>
        <div style="background:#FFF6F0; border:1px solid #FFD4B8; border-radius:10px; padding:10px;">
          <div style="font-size:0.68rem; font-weight:800; color:#C2410C;">DRINKS + 18.9% VAT</div>
          <div class="mono" style="font-size:1.05rem; font-weight:800; margin-top:2px;">₹${alcWithTax.toLocaleString('en-IN')}</div>
        </div>
      </div>
    `;
  } else {
    let selNet = 0, selTax = 0;
    const discRatio = 1 - (bill.discountPct / 100);
    for (const it of bill.items) {
      if (selectedSplitItemIds.has(it.id)) {
        const net = it.lineGross * discRatio;
        selNet += net;
        selTax += it.taxType === 'alcohol' ? net * 0.189 : net * 0.05;
      }
    }
    splitHtml = `
      <div style="background:#F7F5F2; border-radius:10px; padding:10px; display:flex; justify-content:space-between; align-items:center;">
        <span style="font-size:0.74rem; color:#6E655F;">Tap bill rows above to claim (${selectedSplitItemIds.size} selected)</span>
        <strong class="mono" style="font-size:1.05rem; color:var(--social-orange);">₹${Math.round(selNet + selTax).toLocaleString('en-IN')}</strong>
      </div>
    `;
  }

  body.innerHTML = `
    <!-- 1-Time Reversal Banner (ONLY visible if locked_once and !reopenUsed and !paid) -->
    ${!bill.paid && bill.billLockState === 'locked_once' && !bill.reopenUsed ? `
      <div style="background:#FEF3C7; border:1.5px solid #F59E0B; border-radius:12px; padding:10px 12px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div style="font-size:0.74rem; color:#78350F; font-weight:700;">Want one last round? You have <strong>1 reversal</strong> left.</div>
        <button type="button" id="reopenOrderingBtn" class="btn btn-dark btn-sm" style="padding:5px 10px; font-size:0.7rem;">↻ Reopen Menu</button>
      </div>
    ` : !bill.paid ? `
      <div style="background:#171717; color:#FDE68A; border-radius:10px; padding:8px 11px; margin-bottom:12px; font-size:0.72rem; font-weight:700;">
        ✓ Ordering finalized for Table ${table.id} (reversal extinguished). Ready to settle.
      </div>
    ` : ''}

    <div class="ebill-card">
      <div style="display:flex; justify-content:space-between; align-items:flex-start;">
        <div>
          <div class="social-logo" style="font-size:1.4rem; color:#171717;">S<span class="hash-o">(#)</span>CIAL</div>
          <div style="font-size:0.7rem; color:#6E655F;">Complete Itemized E-Bill · Cyber Hub SOCIAL</div>
        </div>
        <div style="text-align:right;">
          <div class="mono" style="font-size:0.74rem; font-weight:800;">#${bill.orderId}</div>
          <div style="font-size:0.68rem; color:#6E655F;">Table ${table.id}</div>
        </div>
      </div>

      <!-- EXACT FORMAT: Item | Qty × Price | Total (NO per-item 15% column!) -->
      <table class="bill-table">
        <thead>
          <tr>
            <th>Item</th>
            <th style="text-align:right;">Qty × Price</th>
            <th style="text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${bill.items.map((it) => {
            const checked = selectedSplitItemIds.has(it.id);
            return `
              <tr data-claim="${it.id}" style="cursor:${splitMode === 'items' ? 'pointer' : 'default'}; background:${splitMode === 'items' && checked ? '#FFF3EB' : 'transparent'};">
                <td>
                  ${splitMode === 'items' ? `<input type="checkbox" ${checked ? 'checked' : ''} style="accent-color:#FF6900; margin-right:4px;" />` : ''}
                  <strong>${it.name}</strong>
                  <div style="font-size:0.66rem; color:#6E655F;">${it.variant} · <span style="color:#171717; font-weight:600;">${it.orderedBy || bill.guestName}</span></div>
                  ${it.delayCompApplied ? `<div style="font-size:0.64rem; color:#16A34A; font-weight:800;">✓ ₹50 Delay SLA Credit applied</div>` : ''}
                </td>
                <td class="mono" style="text-align:right; color:#6E655F; white-space:nowrap;">${it.qty} × ₹${it.rate}</td>
                <td class="mono" style="text-align:right; font-weight:800;">₹${it.lineGross.toFixed(2)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>

      <!-- LUMP-SUM DISCOUNT & TAX SUMMARY AT BOTTOM -->
      <div style="border-top:1.5px dashed #D6CEC6; padding-top:10px; font-size:0.79rem; display:flex; flex-direction:column; gap:5px;">
        <div style="display:flex; justify-content:space-between;"><span>Gross Item Total</span><span class="mono">₹${bill.grossTotal.toFixed(2)}</span></div>
        <div style="display:flex; justify-content:space-between; color:#16A34A; font-weight:700;">
          <span>SOCIAL Club Lump-Sum Discount (-${bill.discountPct}%)</span>
          <span class="mono">-₹${bill.discountTotal.toFixed(2)}</span>
        </div>
        ${bill.delayCompTotal > 0 ? `
          <div style="display:flex; justify-content:space-between; color:#16A34A; font-weight:800;">
            <span>Delay SLA Compensation (${bill.delayCompCount} × ₹50)</span>
            <span class="mono">-₹${bill.delayCompTotal.toFixed(2)}</span>
          </div>
        ` : ''}
        <div style="display:flex; justify-content:space-between; font-weight:700;"><span>Net Subtotal</span><span class="mono">₹${bill.netSubtotal.toFixed(2)}</span></div>
        <div style="display:flex; justify-content:space-between; color:#6E655F;"><span>CGST (2.5% Food) + SGST (2.5% Food)</span><span class="mono">₹${(bill.cgst + bill.sgst).toFixed(2)}</span></div>
        <div style="display:flex; justify-content:space-between; color:#6E655F;"><span>VAT (18.9% Alcohol)</span><span class="mono">₹${bill.vat.toFixed(2)}</span></div>

        <label style="display:flex; justify-content:space-between; align-items:center; background:#F7F5F2; padding:8px 10px; border-radius:8px; margin:4px 0; cursor:pointer;">
          <span style="display:flex; align-items:center; gap:7px; font-weight:700; font-size:0.74rem;">
            <input type="checkbox" id="svcChargeToggle" ${bill.serviceChargeOptIn ? 'checked' : ''} style="accent-color:#FF6900;" />
            Optional 5% Staff Tip / Service Charge
          </span>
          <span class="mono" style="font-weight:700;">₹${bill.serviceCharge.toFixed(2)}</span>
        </label>
      </div>

      <!-- FINAL PAYABLE AMOUNT -->
      <div style="background:#F3EFEA; border-radius:12px; padding:14px; margin-top:11px;">
        <div style="display:flex; justify-content:space-between; align-items:baseline;">
          <strong style="font-size:0.95rem;">${bill.paid ? 'Paid Amount' : 'Payable Amount'}</strong>
          <strong class="mono" style="font-size:1.35rem; text-decoration:underline; text-decoration-color:var(--social-orange);">₹${bill.payableAmount.toLocaleString('en-IN')}.00</strong>
        </div>
        <div style="font-size:0.72rem; color:#6E655F; font-style:italic; margin-top:4px;">${bill.amountInWords}</div>
        ${bill.paid ? `
          <div style="color:#16A34A; font-weight:800; font-size:0.84rem; margin-top:8px;">✓ Paid Online · Thank you for chilling at S(#)CIAL</div>
        ` : `
          <button type="button" id="payNowBtn" class="btn btn-orange" style="width:100%; margin-top:12px;">
            Pay ₹${bill.payableAmount.toLocaleString('en-IN')} Instant UPI →
          </button>
        `}
      </div>

      <!-- SPLIT BILL SECTION MOVED TO BOTTOM SO GUESTS GLANCE AT BILL FIRST -->
      <div style="margin-top:16px; padding-top:14px; border-top:1.5px solid #EAE4DD;">
        <div class="mono" style="font-size:0.7rem; font-weight:800; color:#171717;">SPLIT THIS BILL WITH YOUR TABLE</div>
        <div style="font-size:0.72rem; color:#6E655F; margin-top:2px;">Now that you've checked the bill, choose how your crew wants to split:</div>
        <div class="split-tabs">
          <button type="button" class="split-tab ${splitMode === 'equal' ? 'active' : ''}" data-split="equal">Equal</button>
          <button type="button" class="split-tab ${splitMode === 'diner' ? 'active' : ''}" data-split="diner">By Diner</button>
          <button type="button" class="split-tab ${splitMode === 'split_fd' ? 'active' : ''}" data-split="split_fd">Food/Bar</button>
          <button type="button" class="split-tab ${splitMode === 'items' ? 'active' : ''}" data-split="items">By Item</button>
        </div>
        ${splitHtml}
      </div>

      <div style="text-align:center; font-size:0.68rem; color:#6E655F; margin-top:14px;">
        go digital <span style="color:#FF6900;">●</span> go green · <strong>S(#)CIAL Owned Checkout</strong>
      </div>
    </div>
  `;

  body.querySelector('#reopenOrderingBtn')?.addEventListener('click', async () => {
    const res = await fetch(`/api/bills/${encodeURIComponent(table.id)}/reopen`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) return toast(data.error);
    state = data.state;
    currentTab = 'menu';
    syncNavButtons();
    renderAll();
    toast('Ordering reopened! (1-time reversal used — next lock will be final.)');
  });

  body.querySelectorAll('.split-tab').forEach((b) => b.addEventListener('click', () => { splitMode = b.dataset.split; renderBillTab(body); }));
  body.querySelector('#decSplit')?.addEventListener('click', () => { splitPeople = Math.max(2, splitPeople - 1); renderBillTab(body); });
  body.querySelector('#incSplit')?.addEventListener('click', () => { splitPeople = Math.min(12, splitPeople + 1); renderBillTab(body); });
  if (splitMode === 'items') {
    body.querySelectorAll('[data-claim]').forEach((row) =>
      row.addEventListener('click', () => {
        const id = row.dataset.claim;
        if (selectedSplitItemIds.has(id)) selectedSplitItemIds.delete(id);
        else selectedSplitItemIds.add(id);
        renderBillTab(body);
      })
    );
  }
  body.querySelector('#svcChargeToggle')?.addEventListener('change', async (e) => {
    const res = await fetch(`/api/tables/${encodeURIComponent(table.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serviceChargeOptIn: e.target.checked })
    });
    const data = await res.json();
    if (res.ok) { state = data.state; renderAll(); }
  });
  body.querySelector('#payNowBtn')?.addEventListener('click', async () => {
    const res = await fetch(`/api/bills/${encodeURIComponent(table.id)}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method: 'UPI · Instant', splitMode })
    });
    const data = await res.json();
    if (res.ok) {
      state = data.state;
      renderAll();
      toast(`Paid Online! +${data.earnedPoints} SOCIAL Club points earned!`);
    }
  });
}

// ---------- TAB 4: GAMIFIED SOCIAL CLUB (Official Tiers + Streaks + Quests + Scratch Drop + Passport) ----------

// ---------- HAPPENINGS (R1 voice: hook in Hinglish, fact in English) ----------
const rsvpd = new Set(JSON.parse(localStorage.getItem('social_rsvps') || '[]'));

function renderHappeningsBlock() {
  const outletId = state.outletId;
  const tier = state.loyaltyProfile.tierLevel;
  const list = (state.happenings || [])
    .filter((h) => h.outlets.includes('all') || h.outlets.includes(outletId))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);
  if (!list.length) return '';
  const fmt = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  return `
    <div style="background:#171717; color:#fff; border-radius:16px; padding:16px; margin-bottom:14px; border:1px solid rgba(255,255,255,0.08);">
      <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:10px;">
        <span class="stencil" style="font-size:1.15rem;">HAPPENING HERE</span>
        <span class="mono" style="font-size:0.62rem; color:#B8B2AC;">THIS WEEK</span>
      </div>
      ${list.map((h) => {
        const locked = h.clubOnly && tier < 3;
        const going = rsvpd.has(h.id);
        return `
        <div style="display:grid; grid-template-columns:56px 1fr auto; gap:10px; align-items:center; padding:10px 0; border-top:1px dashed rgba(255,255,255,0.1);">
          <div class="mono" style="font-size:0.62rem; color:#FF6900; font-weight:800; line-height:1.3;">${fmt(h.date).toUpperCase()}</div>
          <div>
            <div style="font-weight:800; font-size:0.88rem;">${h.title} ${h.clubOnly ? '<span class="pill pill-orange" style="font-size:0.55rem; padding:1px 5px;">CLUB</span>' : ''}</div>
            <div style="font-size:0.78rem; color:#FF8A33; font-weight:600;">${h.hook}</div>
            <div style="font-size:0.7rem; color:#A69D96;">${h.fact} · ${h.time}</div>
          </div>
          <button type="button" class="btn ${going ? 'btn-dark' : 'btn-orange'} btn-sm" data-rsvp="${h.id}" ${going || locked ? 'disabled' : ''} style="${locked ? 'opacity:0.5;' : ''}">
            ${going ? "I'm in" : locked ? 'VVIP+' : 'RSVP'}
          </button>
        </div>`;
      }).join('')}
    </div>`;
}

function renderClubTab(body) {
  const lp = state.loyaltyProfile;
  const pct = Math.min(100, Math.round((lp.points / (lp.points + lp.pointsToNext)) * 100));

  body.innerHTML = `
    <!-- Hero Tier Card -->
    <div style="background:linear-gradient(135deg, #171717 0%, #2F1808 100%); color:#FFFFFF; border-radius:18px; padding:18px; border:1.5px solid var(--social-orange); margin-bottom:14px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <span class="social-logo" style="font-size:1.25rem;">S<span class="hash-o">(#)</span>CIAL CLUB</span>
        <span class="pill pill-orange">TIER ${lp.tierLevel} · ${lp.tierName.toUpperCase()}</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-top:12px;">
        <div>
          <div style="font-size:1.05rem; font-weight:800;">${lp.name}</div>
          <div class="mono" style="font-size:1.8rem; font-weight:800; color:var(--social-orange); line-height:1.1;">${lp.points.toLocaleString('en-IN')} PTS</div>
        </div>
        <div style="text-align:right;">
          <div class="mono" style="font-size:0.7rem; color:#4ADE80; font-weight:800;">🔥 ${lp.streakWeeks}-WK STREAK</div>
          <div style="font-size:0.68rem; color:#D4CEC9;">${lp.streakMultiplier} Active</div>
        </div>
      </div>

      <div style="height:8px; background:rgba(255,255,255,0.12); border-radius:99px; overflow:hidden; margin:10px 0 6px;">
        <div style="width:${pct}%; height:100%; background:linear-gradient(90deg, #F59E0B, #FF6900);"></div>
      </div>
      <div style="font-size:0.72rem; color:#D4CEC9;">
        ${lp.pointsToNext > 0 ? `${lp.pointsToNext} pts to unlock <strong>${lp.nextTierName}</strong>` : `🎉 Top Tier Unlocked!`}
      </div>

      <!-- 4-Week Habit Streak Chain -->
      <div class="streak-dots">
        ${[1, 2, 3, 4].map((wk) => `
          <div class="streak-dot ${wk <= lp.streakWeeks ? 'lit' : ''}">
            <div>${wk <= lp.streakWeeks ? '🔥' : '○'}</div>
            <div style="font-size:0.62rem;">WK ${wk}${wk === 4 ? ' (3×)' : ''}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Demo Tier Switcher (Lets you show Tier 1 vs Tier 2+ "Your Usuals" personalization live!) -->
    <div style="background:#F7F5F2; border:1px solid var(--social-border-light); border-radius:12px; padding:10px 12px; margin-bottom:14px;">
      <div class="mono" style="font-size:0.64rem; font-weight:800; color:#6E655F; margin-bottom:6px;">PREVIEW TIER EXPERIENCE (SHOWS/HIDES "YOUR USUALS" ON MENU)</div>
      <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:5px;">
        ${lp.tiers.map((t) => `
          <button type="button" data-demo-tier="${t.level}" style="padding:6px 4px; border-radius:8px; font-size:0.68rem; font-weight:800; cursor:pointer; border:1.5px solid ${lp.tierLevel === t.level ? '#FF6900' : '#D6CEC6'}; background:${lp.tierLevel === t.level ? '#171717' : '#FFFFFF'}; color:${lp.tierLevel === t.level ? '#FF6900' : '#171717'};">
            T${t.level} ${t.name}
          </button>
        `).join('')}
      </div>
    </div>

    <!-- Mystery Scratch / Tap Drop -->
    <div class="scratch-box" id="mysteryScratchBtn">
      ${lp.mysteryScratchClaimed ? `
        <div class="mono" style="font-size:0.68rem; font-weight:800;">🎉 FRIDAY MYSTERY DROP UNLOCKED</div>
        <div style="font-size:0.96rem; font-weight:800; margin-top:4px;">${lp.mysteryReward}</div>
        <div style="font-size:0.72rem; opacity:0.9; margin-top:2px;">+150 Bonus Points added · Auto-applies on next check-in</div>
      ` : `
        <div class="mono" style="font-size:0.7rem; font-weight:800;">🎁 TAP TO SCRATCH · WEEKLY MYSTERY DROP</div>
        <div style="font-size:1rem; font-weight:800; margin-top:4px;">Reveal your Cyber Hub Table Reward →</div>
      `}
    </div>

    <!-- Active Quests & Challenges -->
    <div class="mono" style="font-size:0.72rem; font-weight:800; color:#6E655F; margin-bottom:8px;">ACTIVE QUESTS &amp; CHALLENGES</div>
    <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:16px;">
      ${lp.quests.map((q) => {
        const done = q.progress >= q.target;
        const qPct = Math.min(100, Math.round((q.progress / q.target) * 100));
        return `
          <div style="background:#FFFFFF; border:1.5px solid ${done && !q.claimed ? '#FF6900' : '#E8E3DC'}; border-radius:12px; padding:11px 12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <div>
                <strong style="font-size:0.86rem;">${q.title}</strong>
                <div style="font-size:0.72rem; color:#6E655F;">${q.desc}</div>
              </div>
              ${q.claimed
                ? `<span class="status-chip st-ready">CLAIMED ✓</span>`
                : done
                  ? `<button type="button" class="btn btn-orange btn-sm" style="padding:5px 10px; font-size:0.7rem;" data-claim-quest="${q.id}">CLAIM +${q.rewardPts}</button>`
                  : `<span class="mono" style="font-size:0.74rem; font-weight:800; color:#FF6900;">+${q.rewardPts} pts</span>`}
            </div>
            <div style="height:6px; background:#F0EAE3; border-radius:99px; overflow:hidden; margin-top:8px;">
              <div style="width:${qPct}%; height:100%; background:${done ? '#16A34A' : '#FF6900'};"></div>
            </div>
            <div class="mono" style="font-size:0.64rem; color:#6E655F; margin-top:4px;">Progress: ${q.progress} / ${q.target}</div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- SOCIAL City Passport -->
    <div class="mono" style="font-size:0.72rem; font-weight:800; color:#6E655F; margin-bottom:8px;">SOCIAL PASSPORT (COLLECT 5 FOR SECRET TASTING)</div>
    <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:7px; margin-bottom:16px;">
      ${lp.passportStamps.map((s) => `
        <div style="border:1.5px ${s.stamped ? 'solid #FF6900' : 'dashed #D6CEC6'}; background:${s.stamped ? '#FFF6F0' : '#F7F5F2'}; border-radius:10px; padding:9px 6px; text-align:center;">
          <div style="font-size:1rem;">${s.stamped ? '🟠' : '⬜'}</div>
          <div style="font-size:0.72rem; font-weight:800; margin-top:2px;">${s.outlet}</div>
          <div style="font-size:0.62rem; color:#6E655F;">${s.city}</div>
        </div>
      `).join('')}
    </div>

    <!-- Official 4-Tier Ladder -->
    <div class="mono" style="font-size:0.72rem; font-weight:800; color:#6E655F; margin-bottom:8px;">THE SOCIAL CLUB TIERS</div>
    <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:16px;">
      ${lp.tiers.map((t) => `
        <div style="background:${lp.tierLevel === t.level ? '#171717' : '#F7F5F2'}; color:${lp.tierLevel === t.level ? '#FFFFFF' : '#171717'}; border:1.5px solid ${lp.tierLevel === t.level ? '#FF6900' : '#E8E3DC'}; border-radius:12px; padding:11px 12px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong class="stencil" style="font-size:0.98rem; color:${lp.tierLevel === t.level ? '#FF6900' : '#171717'};">TIER ${t.level} · ${t.name}</strong>
            <span class="mono" style="font-size:0.7rem; font-weight:800;">${t.discount}</span>
          </div>
          <div style="font-size:0.72rem; opacity:0.86; margin-top:4px;">${t.perks.join(' · ')}</div>
        </div>
      `).join('')}
    </div>

    ${renderHappeningsBlock()}

    <button type="button" id="playTttFromClubBtn" class="btn btn-dark" style="width:100%;">
      # Play S(#)CIAL Tic-Tac-Toe vs Bot (+25 Pts) →
    </button>
  `;

  body.querySelectorAll('[data-rsvp]').forEach((b) => b.addEventListener('click', async () => {
    const res = await fetch(`/api/happenings/${encodeURIComponent(b.dataset.rsvp)}/rsvp`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) return toast(data.error || window.SocialVoice.say('genericError', {}, 'app'));
    rsvpd.add(b.dataset.rsvp);
    localStorage.setItem('social_rsvps', JSON.stringify([...rsvpd]));
    state = data.state; renderAll();
    toast(window.SocialVoice.say('rsvpDone', { title: data.happening.title }, 'app'));
  }));

  body.querySelectorAll('[data-demo-tier]').forEach((b) =>
    b.addEventListener('click', async () => {
      const res = await fetch('/api/club/tier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level: Number(b.dataset.demoTier) })
      });
      const data = await res.json();
      if (res.ok) {
        state = data.state;
        renderAll();
        toast(`Switched to Tier ${data.loyaltyProfile.tierLevel} (${data.loyaltyProfile.tierName}) — check Menu tab!`);
      }
    })
  );

  body.querySelector('#mysteryScratchBtn')?.addEventListener('click', async () => {
    const res = await fetch('/api/club/scratch', { method: 'POST' });
    const data = await res.json();
    if (res.ok) { state = data.state; renderAll(); toast('🎁 Mystery Drop revealed + 150 Bonus Points!'); }
  });

  body.querySelectorAll('[data-claim-quest]').forEach((b) =>
    b.addEventListener('click', async () => {
      const res = await fetch('/api/club/quest-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questId: b.dataset.claimQuest })
      });
      const data = await res.json();
      if (res.ok) { state = data.state; renderAll(); toast('Quest reward claimed! Points added.'); }
    })
  );

  body.querySelector('#playTttFromClubBtn')?.addEventListener('click', () => {
    window.openSocialSplashGame?.(true);
  });
}

// ---------- MODAL 1: SHARE TABLE QR & CO-ORDERER SWITCHER ----------

function openTableQrModal() {
  const table = getActiveTable();
  const dlg = document.getElementById('tableQrDialog');
  const body = document.getElementById('tableQrDialogBody');
  const joinUrl = `${location.origin}/app?table=${encodeURIComponent(table.id)}&join=1`;
  const qrSvg = window.renderSocialQrSvg(joinUrl, 196);
  const mates = table.tablemates || [table.guestName || 'Aryan Sharma'];

  body.innerHTML = `
    <div style="text-align:center;">
      <span class="pill pill-orange" style="margin-bottom:8px;">SHARED BATCH · ${table.label}</span>
      <div style="font-size:0.82rem; color:#6E655F; margin-bottom:12px;">
        Friends at your table can scan this QR to order straight into the <strong>same table session &amp; bar batch</strong> — tagged under their name.
      </div>
      <div style="display:flex; justify-content:center; margin-bottom:10px;">${qrSvg}</div>
      <div class="mono" style="font-size:0.86rem; font-weight:800; color:#171717;">JOIN CODE: <span style="color:#FF6900;">${table.joinCode || 'SOC-' + table.id}</span></div>
    </div>

    <div style="margin-top:16px; padding-top:12px; border-top:1px solid #E8E3DC;">
      <div class="mono" style="font-size:0.68rem; font-weight:800; color:#6E655F; margin-bottom:8px;">ACTIVE DINERS AT ${table.id} (TAP TO ORDER AS)</div>
      <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px;">
        ${mates.map((m) => `
          <button type="button" data-switch-diner="${m}" style="padding:6px 11px; border-radius:99px; font-size:0.76rem; font-weight:700; cursor:pointer; border:1.5px solid ${activeDinerName === m ? '#FF6900' : '#D6CEC6'}; background:${activeDinerName === m ? '#171717' : '#F7F5F2'}; color:${activeDinerName === m ? '#FF6900' : '#171717'};">
            ${activeDinerName === m ? '● ' : ''}${m}
          </button>
        `).join('')}
      </div>

      <form id="addTablemateForm" style="display:flex; gap:6px;">
        <input name="name" required placeholder="Simulate friend scanning QR (e.g. Rohan)" style="flex:1; padding:8px 10px; border:1px solid #D6CEC6; border-radius:9px; font-size:0.8rem;" />
        <button type="submit" class="btn btn-orange btn-sm">Join Table</button>
      </form>
    </div>

    <div style="margin-top:14px; padding-top:10px; border-top:1px dashed #D6CEC6;">
      <div class="mono" style="font-size:0.65rem; color:#6E655F; margin-bottom:6px;">DEMO: SWITCH TO ANOTHER TABLE</div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        ${state.tables.filter((t) => t.currentOrderId).map((t) => `
          <button type="button" data-pick-tbl="${t.id}" class="ping-chip" style="${t.id === currentTableId ? 'border-color:#FF6900; color:#FF6900;' : ''}">${t.id}</button>
        `).join('')}
      </div>
    </div>
  `;

  body.querySelectorAll('[data-switch-diner]').forEach((b) =>
    b.addEventListener('click', () => {
      activeDinerName = b.dataset.switchDiner;
      dlg.close();
      renderAll();
      toast(`Now ordering as ${activeDinerName} on ${table.id}!`);
    })
  );

  body.querySelector('#addTablemateForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = new FormData(e.target).get('name');
    const res = await fetch(`/api/tables/${encodeURIComponent(table.id)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    const data = await res.json();
    if (res.ok) {
      state = data.state;
      activeDinerName = String(name).trim();
      openTableQrModal();
      renderAll();
      toast(`${activeDinerName} joined ${table.id} via Table QR!`);
    }
  });

  body.querySelectorAll('[data-pick-tbl]').forEach((b) =>
    b.addEventListener('click', () => {
      currentTableId = b.dataset.pickTbl;
      const t = getActiveTable();
      activeDinerName = t?.guestName || 'Guest';
      dlg.close();
      renderAll();
      toast(`Switched to ${currentTableId}`);
    })
  );

  dlg.showModal();
}

// ---------- MODAL 2: CENTER # SCAN-TO-JOIN SOCIAL SPACE (ENTRY QR -> GUARD PASS) ----------

function openScanSpaceModal() {
  const dlg = document.getElementById('scanSpaceDialog');
  const body = document.getElementById('scanSpaceBody');
  const activePass = activeGuardPassId ? state.waitlist.find((w) => w.id === activeGuardPassId) : null;

  if (activePass && (activePass.status === 'waiting' || activePass.status === 'notified' || activePass.status === 'seated')) {
    const isGreen = activePass.status === 'notified' || activePass.status === 'seated';
    body.innerHTML = `
      <div style="background:${isGreen ? '#14532D' : '#231F1F'}; border:2px solid ${isGreen ? '#4ADE80' : '#FF6900'}; border-radius:16px; padding:20px; text-align:center;">
        <div class="mono" style="font-size:0.7rem; letter-spacing:0.12em; color:${isGreen ? '#86EFAC' : '#FF6900'}; font-weight:800;">
          SHOW THIS PASS TO THE ENTRY GUARD
        </div>
        <div class="stencil" style="font-size:3rem; line-height:1.05; margin:10px 0; color:#FFFFFF;">${activePass.token}</div>
        <div class="pill ${isGreen ? 'pill-green' : 'pill-amber'}" style="font-size:0.78rem; padding:6px 14px;">
          ${isGreen ? `✓ ENTRY APPROVED · PROCEED TO ${activePass.assignedTableId || 'FLOOR'}` : `WAIT TIME: ~${activePass.quotedWaitMin} MINS`}
        </div>
        <div style="margin-top:14px; font-size:0.9rem; font-weight:700;">
          ${activePass.guestName} · ${activePass.partySize} Guests (${activePass.zonePreference})
        </div>
        <div style="font-size:0.74rem; color:#D4CEC9; margin-top:4px;">
          ${activePass.loyaltyTier} · Zero Hostess Desk Needed · Live Synced with Floor Ops
        </div>
        <div class="mono" style="margin-top:14px; padding:7px; background:rgba(0,0,0,0.4); border-radius:8px; font-size:0.72rem; color:#4ADE80;">
          ● LIVE GUARD VERIFICATION · ${new Date().toLocaleTimeString()}
        </div>
      </div>

      <div style="display:flex; gap:8px; margin-top:14px;">
        <button type="button" id="newEntryScanBtn" class="btn btn-dark btn-sm" style="flex:1;">Scan New Entry</button>
        <button type="button" class="btn btn-orange btn-sm close-dlg" data-close="scanSpaceDialog" style="flex:1;">Done</button>
      </div>
    `;
    body.querySelector('#newEntryScanBtn').addEventListener('click', () => {
      activeGuardPassId = null;
      openScanSpaceModal();
    });
    body.querySelector('.close-dlg').addEventListener('click', () => dlg.close());
    dlg.showModal();
    return;
  }

  const entryQrSvg = window.renderSocialQrSvg('https://social.app/entry/cyber-hub', 152);
  const openTables = state.tables.filter((t) => t.status === 'available').length;

  body.innerHTML = `
    <div style="text-align:center; margin-bottom:14px;">
      <div style="font-size:0.76rem; color:#D4CEC9; margin-bottom:10px;">
        Scan the single <strong>Entry Gate QR</strong> at Cyber Hub SOCIAL (no front-door clipboard needed), get your live wait pass, and show it to the guard.
      </div>
      <div style="display:inline-block; padding:8px; background:#231F1F; border:2px dashed #FF6900; border-radius:16px;">
        ${entryQrSvg}
      </div>
      <div class="mono" style="font-size:0.7rem; color:#4ADE80; margin-top:8px;">
        LIVE DOOR WAIT: ~${state.computed.summary.estimatedWalkInWaitMin} MINS · ${openTables} TABLES OPEN
      </div>
    </div>

    <form id="entryQrCheckinForm" style="display:flex; flex-direction:column; gap:9px;">
      <input name="guestName" value="${activeDinerName}" required placeholder="Your Name" style="background:#231F1F; border:1px solid rgba(255,255,255,0.18); color:#fff; padding:10px; border-radius:10px;" />
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <select name="partySize" style="background:#231F1F; border:1px solid rgba(255,255,255,0.18); color:#fff; padding:10px; border-radius:10px;">
          <option value="2">2 Guests</option>
          <option value="4" selected>4 Guests</option>
          <option value="6">6 Guests</option>
          <option value="8">8 Guests (Room)</option>
        </select>
        <select name="zonePreference" style="background:#231F1F; border:1px solid rgba(255,255,255,0.18); color:#fff; padding:10px; border-radius:10px;">
          <option value="Main Floor">Main Floor</option>
          <option value="Terrace">Terrace</option>
          <option value="Bar High-Tops">Bar High-Tops</option>
          <option value="Private Rooms">Private Rooms</option>
          <option value="SOCIAL Works">SOCIAL Works</option>
        </select>
      </div>
      <button type="submit" class="btn btn-orange" style="width:100%; padding:12px;">
        Simulate Entry QR Scan → Generate Guard Pass
      </button>
    </form>

    <div style="margin-top:12px; text-align:center;">
      <button type="button" id="scanOpenTableQr" style="border:none; background:none; color:#FF6900; font-size:0.76rem; font-weight:700; text-decoration:underline; cursor:pointer;">
        Already seated? Share / Join Table QR instead →
      </button>
    </div>
  `;

  body.querySelector('#entryQrCheckinForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const lp = state.loyaltyProfile;
    const payload = {
      ...Object.fromEntries(new FormData(e.target).entries()),
      phone: '+91 98100 24240',
      reservationType: 'Entry QR Scan',
      loyaltyTier: `Tier ${lp.tierLevel} · ${lp.tierName}`
    };
    const res = await fetch('/api/waitlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok) {
      state = data.state;
      activeGuardPassId = data.entry.id;
      openScanSpaceModal();
      toast(`Guard Gate Pass ${data.entry.token} generated! Show to guard at entry.`);
    }
  });

  body.querySelector('#scanOpenTableQr').addEventListener('click', () => {
    dlg.close();
    openTableQrModal();
  });

  dlg.showModal();
}

function renderCartDialog() {
  const wrap = document.getElementById('cartDialogBody');
  if (cart.length === 0) {
    wrap.innerHTML = `<p style="color:#6E655F;">Your round cart is empty.</p>`;
    return;
  }
  wrap.innerHTML = `
    <div style="font-size:0.76rem; color:#6E655F; margin-bottom:10px;">
      Ordered by <strong style="color:#171717;">${activeDinerName}</strong> on <strong>${currentTableId}</strong>
    </div>
    ${cart.map((c) => `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid #F0EAE3;">
        <div>
          <strong style="font-size:0.88rem;">${c.name}</strong>
          <div style="font-size:0.72rem; color:#6E655F;">${c.variant}</div>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <button type="button" class="add-btn" style="padding:3px 9px;" data-ckey="${c.key}" data-cdelta="-1">−</button>
          <strong class="mono">${c.qty}</strong>
          <button type="button" class="add-btn" style="padding:3px 9px;" data-ckey="${c.key}" data-cdelta="1">+</button>
        </div>
      </div>
    `).join('')}
    <button type="button" id="confirmFireRoundBtn" class="btn btn-orange" style="width:100%; margin-top:14px;">
      Fire Round to Bar &amp; Kitchen →
    </button>
  `;
  wrap.querySelectorAll('[data-ckey]').forEach((b) =>
    b.addEventListener('click', () => changeCartKeyQty(b.dataset.ckey, Number(b.dataset.cdelta)))
  );
  wrap.querySelector('#confirmFireRoundBtn')?.addEventListener('click', () => {
    fireOrderRound(cart.map((c) => ({ menuId: c.menuId, variant: c.variant, qty: c.qty, priceDelta: c.priceDelta })));
  });
}

function renderCurrentTab() {
  const body = document.getElementById('appBody');
  if (!body || !state) return;
  if (currentTab === 'menu') renderMenuTab(body);
  else if (currentTab === 'orders') renderOrdersTab(body);
  else if (currentTab === 'bill') renderBillTab(body);
  else if (currentTab === 'club') renderClubTab(body);
}

function renderAll() {
  if (!state) return;
  if (state.serverNow) serverOffsetMs = state.serverNow - Date.now();
  updateHeaderAndBadges();
  renderCurrentTab();
  if (document.getElementById('scanSpaceDialog')?.open && activeGuardPassId) {
    openScanSpaceModal();
  }
}

function syncNavButtons() {
  document.querySelectorAll('.bnav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === currentTab));
}

// Live 1-second timer tick for Orders countdowns (triggers re-render automatically when hitting 00:00!)
setInterval(() => {
  if (currentTab !== 'orders' || !state) return;
  const els = document.querySelectorAll('[data-live-timer]');
  let needRefresh = false;
  els.forEach((el) => {
    const deadlineMs = new Date(el.dataset.deadline).getTime();
    const remSec = (deadlineMs - nowSynced()) / 1000;
    if (remSec <= 0) {
      needRefresh = true;
    } else {
      el.textContent = el.dataset.mode === 'grace'
        ? `⏱ GRACE +20%: ${fmtCountdown(remSec)}`
        : `⏱ ARRIVING IN ${fmtCountdown(remSec)}`;
    }
  });
  if (needRefresh) {
    fetch('/api/state').then((r) => r.json()).then((s) => { state = s; renderAll(); }).catch(() => {});
  }
}, 1000);

// Global UI bindings
document.querySelectorAll('.bnav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentTab = btn.dataset.tab;
    syncNavButtons();
    renderAll();
  });
});

document.getElementById('centerHashScanBtn')?.addEventListener('click', openScanSpaceModal);
document.getElementById('tableQrBtn')?.addEventListener('click', openTableQrModal);
document.getElementById('cartFloat')?.addEventListener('click', () => { renderCartDialog(); document.getElementById('cartDialog').showModal(); });
document.querySelectorAll('.close-dlg').forEach((b) => b.addEventListener('click', () => document.getElementById(b.dataset.close)?.close()));

async function init() {
  const res = await fetch('/api/state');
  state = await res.json();
  renderAll();

  const ev = new EventSource('/api/events');
  const onUpdate = (e) => {
    try {
      state = JSON.parse(e.data);
      renderAll();
    } catch {}
  };
  [
    'init', 'state', 'waitlist_joined', 'waitlist_updated', 'table_updated',
    'order_placed', 'item_updated', 'item_nudged', 'timer_fast_forwarded',
    'delay_comp_triggered', 'bar_batch_updated', 'bill_locked', 'bill_reopened',
    'bill_paid', 'club_updated', 'reset', 'menu_availability', 'happening_rsvp',
    'table_ping', 'ping_resolved'
  ].forEach((n) => ev.addEventListener(n, onUpdate));
}

init();
