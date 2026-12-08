const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const EventEmitter = require('events');
const { createInitialState, buildHappenings, MENU_ITEMS } = require('./data');

// Strip markup from anything a guest can type. Names, notes and pings are rendered by
// several clients via innerHTML, so we neutralise at the single point of entry.
function clean(value, maxLen = 80) {
  return String(value ?? '')
    .replace(/[<>"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

const STATE_FILE = path.join(__dirname, 'state.json');

class SocialStore extends EventEmitter {
  constructor() {
    super();
    this.state = this.loadState();

    // Background SLA checker: auto-triggers ₹50 delay compensation the moment a nudged +20% grace timer elapses
    setInterval(() => {
      if (this.evaluateDelayCompensations()) {
        this.broadcast('delay_comp_triggered');
      }
    }, 3000);
  }

  loadState() {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const raw = fs.readFileSync(STATE_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && parsed.tables && parsed.menu && parsed.orders && parsed.loyaltyProfile?.quests) {
          return this.migrate(parsed);
        }
      }
    } catch (err) {
      console.warn('Resetting state file:', err.message);
    }
    const fresh = createInitialState();
    this.saveState(fresh);
    return fresh;
  }

  // v1 → v2 forward migration for persisted state files
  migrate(st) {
    if (!Array.isArray(st.happenings)) st.happenings = buildHappenings();
    if (!st.shiftLedger) st.shiftLedger = { settledRevenue: 48620, settledBills: 31, coversServed: 104, pingsResolved: 0, pingResolveSecTotal: 0 };
    const seedById = new Map(MENU_ITEMS.map((m) => [m.id, m]));
    st.menu = st.menu.map((m) => ({ ...(seedById.get(m.id) || {}), ...m, available: m.available !== false }));
    const fresh = createInitialState();
    st.outlets = st.outlets.map((o) => ({ ...(fresh.outlets.find((f) => f.id === o.id) || {}), ...o }));
    return st;
  }

  saveState(stateObj = this.state) {
    try {
      fs.writeFileSync(STATE_FILE, JSON.stringify(stateObj, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to persist state:', err.message);
    }
  }

  broadcast(eventName = 'state', payload = null) {
    this.saveState();
    this.emit('update', {
      event: eventName,
      payload: payload || this.getPublicSnapshot(),
      ts: Date.now()
    });
  }

  reset() {
    this.state = createInitialState();
    this.broadcast('reset');
    return this.getPublicSnapshot();
  }

  evaluateDelayCompensations() {
    const now = Date.now();
    let changed = false;
    for (const order of this.state.orders) {
      if (order.paid) continue;
      for (const r of order.rounds) {
        for (const it of r.items) {
          if (it.status !== 'served' && it.nudged && !it.delayCompApplied && it.nudgeDueAt) {
            if (now >= new Date(it.nudgeDueAt).getTime()) {
              it.delayCompApplied = true;
              it.delayCompAmount = 50;
              this.state.metrics.delayCompsIssuedToday = (this.state.metrics.delayCompsIssuedToday || 0) + 1;
              changed = true;
            }
          }
        }
      }
    }
    return changed;
  }

  // ---------- COMPUTED BILL (Lump-sum discount, Qty × Price, ₹50 Delay Comp, Split-by-Diner) ----------

  computeBill(order, serviceChargeOptIn = false) {
    if (!order) return null;
    const discountPct = Number(order.discountPct || 0);
    const items = [];
    let grossTotal = 0;
    let foodGross = 0;
    let alcoholGross = 0;
    let delayCompCount = 0;
    const dinerGrossMap = new Map();

    for (const r of order.rounds) {
      for (const it of r.items) {
        const lineGross = Number((Number(it.rate) * Number(it.qty)).toFixed(2));
        grossTotal += lineGross;
        if (it.taxType === 'alcohol') alcoholGross += lineGross;
        else foodGross += lineGross;

        if (it.delayCompApplied) delayCompCount += 1;

        const who = it.orderedBy || order.guestName || 'Guest';
        if (!dinerGrossMap.has(who)) {
          dinerGrossMap.set(who, { name: who, foodGross: 0, alcoholGross: 0, itemCount: 0 });
        }
        const dg = dinerGrossMap.get(who);
        dg.itemCount += Number(it.qty);
        if (it.taxType === 'alcohol') dg.alcoholGross += lineGross;
        else dg.foodGross += lineGross;

        items.push({
          ...it,
          roundNumber: r.roundNumber,
          lineGross
        });
      }
    }

    grossTotal = Number(grossTotal.toFixed(2));
    const discountTotal = Number(((grossTotal * discountPct) / 100).toFixed(2));
    const foodNet = Number((foodGross * (1 - discountPct / 100)).toFixed(2));
    const alcoholNet = Number((alcoholGross * (1 - discountPct / 100)).toFixed(2));
    const netAfterClub = Number((grossTotal - discountTotal).toFixed(2));

    const delayCompTotal = delayCompCount * 50;
    const netSubtotal = Number(Math.max(0, netAfterClub - delayCompTotal).toFixed(2));

    const cgst = Number((foodNet * 0.025).toFixed(2));
    const sgst = Number((foodNet * 0.025).toFixed(2));
    const vat = Number((alcoholNet * 0.189).toFixed(2));
    const serviceCharge = serviceChargeOptIn ? Number((netSubtotal * 0.05).toFixed(2)) : 0;

    const exactTotal = Number((netSubtotal + cgst + sgst + vat + serviceCharge).toFixed(2));
    const roundedTotal = Math.round(exactTotal);
    const roundOff = Number((roundedTotal - exactTotal).toFixed(2));

    // Per-diner fair split based on "orderedBy"
    const byDiner = Array.from(dinerGrossMap.values()).map((d) => {
      const fNet = d.foodGross * (1 - discountPct / 100);
      const aNet = d.alcoholGross * (1 - discountPct / 100);
      const shareRatio = grossTotal > 0 ? (d.foodGross + d.alcoholGross) / grossTotal : 0;
      const shareDelayCredit = delayCompTotal * shareRatio;
      const shareSvc = serviceCharge * shareRatio;
      const shareTotal = Math.max(0, fNet * 1.05 + aNet * 1.189 - shareDelayCredit + shareSvc);
      return {
        name: d.name,
        itemCount: d.itemCount,
        gross: Number((d.foodGross + d.alcoholGross).toFixed(2)),
        sharePayable: Math.round(shareTotal)
      };
    });

    return {
      orderId: order.id,
      tableId: order.tableId,
      guestName: order.guestName,
      paid: Boolean(order.paid),
      paidAt: order.paidAt || null,
      billLockState: order.billLockState || 'ordering',
      reopenUsed: Boolean(order.reopenUsed),
      discountPct,
      items,
      foodNet,
      alcoholNet,
      grossTotal,
      discountTotal,
      delayCompCount,
      delayCompTotal,
      netSubtotal,
      cgst,
      sgst,
      vat,
      serviceChargeOptIn: Boolean(serviceChargeOptIn),
      serviceCharge,
      roundOff,
      exactTotal,
      payableAmount: roundedTotal,
      amountInWords: numberToIndianWords(roundedTotal),
      byDiner
    };
  }

  computeBarBatches() {
    const batchMap = new Map();
    const expressTickets = [];
    const kitchenTickets = [];
    const menuById = new Map(this.state.menu.map((m) => [m.id, m]));

    for (const order of this.state.orders) {
      if (order.paid) continue;
      for (const round of order.rounds) {
        for (const item of round.items) {
          if (item.status === 'served') continue;
          const menuMeta = menuById.get(item.menuId) || {};
          const ageMin = Math.max(0, Math.floor((Date.now() - new Date(item.placedAt).getTime()) / 60000));
          const activeDeadline = item.nudged && item.nudgeDueAt ? item.nudgeDueAt : item.dueAt;
          const ticket = {
            ...item,
            orderId: order.id,
            tableId: order.tableId,
            guestName: order.guestName,
            roundNumber: round.roundNumber,
            ageMin,
            activeDeadline,
            pourSpec: menuMeta.pourSpec || '',
            flavorTag: menuMeta.flavorTag || ''
          };

          if (item.station === 'bar_express') {
            expressTickets.push(ticket);
          } else if (item.station === 'bar_cocktail') {
            const key = `${item.batchKey || item.menuId}::${item.status}`;
            if (!batchMap.has(key)) {
              batchMap.set(key, {
                batchId: key,
                batchKey: item.batchKey || item.menuId,
                name: item.name,
                status: item.status,
                totalUnits: 0,
                pourSpec: menuMeta.pourSpec || 'Standard calibrated pour',
                flavorTag: menuMeta.flavorTag || '',
                oldestAgeMin: ageMin,
                earliestDeadline: activeDeadline,
                hasNudge: Boolean(item.nudged),
                hasDelayComp: Boolean(item.delayCompApplied),
                tickets: []
              });
            }
            const b = batchMap.get(key);
            b.totalUnits += Number(item.qty);
            b.oldestAgeMin = Math.max(b.oldestAgeMin, ageMin);
            if (activeDeadline && (!b.earliestDeadline || new Date(activeDeadline) < new Date(b.earliestDeadline))) {
              b.earliestDeadline = activeDeadline;
            }
            if (item.nudged) b.hasNudge = true;
            if (item.delayCompApplied) b.hasDelayComp = true;
            b.tickets.push(ticket);
          } else {
            kitchenTickets.push(ticket);
          }
        }
      }
    }

    const cocktailBatches = Array.from(batchMap.values()).sort((a, b) => {
      if (a.hasNudge !== b.hasNudge) return a.hasNudge ? -1 : 1;
      const rank = { queued: 0, preparing: 1, ready: 2 };
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return b.totalUnits - a.totalUnits;
    });

    expressTickets.sort((a, b) => (b.nudged ? 1 : 0) - (a.nudged ? 1 : 0) || b.ageMin - a.ageMin);
    kitchenTickets.sort((a, b) => (b.nudged ? 1 : 0) - (a.nudged ? 1 : 0) || b.ageMin - a.ageMin);

    const pacingAlerts = [];
    for (const order of this.state.orders) {
      if (order.paid) continue;
      const openItems = order.rounds.flatMap((r) => r.items).filter((i) => i.status !== 'served');
      const readyFood = openItems.filter((i) => i.station === 'kitchen' && i.status === 'ready');
      const queuedDrinks = openItems.filter((i) => i.station.startsWith('bar') && i.status === 'queued');
      if (readyFood.length > 0 && queuedDrinks.length > 0) {
        pacingAlerts.push({
          tableId: order.tableId,
          message: `${order.tableId}: ${readyFood[0].name} is READY while ${queuedDrinks[0].qty}× ${queuedDrinks[0].name} is still queued at bar — prioritize pour to sync delivery.`
        });
      }
      for (const nudgedItem of openItems.filter((i) => i.nudged)) {
        pacingAlerts.push({
          tableId: order.tableId,
          urgent: true,
          message: nudgedItem.delayCompApplied
            ? `₹50 SLA CREDIT APPLIED on ${order.tableId} (${nudgedItem.qty}× ${nudgedItem.name}) — prioritize immediate runner drop!`
            : `GUEST NUDGE on ${order.tableId}: ${nudgedItem.qty}× ${nudgedItem.name} (+${nudgedItem.nudgeAddedSec}s grace window running — bump before ₹50 auto-comp!)`
        });
      }
    }

    return { cocktailBatches, expressTickets, kitchenTickets, pacingAlerts };
  }

  computeLiveSocialProof() {
    const counts = new Map();
    const recentFeed = [];
    const menuById = new Map(this.state.menu.map((m) => [m.id, m]));

    for (const order of this.state.orders) {
      for (const r of order.rounds) {
        for (const it of r.items) {
          counts.set(it.menuId, (counts.get(it.menuId) || 0) + it.qty);
          recentFeed.push({
            menuId: it.menuId,
            name: it.name,
            tableId: order.tableId,
            qty: it.qty,
            placedAt: it.placedAt
          });
        }
      }
    }

    recentFeed.sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt));

    const trendingItems = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([menuId, orderedUnits]) => ({
        ...(menuById.get(menuId) || { id: menuId, name: menuId }),
        orderedUnits
      }));

    return {
      trendingItems,
      tickerText: recentFeed.slice(0, 5).map((r) => `${r.name} (${r.tableId})`),
      liveTablesOrdering: this.state.tables.filter((t) => ['seated', 'ordering', 'bill_requested'].includes(t.status)).length
    };
  }

  getPublicSnapshot() {
    this.evaluateDelayCompensations();
    const { cocktailBatches, expressTickets, kitchenTickets, pacingAlerts } = this.computeBarBatches();
    const socialProof = this.computeLiveSocialProof();
    const bills = {};
    for (const t of this.state.tables) {
      if (t.currentOrderId) {
        const ord = this.state.orders.find((o) => o.id === t.currentOrderId);
        if (ord) {
          bills[t.id] = this.computeBill(ord, t.serviceChargeOptIn);
        }
      }
    }

    const activeWaitlist = this.state.waitlist.filter((w) => w.status === 'waiting' || w.status === 'notified');
    const availableTables = this.state.tables.filter((t) => t.status === 'available');
    const occupiedTables = this.state.tables.filter((t) => ['seated', 'ordering', 'bill_requested'].includes(t.status));
    const openPings = this.state.tables.flatMap((t) =>
      (t.pings || []).filter((p) => !p.resolved).map((p) => ({ ...p, tableId: t.id, serverName: t.serverName }))
    );

    return {
      serverNow: Date.now(),
      ...this.state,
      computed: {
        cocktailBatches,
        expressTickets,
        kitchenTickets,
        pacingAlerts,
        socialProof,
        bills,
        openPings,
        shift: this.computeShift(),
        summary: {
          waitingParties: activeWaitlist.length,
          waitingCovers: activeWaitlist.reduce((s, w) => s + Number(w.partySize), 0),
          availableTables: availableTables.length,
          occupiedTables: occupiedTables.length,
          totalTables: this.state.tables.length,
          estimatedWalkInWaitMin: availableTables.length > 0 ? Math.max(5, activeWaitlist.length * 4) : Math.max(12, activeWaitlist.length * 7),
          pendingBarUnits: cocktailBatches.reduce((s, b) => s + b.totalUnits, 0) + expressTickets.reduce((s, t) => s + t.qty, 0),
          pendingKitchenUnits: kitchenTickets.reduce((s, t) => s + t.qty, 0),
          openPingCount: openPings.length
        }
      }
    };
  }

  // ---------- MUTATIONS ----------

  joinWaitlist({ guestName, phone, partySize, zonePreference, reservationType, loyaltyTier, notes }) {
    const activeCount = this.state.waitlist.filter((w) => w.status === 'waiting' || w.status === 'notified').length;
    const isPriority = (loyaltyTier || '').includes('VVIP') || (loyaltyTier || '').includes('All Access') || (loyaltyTier || '').includes('Tier 3') || (loyaltyTier || '').includes('Tier 4');
    const baseWait = Math.max(6, (activeCount + 1) * 5);
    const quotedWaitMin = isPriority ? Math.max(4, Math.round(baseWait * 0.6)) : baseWait;
    const nextNum = this.state.waitlist.length + 1;

    const entry = {
      id: `WL-${100 + nextNum}`,
      token: `#S${String(nextNum).padStart(2, '0')}`,
      guestName: clean(guestName, 40) || 'Guest',
      phone: clean(phone, 20) || '+91 98XXX XXXXX',
      partySize: Math.max(1, Math.min(16, Number(partySize) || 2)),
      zonePreference: clean(zonePreference, 30) || 'Main Floor',
      reservationType: clean(reservationType, 30) || 'Entry QR Scan',
      loyaltyTier: clean(loyaltyTier, 30) || 'Tier 2 · VIP',
      joinedAt: new Date().toISOString(),
      quotedWaitMin,
      status: 'waiting',
      notes: clean(notes, 120),
      assignedTableId: null
    };

    if (isPriority) {
      const insertIdx = this.state.waitlist.findIndex((w) => w.status === 'waiting' && !(w.loyaltyTier || '').includes('All Access'));
      if (insertIdx >= 0) this.state.waitlist.splice(insertIdx, 0, entry);
      else this.state.waitlist.push(entry);
    } else {
      this.state.waitlist.push(entry);
    }

    this.broadcast('waitlist_joined');
    return entry;
  }

  updateWaitlist(id, patch) {
    const entry = this.state.waitlist.find((w) => w.id === id);
    if (!entry) throw new Error('Waitlist entry not found');

    if (patch.status === 'seated' && patch.tableId) {
      const table = this.state.tables.find((t) => t.id === patch.tableId);
      if (!table) throw new Error('Target table not found');
      const orderId = `1026-${Math.floor(2200 + Math.random() * 700)}-${Math.floor(1 + Math.random() * 9)}`;
      table.status = 'seated';
      table.seatedAt = new Date().toISOString();
      table.guestName = entry.guestName;
      table.tablemates = [entry.guestName];
      table.partySize = entry.partySize;
      table.loyaltyTier = entry.loyaltyTier;
      table.discountPct = (entry.loyaltyTier || '').includes('All Access') ? 20
        : (entry.loyaltyTier || '').includes('VVIP') ? 15
        : (entry.loyaltyTier || '').includes('VIP') ? 10 : 0;
      table.currentOrderId = orderId;
      table.serviceChargeOptIn = false;
      table.pings = [];

      this.state.orders.push({
        id: orderId,
        tableId: table.id,
        guestName: entry.guestName,
        discountPct: table.discountPct,
        paid: false,
        billLockState: 'ordering',
        reopenUsed: false,
        createdAt: new Date().toISOString(),
        rounds: []
      });

      entry.status = 'seated';
      entry.assignedTableId = table.id;
    } else {
      if (patch.status) entry.status = patch.status;
      if (patch.assignedTableId !== undefined) entry.assignedTableId = patch.assignedTableId;
      if (patch.quotedWaitMin !== undefined) entry.quotedWaitMin = Number(patch.quotedWaitMin);
      if (patch.zonePreference) entry.zonePreference = patch.zonePreference;
    }

    this.broadcast('waitlist_updated');
    return entry;
  }

  joinTableMate(tableId, name) {
    const table = this.state.tables.find((t) => t.id === tableId);
    if (!table) throw new Error('Table not found');
    const mate = clean(name, 40);
    if (!mate) throw new Error('Name required');
    table.tablemates = table.tablemates || [];
    if (!table.tablemates.includes(mate)) {
      table.tablemates.push(mate);
      table.partySize = Math.max(table.partySize || 1, table.tablemates.length);
    }
    this.broadcast('table_updated');
    return table;
  }

  updateTable(tableId, patch) {
    const table = this.state.tables.find((t) => t.id === tableId);
    if (!table) throw new Error('Table not found');

    if (patch.status === 'available') {
      table.status = 'available';
      table.seatedAt = null;
      table.guestName = null;
      table.tablemates = [];
      table.partySize = 0;
      table.loyaltyTier = null;
      table.currentOrderId = null;
      table.pings = [];
    } else {
      if (patch.status) table.status = patch.status;
      if (patch.serverName) table.serverName = patch.serverName;
      if (patch.acousticTag) table.acousticTag = patch.acousticTag;
      if (patch.serviceChargeOptIn !== undefined) table.serviceChargeOptIn = Boolean(patch.serviceChargeOptIn);
      if (patch.guestName !== undefined) table.guestName = patch.guestName;
      if (patch.partySize !== undefined) table.partySize = Number(patch.partySize);
    }

    this.broadcast('table_updated');
    return table;
  }

  addTablePing(tableId, { type, note }) {
    const table = this.state.tables.find((t) => t.id === tableId);
    if (!table) throw new Error('Table not found');
    const ping = {
      id: `ping-${crypto.randomBytes(3).toString('hex')}`,
      type: clean(type, 30) || 'Call Server',
      note: clean(note, 120),
      createdAt: new Date().toISOString(),
      resolved: false
    };
    table.pings = table.pings || [];
    table.pings.unshift(ping);
    this.broadcast('table_ping');
    return ping;
  }

  resolveTablePing(tableId, pingId) {
    const table = this.state.tables.find((t) => t.id === tableId);
    if (!table) throw new Error('Table not found');
    const ping = (table.pings || []).find((p) => p.id === pingId);
    if (ping && !ping.resolved) {
      ping.resolved = true;
      ping.resolvedAt = new Date().toISOString();
      this.state.shiftLedger.pingsResolved += 1;
      this.state.shiftLedger.pingResolveSecTotal += Math.round((Date.now() - new Date(ping.createdAt).getTime()) / 1000);
    }
    this.broadcast('ping_resolved');
    return ping;
  }

  placeOrderRound({ tableId, items, orderedBy }) {
    const table = this.state.tables.find((t) => t.id === tableId);
    if (!table) throw new Error('Table not found');
    if (!Array.isArray(items) || items.length === 0) throw new Error('Order items required');

    let order = this.state.orders.find((o) => o.id === table.currentOrderId && !o.paid);
    if (order && order.billLockState !== 'ordering') {
      throw new Error('Ordering is locked for Pay Bill. Reopen ordering (if available) to add more items.');
    }

    if (!order) {
      const orderId = `1026-${Math.floor(2200 + Math.random() * 700)}-${Math.floor(1 + Math.random() * 9)}`;
      order = {
        id: orderId,
        tableId: table.id,
        guestName: table.guestName || orderedBy || 'Walk-in Guest',
        discountPct: table.discountPct || 15,
        paid: false,
        billLockState: 'ordering',
        reopenUsed: false,
        createdAt: new Date().toISOString(),
        rounds: []
      };
      this.state.orders.push(order);
      table.currentOrderId = orderId;
      table.status = 'ordering';
      if (!table.seatedAt) table.seatedAt = new Date().toISOString();
    } else if (table.status === 'seated') {
      table.status = 'ordering';
    }

    const placer = clean(orderedBy, 40) || table.guestName || 'Guest';
    if (table.tablemates && !table.tablemates.includes(placer)) {
      table.tablemates.push(placer);
    }

    const menuById = new Map(this.state.menu.map((m) => [m.id, m]));
    const roundNumber = order.rounds.length + 1;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const builtItems = items.map((reqItem) => {
      const m = menuById.get(reqItem.menuId);
      if (!m) throw new Error(`Unknown menu item: ${reqItem.menuId}`);
      if (m.available === false) throw new Error(`${m.name} is sold out tonight. Pick something else?`);
      const initialPrepSec = Math.max(60, Number(m.prepMinutes || 5) * 60);
      const allowedDeltas = new Set([0, ...(m.customizationGroups || []).flatMap((g) => g.options.map((o) => Number(o.priceDelta || 0)))]);
      const requestedDelta = Number(reqItem.priceDelta || 0);
      const unitRate = Number(m.price) + (allowedDeltas.has(requestedDelta) ? requestedDelta : 0);
      return {
        id: `itm-${crypto.randomBytes(4).toString('hex')}`,
        menuId: m.id,
        name: m.name,
        variant: clean(reqItem.variant, 60) || m.defaultVariant || 'Regular',
        qty: Math.min(20, Math.max(1, Number(reqItem.qty) || 1)),
        rate: unitRate,
        veg: m.veg,
        taxType: m.taxType,
        station: m.station,
        batchKey: m.batchKey || null,
        orderedBy: placer,
        status: 'queued',
        initialPrepSec,
        dueAt: new Date(nowMs + initialPrepSec * 1000).toISOString(),
        nudged: false,
        nudgeAddedSec: 0,
        nudgeDueAt: null,
        delayCompApplied: false,
        delayCompAmount: 0,
        placedAt: nowIso
      };
    });

    const round = { roundNumber, placedAt: nowIso, items: builtItems };
    order.rounds.push(round);

    this.broadcast('order_placed');
    return { orderId: order.id, round };
  }

  findItemById(itemId) {
    for (const order of this.state.orders) {
      for (const r of order.rounds) {
        for (const it of r.items) {
          if (it.id === itemId) return { order, round: r, item: it };
        }
      }
    }
    return null;
  }

  advanceItemStatus(itemId, { status, deltaSec }) {
    const found = this.findItemById(itemId);
    if (!found) throw new Error('Order item not found');
    const target = found.item;

    if (deltaSec) {
      const field = target.nudged && target.nudgeDueAt ? 'nudgeDueAt' : 'dueAt';
      const curMs = new Date(target[field] || Date.now()).getTime();
      target[field] = new Date(curMs + Number(deltaSec) * 1000).toISOString();
    }

    if (status) {
      const allowed = ['queued', 'preparing', 'ready', 'served'];
      if (!allowed.includes(status)) throw new Error('Invalid status');
      target.status = status;
    }

    this.broadcast('item_updated');
    return target;
  }

  // Consumer 1-time Nudge after initial timer runs out -> adds exact 20% of initialPrepSec!
  nudgeOrderItem(itemId) {
    const found = this.findItemById(itemId);
    if (!found) throw new Error('Order item not found');
    const it = found.item;
    if (it.status === 'served') throw new Error('Item already delivered');
    if (it.nudged) throw new Error('You have already nudged this order once');

    const nowMs = Date.now();
    const dueMs = new Date(it.dueAt).getTime();
    if (nowMs < dueMs) throw new Error('Timer is still running — Nudge unlocks once time elapses');

    const graceSec = Math.max(15, Math.round((it.initialPrepSec || 300) * 0.20));
    it.nudged = true;
    it.nudgeAddedSec = graceSec;
    it.nudgeDueAt = new Date(nowMs + graceSec * 1000).toISOString();

    this.broadcast('item_nudged');
    return it;
  }

  // Demo helper: expire active timer immediately so pitch audience can test Nudge -> ₹50 Comp live!
  fastForwardItemTimer(itemId) {
    const found = this.findItemById(itemId);
    if (!found) throw new Error('Order item not found');
    const it = found.item;
    const pastIso = new Date(Date.now() - 2000).toISOString();
    if (!it.nudged) {
      it.dueAt = pastIso;
    } else if (!it.delayCompApplied) {
      it.nudgeDueAt = pastIso;
      this.evaluateDelayCompensations();
    }
    this.broadcast('timer_fast_forwarded');
    return it;
  }

  advanceBarBatch({ batchKey, currentStatus, nextStatus }) {
    let updatedCount = 0;
    for (const order of this.state.orders) {
      if (order.paid) continue;
      for (const r of order.rounds) {
        for (const it of r.items) {
          if (it.station === 'bar_cocktail' && (it.batchKey || it.menuId) === batchKey && it.status === currentStatus) {
            it.status = nextStatus;
            updatedCount += it.qty;
          }
        }
      }
    }
    if (updatedCount > 0 && (nextStatus === 'ready' || nextStatus === 'served')) {
      this.state.metrics.batchesCompletedToday += 1;
      this.state.metrics.avgBarTicketSeconds = Math.max(165, this.state.metrics.avgBarTicketSeconds - 3);
    }
    this.broadcast('bar_batch_updated');
    return { updatedCount, nextStatus };
  }

  // Payable Lock / 1-Time Reopen Flow
  lockTableBill(tableId) {
    const table = this.state.tables.find((t) => t.id === tableId);
    if (!table) throw new Error('Table not found');
    const order = this.state.orders.find((o) => o.id === table.currentOrderId);
    if (!order) throw new Error('No active order for this table');

    order.billLockState = order.reopenUsed ? 'locked_final' : 'locked_once';
    table.status = 'bill_requested';
    this.broadcast('bill_locked');
    return this.computeBill(order, table.serviceChargeOptIn);
  }

  reopenTableBill(tableId) {
    const table = this.state.tables.find((t) => t.id === tableId);
    if (!table) throw new Error('Table not found');
    const order = this.state.orders.find((o) => o.id === table.currentOrderId);
    if (!order) throw new Error('No active order');
    if (order.paid) throw new Error('Bill is already paid');
    if (order.reopenUsed) throw new Error('Your one-time reorder reversal has already been used');

    order.reopenUsed = true;
    order.billLockState = 'ordering';
    table.status = 'ordering';
    this.broadcast('bill_reopened');
    return this.computeBill(order, table.serviceChargeOptIn);
  }

  payTableBill(tableId, { method = 'UPI · Instant', splitMode = 'equal', serviceChargeOptIn }) {
    const table = this.state.tables.find((t) => t.id === tableId);
    if (!table) throw new Error('Table not found');
    if (serviceChargeOptIn !== undefined) {
      table.serviceChargeOptIn = Boolean(serviceChargeOptIn);
    }
    const order = this.state.orders.find((o) => o.id === table.currentOrderId);
    if (!order) throw new Error('No active order for this table');
    if (order.paid) throw new Error('This bill is already paid');

    order.paid = true;
    order.paidAt = new Date().toISOString();
    order.billLockState = 'locked_final';
    order.paymentMethod = method;
    order.splitMode = splitMode;
    const bill = this.computeBill(order, table.serviceChargeOptIn);

    this.state.shiftLedger.settledRevenue += bill.payableAmount;
    this.state.shiftLedger.settledBills += 1;
    this.state.shiftLedger.coversServed += Number(table.partySize || 1);

    const earnedPoints = Math.round(bill.payableAmount * 0.05);
    if (table.id === 'T-24') {
      this.state.loyaltyProfile.points += earnedPoints;
      this.state.loyaltyProfile.pointsToNext = Math.max(0, this.state.loyaltyProfile.pointsToNext - earnedPoints);
    }

    table.status = 'cleaning';
    this.broadcast('bill_paid');
    return { bill, earnedPoints, paymentMethod: method };
  }

  // 86 Board — mark a dish/drink sold out (or back on). Guests see it greyed out instantly.
  setMenuAvailability(menuId, available) {
    const item = this.state.menu.find((m) => m.id === menuId);
    if (!item) throw new Error('Menu item not found');
    item.available = Boolean(available);
    item.eightySixedAt = item.available ? null : new Date().toISOString();
    this.broadcast('menu_availability');
    return item;
  }

  // Guest-facing live tracker for a waitlist token (position, parties ahead, ETA).
  getWaitlistStatus(id) {
    const entry = this.state.waitlist.find((w) => w.id === id);
    if (!entry) throw new Error('Waitlist entry not found');
    const queue = this.state.waitlist.filter((w) => w.status === 'waiting');
    const idx = queue.findIndex((w) => w.id === id);
    const elapsedMin = Math.floor((Date.now() - new Date(entry.joinedAt).getTime()) / 60000);
    return {
      id: entry.id,
      token: entry.token,
      guestName: entry.guestName,
      partySize: entry.partySize,
      zonePreference: entry.zonePreference,
      status: entry.status,
      assignedTableId: entry.assignedTableId,
      partiesAhead: idx >= 0 ? idx : 0,
      quotedWaitMin: entry.quotedWaitMin,
      etaMin: entry.status === 'waiting' ? Math.max(1, entry.quotedWaitMin - elapsedMin) : 0
    };
  }

  rsvpHappening(id) {
    const h = (this.state.happenings || []).find((x) => x.id === id);
    if (!h) throw new Error('Happening not found');
    h.rsvps = (h.rsvps || 0) + 1;
    this.broadcast('happening_rsvp');
    return h;
  }

  // Live shift report for the floor manager.
  computeShift() {
    const ledger = this.state.shiftLedger || { settledRevenue: 0, settledBills: 0, coversServed: 0, pingsResolved: 0, pingResolveSecTotal: 0 };
    let openTabValue = 0;
    let openUnits = 0;
    const sellers = new Map();
    const slaTotals = { onTime: 0, nudged: 0, comped: 0 };
    for (const order of this.state.orders) {
      for (const r of order.rounds) {
        for (const it of r.items) {
          const line = Number(it.rate) * Number(it.qty);
          if (!order.paid) { openTabValue += line * (1 - Number(order.discountPct || 0) / 100); openUnits += Number(it.qty); }
          const s = sellers.get(it.menuId) || { menuId: it.menuId, name: it.name, units: 0, revenue: 0 };
          s.units += Number(it.qty);
          s.revenue += line;
          sellers.set(it.menuId, s);
          if (it.delayCompApplied) slaTotals.comped += 1;
          else if (it.nudged) slaTotals.nudged += 1;
          else slaTotals.onTime += 1;
        }
      }
    }
    const lines = slaTotals.onTime + slaTotals.nudged + slaTotals.comped;
    return {
      settledRevenue: Math.round(ledger.settledRevenue),
      settledBills: ledger.settledBills,
      avgBill: ledger.settledBills ? Math.round(ledger.settledRevenue / ledger.settledBills) : 0,
      coversServed: ledger.coversServed,
      openTabValue: Math.round(openTabValue),
      openUnits,
      slaOnTimePct: lines ? Math.round((slaTotals.onTime / lines) * 100) : 100,
      slaTotals,
      avgPingResolveSec: ledger.pingsResolved ? Math.round(ledger.pingResolveSecTotal / ledger.pingsResolved) : null,
      pingsResolved: ledger.pingsResolved,
      topSellers: Array.from(sellers.values()).sort((a, b) => b.units - a.units).slice(0, 6),
      eightySixed: this.state.menu.filter((m) => m.available === false).map((m) => ({ id: m.id, name: m.name, since: m.eightySixedAt }))
    };
  }

  // Gamified SOCIAL Club mutations
  claimQuest(questId) {
    const lp = this.state.loyaltyProfile;
    const q = lp.quests.find((x) => x.id === questId);
    if (!q) throw new Error('Quest not found');
    if (q.claimed) throw new Error('Quest already claimed');
    if (q.progress < q.target) throw new Error('Quest not yet completed');
    q.claimed = true;
    lp.points += q.rewardPts;
    lp.pointsToNext = Math.max(0, lp.pointsToNext - q.rewardPts);
    this.broadcast('club_updated');
    return lp;
  }

  claimMysteryScratch() {
    const lp = this.state.loyaltyProfile;
    if (!lp.mysteryScratchClaimed) {
      lp.mysteryScratchClaimed = true;
      lp.points += 150;
      lp.pointsToNext = Math.max(0, lp.pointsToNext - 150);
      this.broadcast('club_updated');
    }
    return lp;
  }

  setLoyaltyTierDemo(level) {
    const lp = this.state.loyaltyProfile;
    const target = lp.tiers.find((t) => t.level === Number(level));
    if (!target) throw new Error('Invalid tier level');
    lp.tierLevel = target.level;
    lp.tierName = target.name;
    const next = lp.tiers.find((t) => t.level === target.level + 1);
    lp.nextTierName = next ? next.name : 'Max Tier Unlocked';
    // Also sync T-24 discount for realistic demo
    const t24 = this.state.tables.find((t) => t.id === 'T-24');
    const ord = this.state.orders.find((o) => o.id === t24?.currentOrderId);
    const pct = target.level === 4 ? 20 : target.level === 3 ? 15 : target.level === 2 ? 10 : 0;
    if (t24) { t24.loyaltyTier = `Tier ${target.level} · ${target.name}`; t24.discountPct = pct; }
    if (ord) { ord.discountPct = pct; }
    this.broadcast('club_updated');
    return lp;
  }

  awardMiniGamePoints(pts = 25) {
    const lp = this.state.loyaltyProfile;
    lp.points += Number(pts);
    lp.pointsToNext = Math.max(0, lp.pointsToNext - Number(pts));
    this.broadcast('club_updated');
    return lp;
  }
}

function numberToIndianWords(num) {
  if (!num || num <= 0) return 'Zero Rupees';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function below1000(n) {
    let str = '';
    if (n >= 100) {
      str += ones[Math.floor(n / 100)] + ' Hundred ';
      n %= 100;
      if (n > 0) str += 'and ';
    }
    if (n >= 20) {
      str += tens[Math.floor(n / 10)] + ' ';
      n %= 10;
    }
    if (n > 0) str += ones[n] + ' ';
    return str.trim();
  }

  let n = Math.floor(num);
  const parts = [];
  if (n >= 100000) {
    parts.push(below1000(Math.floor(n / 100000)) + ' Lakh');
    n %= 100000;
  }
  if (n >= 1000) {
    parts.push(below1000(Math.floor(n / 1000)) + ' Thousand');
    n %= 1000;
  }
  if (n > 0) parts.push(below1000(n));
  return parts.join(' ').trim() + ' Rupees';
}

module.exports = new SocialStore();
