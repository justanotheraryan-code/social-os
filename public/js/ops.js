// S(#)CIAL Staff Operations Command Center v2 — Synced Timers, Nudge Alerts & Entry QR Guard Pass Monitor

let state = null;
let serverOffsetMs = 0;
let currentView = location.hash ? location.hash.replace('#', '') : 'bar';
if (!['bar', 'waitlist', 'floor', 'kitchen', 'eighty6', 'shift'].includes(currentView)) currentView = 'bar';
const esc = (v) => window.SocialVoice.esc(v);
let eightySixFilter = '';

function toast(msg) {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function nowSynced() {
  return Date.now() + serverOffsetMs;
}

function fmtSec(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function minsSince(iso) {
  if (!iso) return 0;
  return Math.max(0, Math.floor((nowSynced() - new Date(iso).getTime()) / 60000));
}

function renderTimerBadge(deadlineIso, nudged, delayComp) {
  if (delayComp) return `<span class="pill pill-red">₹50 SLA COMP APPLIED</span>`;
  if (!deadlineIso) return '';
  const rem = (new Date(deadlineIso).getTime() - nowSynced()) / 1000;
  if (rem <= 0) {
    return `<span class="pill pill-red" data-ops-timer="${deadlineIso}" data-nudged="${nudged ? '1' : '0'}">${nudged ? 'GRACE EXPIRED!' : 'OVERDUE · NUDGE RISK'}</span>`;
  }
  const cls = nudged ? 'pill-amber' : rem < 60 ? 'pill-red' : 'pill-orange';
  return `<span class="pill ${cls} mono" data-ops-timer="${deadlineIso}" data-nudged="${nudged ? '1' : '0'}">${nudged ? '🔔 GRACE ' : '⏱ '}${fmtSec(rem)}</span>`;
}

function renderKpis() {
  const sum = state.computed.summary;
  const m = state.metrics;
  const avgMin = Math.floor(m.avgBarTicketSeconds / 60);
  const avgSec = String(m.avgBarTicketSeconds % 60).padStart(2, '0');

  document.getElementById('opsKpiBar').innerHTML = `
    <div class="kpi-tile">
      <div class="kpi-label">Bar Queue</div>
      <div class="kpi-value" style="color:var(--social-orange);">${sum.pendingBarUnits} <span style="font-size:0.85rem;">DRINKS</span></div>
      <div class="kpi-sub">${state.computed.cocktailBatches.length} active batches</div>
    </div>
    <div class="kpi-tile">
      <div class="kpi-label">Avg Bar Pour Time</div>
      <div class="kpi-value" style="color:#4ADE80;">${avgMin}m ${avgSec}s</div>
      <div class="kpi-sub">Synced live to Guest App</div>
    </div>
    <div class="kpi-tile">
      <div class="kpi-label">Entry QR Queue</div>
      <div class="kpi-value">${sum.waitingParties} <span style="font-size:0.85rem;">PASSES</span></div>
      <div class="kpi-sub">${m.doorStaffRedeployed || 2} door staff → Floor/Bar</div>
    </div>
    <div class="kpi-tile">
      <div class="kpi-label">Tables &amp; Rooms</div>
      <div class="kpi-value">${sum.occupiedTables} / ${sum.totalTables}</div>
      <div class="kpi-sub">${sum.availableTables} ready to seat</div>
    </div>
    <div class="kpi-tile">
      <div class="kpi-label">Kitchen Pass</div>
      <div class="kpi-value" style="color:#FBBF24;">${sum.pendingKitchenUnits} <span style="font-size:0.85rem;">ITEMS</span></div>
      <div class="kpi-sub">Synced SLA timers</div>
    </div>
    <div class="kpi-tile">
      <div class="kpi-label">₹50 SLA Comps</div>
      <div class="kpi-value" style="color:${(m.delayCompsIssuedToday || 0) > 0 ? '#F87171' : '#4ADE80'};">${m.delayCompsIssuedToday || 0}</div>
      <div class="kpi-sub">${sum.openPingCount} live guest pings</div>
    </div>
  `;

  document.getElementById('cntBar').textContent = sum.pendingBarUnits;
  document.getElementById('cntWait').textContent = sum.waitingParties;
  document.getElementById('cntFloor').textContent = `${sum.availableTables} free`;
  document.getElementById('cntKitchen').textContent = sum.pendingKitchenUnits + sum.openPingCount;
}

function renderAlerts() {
  const alertsWrap = document.getElementById('opsAlerts');
  const pacing = state.computed.pacingAlerts || [];
  const pings = state.computed.openPings || [];
  let html = '';

  for (const a of pacing) {
    html += `
      <div class="pacing-alert" style="${a.urgent ? 'border-color:#EF4444; background:rgba(239,68,68,0.16);' : ''}">
        <div><strong>${a.urgent ? '🚨 SLA / NUDGE ALERT:' : '⚡ PACING SYNC:'}</strong> ${a.message}</div>
        <span class="pill ${a.urgent ? 'pill-red' : 'pill-orange'}">${a.urgent ? 'PRIORITY POUR' : 'BAR + RUNNER SYNC'}</span>
      </div>
    `;
  }

  for (const p of pings) {
    html += `
      <div class="pacing-alert" style="border-color:#38BDF8; background:rgba(56,189,248,0.12);">
        <div>
          <strong style="color:#38BDF8;">🔔 TABLE ${p.tableId} (${p.serverName}):</strong>
          <span class="pill pill-blue" style="margin:0 6px;">${p.type}</span>
          ${esc(p.note || 'Guest requested assistance')}
        </div>
        <button class="btn btn-dark btn-sm" data-resolve-ping="${p.tableId}|${p.id}">Mark Handled ✓</button>
      </div>
    `;
  }

  alertsWrap.innerHTML = html;
  alertsWrap.querySelectorAll('[data-resolve-ping]').forEach((b) =>
    b.addEventListener('click', async () => {
      const [tid, pid] = b.dataset.resolvePing.split('|');
      const res = await fetch(`/api/tables/${encodeURIComponent(tid)}/ping/${encodeURIComponent(pid)}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) { state = data.state; renderAll(); toast(`Resolved service ping for ${tid}`); }
    })
  );
}

// ---------- VIEW 1: SMART BAR BATCHER (With Synced Timers & Nudge Indicators) ----------
function renderBarView(wrap) {
  const batches = state.computed.cocktailBatches;
  const express = state.computed.expressTickets;

  wrap.innerHTML = `
    <div class="bar-layout">
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <div>
            <h2 class="stencil" style="margin:0; font-size:1.55rem;">SMART COCKTAIL BATCH QUEUE</h2>
            <div style="font-size:0.82rem; color:var(--social-muted);">Countdown timers are synced 1:1 with Guest Phones. Beat the timer to prevent Nudges &amp; ₹50 SLA credits!</div>
          </div>
          <span class="pill pill-orange">${state.metrics.batchesCompletedToday} BATCHES TODAY</span>
        </div>

        <div class="batch-grid">
          ${batches.length === 0 ? `
            <div class="lane-panel" style="grid-column:1/-1; text-align:center; padding:36px;">
              <strong class="stencil" style="font-size:1.3rem;">BAR COCKTAIL QUEUE CLEAR!</strong>
            </div>
          ` : batches.map((b) => {
            const nextStatus = b.status === 'queued' ? 'preparing' : b.status === 'preparing' ? 'ready' : 'served';
            const btnText = b.status === 'queued'
              ? `Start Mixing Batch (${b.totalUnits} pours) →`
              : b.status === 'preparing'
                ? `Bump Batch Ready for Runners ✓`
                : `Confirm Delivered to Tables ✓`;
            const pillCls = b.status === 'queued' ? 'pill-amber' : b.status === 'preparing' ? 'pill-blue' : 'pill-green';
            return `
              <article class="batch-card st-${b.status}" style="${b.hasNudge ? 'border-color:#EF4444;' : ''}">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
                  <div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      <span class="pill ${pillCls}">${b.status.toUpperCase()}</span>
                      ${renderTimerBadge(b.earliestDeadline, b.hasNudge, b.hasDelayComp)}
                    </div>
                    <h3 style="margin:8px 0 2px; font-size:1.1rem;">${b.name}</h3>
                  </div>
                  <div style="text-align:right; background:var(--social-black); padding:6px 12px; border-radius:10px; border:1px solid var(--social-orange);">
                    <div class="mono" style="font-size:1.5rem; font-weight:800; color:var(--social-orange); line-height:1;">${b.totalUnits}×</div>
                    <div style="font-size:0.6rem; color:var(--social-muted);">BATCH</div>
                  </div>
                </div>

                <div class="pour-spec">
                  <strong style="color:#FF6900;">CALIBRATED SPEC (×${b.totalUnits}):</strong><br/>
                  ${b.pourSpec}
                </div>

                <div>
                  <div class="mono" style="font-size:0.65rem; color:var(--social-muted); margin-bottom:6px;">LINKED TABLES &amp; DINERS (${b.tickets.length}):</div>
                  <div class="ticket-chips">
                    ${b.tickets.map((t) => `
                      <span class="ticket-chip" style="${t.nudged ? 'border-color:#EF4444; background:rgba(239,68,68,0.16);' : ''}">
                        <strong style="color:var(--social-orange);">${t.tableId}</strong> · ${t.qty}×
                        <span style="color:#D4CEC9; font-weight:500;">(${esc(t.orderedBy || t.guestName)})</span>
                      </span>
                    `).join('')}
                  </div>
                </div>

                <button class="btn ${b.status === 'ready' ? 'btn-dark' : 'btn-orange'}" style="width:100%;" data-batch-key="${b.batchKey}" data-batch-cur="${b.status}" data-batch-next="${nextStatus}">
                  ${btnText}
                </button>
              </article>
            `;
          }).join('')}
        </div>
      </div>

      <aside class="lane-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <div>
            <div class="mono" style="font-size:0.68rem; color:#4ADE80; font-weight:800;">FAST-PULL RAIL</div>
            <h3 class="stencil" style="margin:2px 0 0; font-size:1.22rem;">GRENADE &amp; EXPRESS LANE</h3>
          </div>
          <span class="pill pill-green">${express.length}</span>
        </div>

        ${express.length === 0 ? `<div style="color:var(--social-muted); font-size:0.84rem; padding:12px 0;">Express rail clear ✓</div>` : express.map((t) => {
          const next = t.status === 'queued' ? 'ready' : 'served';
          return `
            <div class="ticket-row">
              <div>
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <strong class="mono" style="color:var(--social-orange);">${t.tableId}</strong>
                  ${renderTimerBadge(t.activeDeadline, t.nudged, t.delayCompApplied)}
                </div>
                <div style="font-weight:700; font-size:0.88rem; margin-top:4px;">${t.qty}× ${t.name}</div>
                <div style="font-size:0.72rem; color:var(--social-muted);">Ordered by ${esc(t.orderedBy || t.guestName)} · ${t.variant}</div>
              </div>
              <button class="btn ${t.status === 'ready' ? 'btn-dark' : 'btn-orange'} btn-sm" data-item-bump="${t.id}" data-item-next="${next}">
                ${t.status === 'ready' ? 'Delivered ✓' : 'Pull Ready →'}
              </button>
            </div>
          `;
        }).join('')}
      </aside>
    </div>
  `;

  wrap.querySelectorAll('[data-batch-key]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const res = await fetch('/api/bar/batch-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchKey: btn.dataset.batchKey,
          currentStatus: btn.dataset.batchCur,
          nextStatus: btn.dataset.batchNext
        })
      });
      const data = await res.json();
      if (res.ok) { state = data.state; renderAll(); toast(`Batch updated (${data.updatedCount} drinks → ${data.nextStatus.toUpperCase()})!`); }
    })
  );

  wrap.querySelectorAll('[data-item-bump]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const res = await fetch(`/api/orders/items/${encodeURIComponent(btn.dataset.itemBump)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: btn.dataset.itemNext })
      });
      const data = await res.json();
      if (res.ok) { state = data.state; renderAll(); toast(`Express ticket → ${btn.dataset.itemNext.toUpperCase()}`); }
    })
  );
}

// ---------- VIEW 2: ENTRY QR & GUARD GATE PASS MONITOR ----------
function renderWaitlistView(wrap) {
  const active = state.waitlist.filter((w) => w.status === 'waiting' || w.status === 'notified');
  const availableTables = state.tables.filter((t) => t.status === 'available');
  const entryQrSvg = window.renderSocialQrSvg('https://social.app/entry/cyber-hub', 176);

  wrap.innerHTML = `
    <div class="waitlist-ops-grid">
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <div>
            <h2 class="stencil" style="margin:0; font-size:1.55rem;">ENTRY QR &amp; GUARD GATE PASS QUEUE</h2>
            <div style="font-size:0.82rem; color:var(--social-muted);">Zero entry clipboard staff needed: guests scan 1 Entry QR via the center <code>#</code> button &amp; show their Guard Pass to walk in.</div>
          </div>
          <span class="pill pill-green">${availableTables.length} TABLES OPEN</span>
        </div>

        ${active.length === 0 ? `<div class="lane-panel">No guests waiting at the Entry Gate.</div>` : active.map((w, idx) => `
          <div class="wl-row ${w.status === 'notified' ? 'notified' : ''}">
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="mono" style="background:var(--social-orange); color:#fff; padding:4px 9px; border-radius:7px; font-weight:800;">${w.token}</span>
                <strong style="font-size:1.02rem;">${esc(w.guestName)}</strong>
                <span class="pill pill-neutral">${w.partySize} Guests</span>
                <span class="pill pill-orange">${w.zonePreference}</span>
                <span class="pill ${w.status === 'notified' ? 'pill-green' : 'pill-amber'}">
                  ${w.status === 'notified' ? '🟢 GUARD PASS GREEN · WALK IN' : `#${idx + 1} · ~${w.quotedWaitMin}m`}
                </span>
              </div>
              <div style="font-size:0.78rem; color:var(--social-muted); margin-top:6px;">
                ${esc(w.phone)} · <strong>${esc(w.loyaltyTier)}</strong> (${esc(w.reservationType)}) · Waiting ${minsSince(w.joinedAt)}m
                ${w.notes ? `<br/><span style="color:#FDE68A;">Note: ${esc(w.notes)}</span>` : ''}
              </div>
            </div>

            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              ${w.status === 'waiting' ? `<button class="btn btn-dark btn-sm" data-wl-notify="${w.id}">🟢 Approve Guard Pass</button>` : ''}
              <select class="table-assign-sel" data-wl-sel="${w.id}" style="background:var(--social-black); color:#fff; border:1px solid var(--social-border-dark); border-radius:8px; padding:7px 10px; font-size:0.78rem;">
                ${availableTables.length === 0 ? `<option value="">No free table</option>` : availableTables.map((t) => `
                  <option value="${t.id}" ${t.zone === w.zonePreference ? 'selected' : ''}>${t.label} (${t.capacity}p · ${t.zone})</option>
                `).join('')}
              </select>
              <button class="btn btn-orange btn-sm" data-wl-seat="${w.id}" ${availableTables.length === 0 ? 'disabled' : ''}>Seat Table →</button>
              <button class="btn btn-dark btn-sm" data-wl-cancel="${w.id}" title="Cancel">✕</button>
            </div>
          </div>
        `).join('')}
      </div>

      <aside class="lane-panel" style="text-align:center;">
        <div class="mono" style="font-size:0.68rem; color:var(--social-orange); font-weight:800;">SINGLE ENTRY STAND QR</div>
        <h3 class="stencil" style="margin:4px 0 8px; font-size:1.25rem;">DOOR STANDEE CODE</h3>
        <p style="font-size:0.78rem; color:var(--social-muted); margin:0 0 14px;">
          Replaces dedicated entry hostess (2 staff redeployed to Bar &amp; Floor). Guard only checks green Pass screen.
        </p>
        <div style="display:flex; justify-content:center; margin-bottom:12px;">${entryQrSvg}</div>
        <div class="pill pill-green">CYBER HUB GATE #01 · ACTIVE</div>
      </aside>
    </div>
  `;

  wrap.querySelectorAll('[data-wl-notify]').forEach((b) =>
    b.addEventListener('click', async () => {
      const id = b.dataset.wlNotify;
      const sel = wrap.querySelector(`[data-wl-sel="${id}"]`);
      const res = await fetch(`/api/waitlist/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'notified', assignedTableId: sel?.value || null })
      });
      const data = await res.json();
      if (res.ok) { state = data.state; renderAll(); toast(`Guard Pass turned GREEN for ${data.entry.guestName}!`); }
    })
  );

  wrap.querySelectorAll('[data-wl-seat]').forEach((b) =>
    b.addEventListener('click', async () => {
      const id = b.dataset.wlSeat;
      const sel = wrap.querySelector(`[data-wl-sel="${id}"]`);
      const tableId = sel?.value;
      if (!tableId) return toast('No available table to assign.');
      const res = await fetch(`/api/waitlist/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'seated', tableId })
      });
      const data = await res.json();
      if (res.ok) { state = data.state; renderAll(); toast(`${data.entry.guestName} seated at ${tableId}!`); }
    })
  );

  wrap.querySelectorAll('[data-wl-cancel]').forEach((b) =>
    b.addEventListener('click', async () => {
      const res = await fetch(`/api/waitlist/${encodeURIComponent(b.dataset.wlCancel)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'no_show' })
      });
      const data = await res.json();
      if (res.ok) { state = data.state; renderAll(); toast('Removed from queue.'); }
    })
  );
}

// ---------- VIEW 3: FLOOR & ROOMS ----------
function renderFloorView(wrap) {
  const zones = [...new Set(state.tables.map((t) => t.zone))];

  wrap.innerHTML = zones.map((zone) => {
    const zTables = state.tables.filter((t) => t.zone === zone);
    const openCnt = zTables.filter((t) => t.status === 'available').length;
    return `
      <div class="zone-section">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h3 class="stencil" style="margin:0; font-size:1.3rem;">${zone}</h3>
          <span class="mono" style="font-size:0.78rem; color:var(--social-orange);">${openCnt} / ${zTables.length} AVAILABLE</span>
        </div>
        <div class="tables-grid">
          ${zTables.map((t) => {
            const bill = state.computed.bills[t.id];
            const dwell = t.seatedAt ? `${minsSince(t.seatedAt)}m` : null;
            const stPill = t.status === 'available' ? 'pill-green'
              : t.status === 'cleaning' ? 'pill-blue'
              : t.status === 'bill_requested' ? 'pill-amber'
              : t.status === 'reserved' ? 'pill-neutral'
              : 'pill-orange';
            return `
              <div class="table-card st-${t.status}">
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <strong class="mono" style="font-size:1rem;">${t.id}</strong>
                    <span class="pill ${stPill}">${t.status.replace('_', ' ')}</span>
                  </div>
                  <div style="font-size:0.84rem; font-weight:700; margin-top:6px;">${t.guestName || 'Open · Ready'}</div>
                  <div style="font-size:0.72rem; color:var(--social-muted); margin-top:3px;">
                    Cap ${t.capacity} · ${t.acousticTag}<br/>
                    Server: <strong style="color:#E5E5E5;">${t.serverName}</strong> ${dwell ? `· ${dwell}` : ''}<br/>
                    ${(t.tablemates?.length || 0) > 1 ? `Co-Ordering: <strong style="color:#FF6900;">${t.tablemates.length} diners</strong> (${t.joinCode})` : `QR Code: ${t.joinCode || 'SOC-' + t.id}`}
                  </div>
                  ${bill ? `<div class="mono" style="font-size:0.8rem; color:#4ADE80; font-weight:800; margin-top:6px;">Bill: ₹${bill.payableAmount.toLocaleString('en-IN')} · ${bill.billLockState === 'ordering' ? 'Open' : 'Payable Locked'}</div>` : ''}
                </div>

                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  ${t.status !== 'available' ? `<button class="btn btn-dark btn-sm" style="flex:1;" data-tbl-clear="${t.id}">Mark Clean ✓</button>` : ''}
                  ${t.currentOrderId ? `<a href="/app?table=${encodeURIComponent(t.id)}" target="_blank" class="btn btn-outline-orange btn-sm">Open App ↗</a>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }).join('');

  wrap.querySelectorAll('[data-tbl-clear]').forEach((b) =>
    b.addEventListener('click', async () => {
      const tid = b.dataset.tblClear;
      const res = await fetch(`/api/tables/${encodeURIComponent(tid)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'available' })
      });
      const data = await res.json();
      if (res.ok) { state = data.state; renderAll(); toast(`${tid} cleared & ready for Entry QR queue!`); }
    })
  );
}

// ---------- VIEW 4: KITCHEN PASS (With Synced Countdown + ETA Adjust + Delivery Update) ----------
function renderKitchenView(wrap) {
  const kitchen = state.computed.kitchenTickets;
  const pings = state.computed.openPings;

  wrap.innerHTML = `
    <div class="bar-layout">
      <div class="lane-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <div>
            <div class="mono" style="font-size:0.7rem; color:#FBBF24; font-weight:800;">SYNCED TIMERS · STEAMER · WOK · TANDOOR</div>
            <h2 class="stencil" style="margin:2px 0 0; font-size:1.45rem;">KITCHEN PASS &amp; DELIVERY UPDATES</h2>
          </div>
          <span class="pill pill-amber">${kitchen.length} TICKETS</span>
        </div>

        ${kitchen.length === 0 ? `<div style="color:var(--social-muted); padding:20px 0;">Kitchen pass clear ✓</div>` : kitchen.map((k) => {
          const next = k.status === 'queued' ? 'preparing' : k.status === 'preparing' ? 'ready' : 'served';
          const label = k.status === 'queued' ? 'Start Cooking →' : k.status === 'preparing' ? 'Plate Ready ✓' : 'Delivered to Table ✓';
          return `
            <div class="ticket-row" style="${k.nudged ? 'border-color:#EF4444;' : ''}">
              <div>
                <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                  <strong class="mono" style="color:var(--social-orange);">${k.tableId}</strong>
                  <span class="diet-mark ${k.veg ? 'veg' : 'nonveg'}"></span>
                  <span class="pill ${k.status === 'ready' ? 'pill-green' : k.status === 'preparing' ? 'pill-blue' : 'pill-amber'}">${k.status}</span>
                  ${renderTimerBadge(k.activeDeadline, k.nudged, k.delayCompApplied)}
                </div>
                <div style="font-weight:700; font-size:0.94rem; margin-top:4px;">${k.qty}× ${k.name}</div>
                <div style="font-size:0.74rem; color:var(--social-muted);">${k.variant} · Ordered by <strong>${esc(k.orderedBy || k.guestName)}</strong> (Round ${k.roundNumber})</div>
              </div>
              <div style="display:flex; gap:6px; align-items:center;">
                <button class="btn btn-dark btn-sm" data-k-eta="${k.id}" title="Add +2 mins synced to Guest App">+2m</button>
                <button class="btn ${k.status === 'ready' ? 'btn-dark' : 'btn-orange'} btn-sm" data-k-bump="${k.id}" data-k-next="${next}">${label}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <aside class="lane-panel">
        <div class="mono" style="font-size:0.7rem; color:#38BDF8; font-weight:800;">FLOOR RUNNERS</div>
        <h3 class="stencil" style="margin:4px 0 12px; font-size:1.3rem;">LIVE GUEST PINGS</h3>
        ${pings.length === 0 ? `<div style="color:var(--social-muted); font-size:0.84rem;">Zero pending pings.</div>` : pings.map((p) => `
          <div class="ticket-row">
            <div>
              <strong class="mono" style="color:#38BDF8;">${p.tableId}</strong> · <strong>${p.type}</strong>
              <div style="font-size:0.76rem; color:var(--social-muted); margin-top:3px;">${esc(p.note || '')} · Server: ${p.serverName}</div>
            </div>
            <button class="btn btn-dark btn-sm" data-kp-res="${p.tableId}|${p.id}">Done ✓</button>
          </div>
        `).join('')}
      </aside>
    </div>
  `;

  wrap.querySelectorAll('[data-k-bump]').forEach((b) =>
    b.addEventListener('click', async () => {
      const res = await fetch(`/api/orders/items/${encodeURIComponent(b.dataset.kBump)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: b.dataset.kNext })
      });
      const data = await res.json();
      if (res.ok) { state = data.state; renderAll(); toast(`Kitchen ticket → ${b.dataset.kNext.toUpperCase()}`); }
    })
  );

  wrap.querySelectorAll('[data-k-eta]').forEach((b) =>
    b.addEventListener('click', async () => {
      const res = await fetch(`/api/orders/items/${encodeURIComponent(b.dataset.kEta)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deltaSec: 120 })
      });
      const data = await res.json();
      if (res.ok) { state = data.state; renderAll(); toast('Synced +2 mins to guest countdown!'); }
    })
  );

  wrap.querySelectorAll('[data-kp-res]').forEach((b) =>
    b.addEventListener('click', async () => {
      const [tid, pid] = b.dataset.kpRes.split('|');
      const res = await fetch(`/api/tables/${encodeURIComponent(tid)}/ping/${encodeURIComponent(pid)}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) { state = data.state; renderAll(); toast(`Ping resolved for ${tid}`); }
    })
  );
}

// ---------- [ 86 ] SOLD-OUT BOARD ----------
function renderEightySixView(wrap) {
  const q = eightySixFilter.toLowerCase();
  const cats = new Map(state.categories.map((c) => [c.id, c.label]));
  const items = state.menu.filter((m) => !q || m.name.toLowerCase().includes(q));
  const out = items.filter((m) => m.available === false);
  const on = items.filter((m) => m.available !== false);
  const row = (m) => `
    <div class="ticket-row" style="${m.available === false ? 'border-color:#EF4444;' : ''}">
      <div>
        <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
          <span class="diet-mark ${m.veg ? 'veg' : 'nonveg'}"></span>
          <strong>${esc(m.name)}</strong>
          ${m.available === false ? '<span class="stamp deva red" style="font-size:0.7rem">ख़त्म</span>' : ''}
        </div>
        <div class="mono" style="font-size:0.72rem; color:var(--social-muted); margin-top:3px;">${esc(cats.get(m.category) || m.category)} · ₹${m.price}${m.eightySixedAt ? ` · 86'd ${minsSince(m.eightySixedAt)}m ago` : ''}</div>
      </div>
      <button class="btn ${m.available === false ? 'btn-orange' : 'btn-dark'} btn-sm" data-86="${esc(m.id)}" data-86-to="${m.available === false ? '1' : '0'}">${m.available === false ? 'Back on' : '86 it'}</button>
    </div>`;
  wrap.innerHTML = `
    <div class="bar-layout">
      <aside class="lane-panel" style="order:-1;">
        <div class="mono" style="font-size:0.7rem; color:#F87171; font-weight:800;">OFF THE MENU NOW</div>
        <h3 class="stencil" style="margin:4px 0 12px; font-size:1.3rem;">${out.length} SOLD OUT</h3>
        ${out.map(row).join('') || '<div style="color:var(--social-muted); font-size:0.88rem;">Nothing 86\'d. Full menu live.</div>'}
      </aside>
      <div class="lane-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; gap:12px; flex-wrap:wrap;">
          <div>
            <div class="mono" style="font-size:0.7rem; color:#F87171; font-weight:800;">SYNCED TO EVERY GUEST PHONE · INSTANT</div>
            <h2 class="stencil" style="margin:2px 0 0; font-size:1.45rem;">86 BOARD</h2>
          </div>
          <input id="filter86" value="${esc(eightySixFilter)}" placeholder="Find a dish or drink" style="background:#141110; color:#fff; border:1px solid var(--social-border-dark); border-radius:8px; padding:8px 12px; min-width:220px;" />
        </div>
        ${on.map(row).join('') || '<div style="color:var(--social-muted)">No matches.</div>'}
      </div>
    </div>`;
  const f = document.getElementById('filter86');
  f.addEventListener('input', () => { eightySixFilter = f.value; renderEightySixView(wrap); const g = document.getElementById('filter86'); g.focus(); g.setSelectionRange(g.value.length, g.value.length); });
  wrap.querySelectorAll('[data-86]').forEach((b) => b.addEventListener('click', async () => {
    const available = b.dataset['86To'] === '1';
    const res = await fetch(`/api/menu/${encodeURIComponent(b.dataset['86'])}/availability`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ available }) });
    const data = await res.json();
    if (!res.ok) return toast(data.error || window.SocialVoice.say('genericError', {}, 'ops'));
    state = data.state; renderAll();
    toast(window.SocialVoice.say(available ? 'backOn' : 'soldOutStaff', { name: data.item.name }, 'ops'));
  }));
}

// ---------- [ SHIFT ] LIVE REPORT ----------
function renderShiftView(wrap) {
  const sh = state.computed.shift;
  const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
  const maxUnits = Math.max(1, ...sh.topSellers.map((t) => t.units));
  const kpi = (label, value, sub, color = 'var(--social-orange)') => `
    <div class="lane-panel" style="padding:16px;">
      <div class="mono" style="font-size:0.68rem; color:var(--social-muted); letter-spacing:0.1em;">${label}</div>
      <div class="stencil" style="font-size:1.8rem; color:${color}; margin-top:4px;">${value}</div>
      <div style="font-size:0.76rem; color:var(--social-muted);">${sub}</div>
    </div>`;
  wrap.innerHTML = `
    <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:12px; margin-bottom:14px;">
      ${kpi('SETTLED TONIGHT', inr(sh.settledRevenue), `${sh.settledBills} bills · avg ${inr(sh.avgBill)}`)}
      ${kpi('OPEN TABS', inr(sh.openTabValue), `${sh.openUnits} units still on tables`, '#FBBF24')}
      ${kpi('COVERS SERVED', sh.coversServed, 'guests settled this shift', '#F7F3EC')}
      ${kpi('ON-TIME LINES', `${sh.slaOnTimePct}%`, `${sh.slaTotals.nudged} nudged · ${sh.slaTotals.comped} comped`, sh.slaOnTimePct >= 90 ? '#4ADE80' : '#F87171')}
      ${kpi('PING RESPONSE', sh.avgPingResolveSec === null ? '—' : `${Math.round(sh.avgPingResolveSec / 60 * 10) / 10}m`, `${sh.pingsResolved} pings closed`, '#38BDF8')}
    </div>
    <div class="bar-layout">
      <div class="lane-panel">
        <div class="mono" style="font-size:0.7rem; color:var(--social-orange); font-weight:800;">BY UNITS · ALL TABLES TONIGHT</div>
        <h2 class="stencil" style="margin:2px 0 14px; font-size:1.45rem;">WHAT'S MOVING</h2>
        ${sh.topSellers.map((t) => `
          <div style="margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; font-size:0.88rem;"><strong>${esc(t.name)}</strong><span class="mono">${t.units} · ${inr(t.revenue)}</span></div>
            <div style="height:8px; background:rgba(255,255,255,0.06); border-radius:4px; margin-top:5px; overflow:hidden;"><div style="height:100%; width:${(t.units / maxUnits) * 100}%; background:var(--social-orange);"></div></div>
          </div>`).join('')}
      </div>
      <aside class="lane-panel">
        <div class="mono" style="font-size:0.7rem; color:#F87171; font-weight:800;">86 LOG</div>
        <h3 class="stencil" style="margin:4px 0 12px; font-size:1.3rem;">SOLD OUT</h3>
        ${sh.eightySixed.length ? sh.eightySixed.map((e) => `<div class="ticket-row"><strong>${esc(e.name)}</strong><span class="mono" style="font-size:0.72rem; color:var(--social-muted);">${minsSince(e.since)}m</span></div>`).join('') : '<div style="color:var(--social-muted); font-size:0.88rem;">Full menu live.</div>'}
      </aside>
    </div>`;
}

function renderAll() {
  if (!state) return;
  if (state.serverNow) serverOffsetMs = state.serverNow - Date.now();
  renderKpis();
  renderAlerts();
  document.querySelectorAll('.ops-tab').forEach((t) => t.classList.toggle('active', t.dataset.view === currentView));
  const wrap = document.getElementById('opsContent');
  if (currentView === 'bar') renderBarView(wrap);
  else if (currentView === 'waitlist') renderWaitlistView(wrap);
  else if (currentView === 'floor') renderFloorView(wrap);
  else if (currentView === 'eighty6') renderEightySixView(wrap);
  else if (currentView === 'shift') renderShiftView(wrap);
  else renderKitchenView(wrap);
  const c86 = document.getElementById('cnt86');
  if (c86) c86.textContent = state.menu.filter((m) => m.available === false).length;
}

// 1-second live ticking countdown for Bar & Kitchen KDS
setInterval(() => {
  if (!state) return;
  document.querySelectorAll('[data-ops-timer]').forEach((el) => {
    const rem = (new Date(el.dataset.opsTimer).getTime() - nowSynced()) / 1000;
    const isNudged = el.dataset.nudged === '1';
    if (rem <= 0) {
      el.textContent = isNudged ? 'GRACE EXPIRED!' : 'OVERDUE · NUDGE RISK';
      el.className = 'pill pill-red';
    } else {
      el.textContent = `${isNudged ? '🔔 GRACE ' : '⏱ '}${fmtSec(rem)}`;
    }
  });
}, 1000);

document.querySelectorAll('.ops-tab').forEach((t) => {
  t.addEventListener('click', () => {
    currentView = t.dataset.view;
    history.replaceState(null, '', `#${currentView}`);
    renderAll();
  });
});

window.addEventListener('hashchange', () => {
  const v = location.hash.replace('#', '');
  if (['bar', 'waitlist', 'floor', 'kitchen', 'eighty6', 'shift'].includes(v)) { currentView = v; renderAll(); }
});

document.getElementById('resetDemoBtn')?.addEventListener('click', async () => {
  const res = await fetch('/api/reset', { method: 'POST' });
  const data = await res.json();
  if (res.ok) { state = data.state; renderAll(); toast('Demo venue state reset cleanly!'); }
});

async function init() {
  const res = await fetch('/api/state');
  state = await res.json();
  renderAll();

  const ev = new EventSource('/api/events');
  const onUpdate = (e) => {
    try { state = JSON.parse(e.data); renderAll(); } catch {}
  };
  [
    'init', 'state', 'waitlist_joined', 'waitlist_updated', 'table_updated',
    'table_ping', 'ping_resolved', 'order_placed', 'item_updated', 'item_nudged',
    'timer_fast_forwarded', 'delay_comp_triggered', 'bar_batch_updated',
    'bill_locked', 'bill_reopened', 'bill_paid', 'reset',
    'menu_availability', 'happening_rsvp', 'club_updated'
  ].forEach((n) => ev.addEventListener(n, onUpdate));
}

init();
