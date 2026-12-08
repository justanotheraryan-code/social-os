import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Switch,
  Alert,
  Modal
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SOCIAL_THEME as T } from './src/theme';
import {
  fetchVenueState,
  placeTableRound,
  nudgeOrderItem,
  lockTableBill,
  reopenTableBill,
  settleTableBill,
  joinEntryQrQueue
} from './src/api';

type Tab = 'menu' | 'orders' | 'bill' | 'club';

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

function checkTttWinner(b: Array<string | null>) {
  for (const [a, c, d] of WIN_LINES) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  }
  return b.every(Boolean) ? 'DRAW' : null;
}

export default function App() {
  const [state, setState] = useState<any>(null);
  const [tab, setTab] = useState<Tab>('menu');
  const [tableId] = useState('T-24');
  const [dinerName, setDinerName] = useState('Aryan Sharma');
  const [category, setCategory] = useState('alcohol');
  const [vegOnly, setVegOnly] = useState(false);
  const [cart, setCart] = useState<Array<{ key: string; menuId: string; name: string; price: number; variant: string; qty: number }>>([]);
  const [splitPeople, setSplitPeople] = useState(4);

  // Modals: Table QR Share & Center # Entry QR Scanner
  const [showTableQr, setShowTableQr] = useState(false);
  const [showEntryScan, setShowEntryScan] = useState(false);
  const [guardPass, setGuardPass] = useState<any>(null);

  // Animated # Splash Screen + Double/Triple-Tap Tic-Tac-Toe Bot
  const [showSplash, setShowSplash] = useState(true);
  const [splashTaps, setSplashTaps] = useState(0);
  const [tttActive, setTttActive] = useState(false);
  const [board, setBoard] = useState<Array<string | null>>(Array(9).fill(null));
  const [tttWinner, setTttWinner] = useState<string | null>(null);
  const drawAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(drawAnim, { toValue: 1, duration: 900, useNativeDriver: true }).start();
    const timer = setTimeout(() => {
      setShowSplash((prev) => (tttActive ? prev : false));
    }, 3000);
    return () => clearTimeout(timer);
  }, [tttActive]);

  async function refresh() {
    try {
      const data = await fetchVenueState();
      setState(data);
    } catch {
      // Offline cache fallback via AsyncStorage in production
    }
  }

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 3000);
    return () => clearInterval(interval);
  }, []);

  const table = state?.tables?.find((t: any) => t.id === tableId);
  const order = state?.orders?.find((o: any) => o.id === table?.currentOrderId);
  const bill = state?.computed?.bills?.[tableId];
  const lp = state?.loyaltyProfile;
  const locked = order && order.billLockState !== 'ordering';

  function handleSplashTap() {
    const next = splashTaps + 1;
    setSplashTaps(next);
    if (next >= 2) setTttActive(true);
  }

  function handleTttCell(idx: number) {
    if (board[idx] || tttWinner) return;
    const nextBoard = [...board];
    nextBoard[idx] = 'X';
    const w1 = checkTttWinner(nextBoard);
    setBoard(nextBoard);
    if (w1) return setTttWinner(w1);

    setTimeout(() => {
      const open = nextBoard.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      if (open.length === 0) return;
      const move = open.includes(4) ? 4 : open[Math.floor(Math.random() * open.length)];
      nextBoard[move] = 'O';
      setBoard([...nextBoard]);
      const w2 = checkTttWinner(nextBoard);
      if (w2) setTttWinner(w2);
    }, 320);
  }

  function handleAddMenu(m: any) {
    if (locked) {
      Alert.alert('Ordering Locked', 'Reopen ordering from Pay Bill (if your 1 reversal is unused).');
      return;
    }
    const existing = cart.find((c) => c.menuId === m.id);
    if (existing && m.customizable) {
      Alert.alert(
        'Repeat Last Customization?',
        `Last added: ${existing.variant}`,
        [
          {
            text: 'Repeat Same (+1)',
            onPress: () => setCart((prev) => prev.map((c) => (c.key === existing.key ? { ...c, qty: c.qty + 1 } : c)))
          },
          {
            text: 'Customize New',
            onPress: () => {
              const altVar = m.customizationGroups?.[0]?.options?.[1]?.label || 'Custom Style';
              const key = `${m.id}::${altVar}`;
              setCart((prev) => [...prev, { key, menuId: m.id, name: m.name, price: m.price, variant: altVar, qty: 1 }]);
            }
          },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
      return;
    }
    const variant = m.defaultVariant || 'Regular';
    const key = `${m.id}::${variant}`;
    setCart((prev) => {
      const found = prev.find((c) => c.key === key);
      if (found) return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      return [...prev, { key, menuId: m.id, name: m.name, price: m.price, variant, qty: 1 }];
    });
  }

  async function handleFireRound() {
    if (cart.length === 0) return;
    const res = await placeTableRound(
      tableId,
      cart.map((c) => ({ menuId: c.menuId, qty: c.qty, variant: c.variant })),
      dinerName
    );
    if (res?.state) setState(res.state);
    setCart([]);
    setTab('orders');
    Alert.alert('Round Sent!', `Ordered by ${dinerName} — synced timer live with Bar & Kitchen.`);
  }

  // SPLASH SCREEN WITH DRAWN # & TIC-TAC-TOE BOT
  if (showSplash) {
    return (
      <SafeAreaView style={styles.splashRoot}>
        <StatusBar style="light" />
        <Text style={styles.splashKicker}>INDIA'S FAVOURITE PLACE TO CHILL</Text>
        <Animated.View style={{ opacity: drawAnim, transform: [{ scale: drawAnim }] }}>
          {!tttActive ? (
            <TouchableOpacity onPress={handleSplashTap} activeOpacity={0.85} style={styles.splashLogoBtn}>
              <Text style={styles.splashBig}>
                S<Text style={{ color: T.orange }}>#</Text>CIAL
              </Text>
              <Text style={styles.splashHint}>TAP THE # TWICE TO PLAY TIC-TAC-TOE</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ alignItems: 'center' }}>
              <Text style={styles.tttTitle}># TIC-TAC-TOE vs S(#)CIAL BOT</Text>
              <View style={styles.tttGrid}>
                {board.map((cell, i) => (
                  <TouchableOpacity key={i} style={styles.tttCell} onPress={() => handleTttCell(i)}>
                    <Text style={[styles.tttMark, cell === 'X' && { color: T.orange }]}>{cell || ''}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {tttWinner && (
                <View style={{ marginTop: 18, alignItems: 'center', gap: 10 }}>
                  <Text style={{ color: '#4ADE80', fontWeight: '900', fontSize: 16 }}>
                    {tttWinner === 'X' ? 'You beat the Bot! +25 Club Pts' : tttWinner === 'O' ? 'Bot wins — your round!' : 'Draw!'}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity style={styles.fireBtn} onPress={() => { setBoard(Array(9).fill(null)); setTttWinner(null); }}>
                      <Text style={styles.fireBtnText}>Play Again ↻</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.fireBtn, { backgroundColor: T.white }]} onPress={() => setShowSplash(false)}>
                      <Text style={[styles.fireBtnText, { color: T.black }]}>Enter App →</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}
        </Animated.View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />

      {/* Header: Tap Table on top-right to open Table Share QR */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.logoBox}>
            <Text style={styles.logoText}>S<Text style={{ color: T.orange }}>(#)</Text>CIAL</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.venueSub}>You are sitting at</Text>
            <Text style={styles.venueTitle}>Cyber Hub SOCIAL</Text>
          </View>
          <TouchableOpacity style={styles.tablePill} onPress={() => setShowTableQr(true)}>
            <Text style={styles.tablePillText}>Table: {tableId} ⊞</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.greetingBar}>
          <Text style={styles.greetingText}>
            ★ <Text style={{ color: T.orange, fontWeight: '800' }}>{dinerName}</Text> · Tier {lp?.tierLevel || 3} {lp?.tierName || 'VVIP'}
          </Text>
          <Text style={styles.liveTag}>LIVE</Text>
        </View>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 120 }}>
        {tab === 'menu' && state && (
          <>
            <View style={styles.filterRow}>
              <Text style={styles.sectionHeading}>WHAT WOULD YOU LIKE TO ORDER?</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: '700' }}>Veg</Text>
                <Switch value={vegOnly} onValueChange={setVegOnly} trackColor={{ true: T.green }} />
              </View>
            </View>

            <View style={styles.catGrid}>
              {state.categories.map((c: any) => (
                <TouchableOpacity key={c.id} style={[styles.catTile, category === c.id && styles.catTileActive]} onPress={() => setCategory(c.id)}>
                  <Text style={styles.catStencil}>{c.bracketLabel}</Text>
                  <Text style={styles.catLabel}>{c.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Tier > 1 Frequent Items ("Your Usuals") below menu decisions */}
            {lp?.tierLevel > 1 && (
              <View style={styles.usualsBox}>
                <Text style={{ color: T.orange, fontWeight: '900', fontSize: 11 }}>⚡ YOUR USUALS · TIER {lp.tierLevel} {lp.tierName.toUpperCase()}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                  {(lp.frequentMenuIds || []).map((id: string) => {
                    const m = state.menu.find((x: any) => x.id === id);
                    if (!m) return null;
                    const soldOut = m.available === false;
                    return (
                      <TouchableOpacity key={id} style={[styles.usualChip, soldOut && styles.soldOut]} disabled={soldOut} onPress={() => handleAddMenu(m)}>
                        <Text style={{ color: T.white, fontWeight: '800', fontSize: 12 }}>{m.name}</Text>
                        <Text style={{ color: soldOut ? T.red : T.orange, fontWeight: '800', fontSize: 11, marginTop: 4 }}>{soldOut ? 'ख़त्म · sold out tonight' : `+1 GO · ₹${m.price}`}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {state.menu
              .filter((m: any) => m.category === category && (!vegOnly || m.veg))
              .sort((a: any, b: any) => Number(a.available === false) - Number(b.available === false))
              .map((m: any) => {
              const qty = cart.filter((c) => c.menuId === m.id).reduce((s, x) => s + x.qty, 0);
              const soldOut = m.available === false;
              return (
                <View key={m.id} style={[styles.itemRow, soldOut && styles.soldOut]}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.itemTitle}>{m.name}</Text>
                    <Text style={styles.itemDesc} numberOfLines={2}>{m.description}</Text>
                    <Text style={styles.itemPrice}>₹{m.price} · ~{m.prepMinutes}m {m.customizable ? '· Customizable' : ''}</Text>
                  </View>
                  {soldOut ? (
                    <View style={styles.stamp}><Text style={styles.stampText}>ख़त्म</Text></View>
                  ) : (
                    <TouchableOpacity style={[styles.addBtn, qty > 0 && styles.addBtnActive]} onPress={() => handleAddMenu(m)}>
                      <Text style={[styles.addBtnText, qty > 0 && { color: T.white }]}>{qty > 0 ? `+ (${qty})` : 'ADD +'}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </>
        )}

        {/* ORDERS TAB: NO PRICES + Ordered by + Synced Timer + 1-Time Nudge + ₹50 Comp */}
        {tab === 'orders' && order && (
          <>
            <Text style={styles.sectionHeading}>LIVE TABLE ORDERS · #{order.id} (PRICES HIDDEN)</Text>
            {[...order.rounds].reverse().map((r: any) => (
              <View key={r.roundNumber} style={styles.roundCard}>
                <Text style={styles.roundTitle}>ROUND {r.roundNumber}</Text>
                {r.items.map((it: any) => {
                  const elapsed = it.status !== 'served' && Date.now() >= new Date(it.dueAt).getTime();
                  return (
                    <View key={it.id} style={styles.orderLine}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>{it.qty}× {it.name}</Text>
                        <Text style={styles.itemDesc}>
                          Ordered by <Text style={{ fontWeight: '800', color: T.black }}>{it.orderedBy || order.guestName}</Text> · {it.status.toUpperCase()}
                        </Text>
                        {it.delayCompApplied && (
                          <Text style={{ color: T.green, fontWeight: '800', fontSize: 12, marginTop: 4 }}>🎉 ₹50 OFF Delay Credit Applied!</Text>
                        )}
                        {elapsed && !it.nudged && !it.delayCompApplied && (
                          <TouchableOpacity
                            style={[styles.addBtn, { marginTop: 6, alignSelf: 'flex-start', backgroundColor: T.orange }]}
                            onPress={() => nudgeOrderItem(it.id).then(refresh)}
                          >
                            <Text style={{ color: T.white, fontWeight: '800', fontSize: 11 }}>🔔 NUDGE ONCE (+20% GRACE)</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            ))}
          </>
        )}

        {/* PAY BILL: Lock Gate (1 Reversal Only!) + Qty × Price + Lump-Sum Discount + Split at Bottom */}
        {tab === 'bill' && bill && (
          bill.billLockState === 'ordering' && !bill.paid ? (
            <View style={styles.darkCard}>
              <Text style={{ color: T.orange, fontWeight: '900', fontSize: 16 }}>🔒 UNLOCK PAYABLE &amp; COMPLETE BILL</Text>
              <Text style={{ color: '#D4CEC9', marginVertical: 10, fontSize: 13 }}>
                Unlocking Payable concludes ordering and reveals itemized prices. You get 1 reversal to go back and order more.
              </Text>
              <TouchableOpacity style={styles.fireBtn} onPress={() => lockTableBill(tableId).then((r) => r?.state && setState(r.state))}>
                <Text style={styles.fireBtnText}>Conclude Ordering &amp; Unlock Bill →</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.roundCard}>
              {!bill.paid && !bill.reopenUsed && (
                <TouchableOpacity style={{ marginBottom: 10, padding: 10, backgroundColor: '#FEF3C7', borderRadius: 10 }} onPress={() => reopenTableBill(tableId).then((r) => { if (r?.state) setState(r.state); setTab('menu'); })}>
                  <Text style={{ color: '#78350F', fontWeight: '800', fontSize: 12 }}>↻ Changed your mind? Tap to Reopen Menu (1 reversal left)</Text>
                </TouchableOpacity>
              )}
              <Text style={styles.sectionHeading}>ITEMIZED E-BILL · #{bill.orderId}</Text>
              {bill.items.map((it: any) => (
                <View key={it.id} style={styles.orderLine}>
                  <Text style={{ flex: 1, fontWeight: '700', fontSize: 13 }}>{it.name}</Text>
                  <Text style={{ color: T.muted, fontSize: 12, marginRight: 8 }}>{it.qty} × ₹{it.rate}</Text>
                  <Text style={{ fontWeight: '800', fontSize: 13 }}>₹{it.lineGross.toFixed(0)}</Text>
                </View>
              ))}
              <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: '#D6CEC6', paddingTop: 10 }}>
                <Text style={styles.itemDesc}>Gross Total: ₹{bill.grossTotal.toFixed(2)}</Text>
                <Text style={{ color: T.green, fontWeight: '800', fontSize: 12 }}>Lump-Sum SOCIAL Club (-{bill.discountPct}%): -₹{bill.discountTotal.toFixed(2)}</Text>
                {bill.delayCompTotal > 0 && <Text style={{ color: T.green, fontWeight: '800', fontSize: 12 }}>Delay SLA Credit: -₹{bill.delayCompTotal}</Text>}
                <Text style={styles.itemDesc}>Taxes (GST 5% Food + VAT 18.9% Bar): ₹{(bill.cgst + bill.sgst + bill.vat).toFixed(2)}</Text>
                <Text style={{ fontSize: 22, fontWeight: '900', marginTop: 8 }}>Payable: ₹{bill.payableAmount.toLocaleString('en-IN')}.00</Text>
                <Text style={{ fontSize: 11, color: T.muted, fontStyle: 'italic', marginBottom: 12 }}>{bill.amountInWords}</Text>
                {!bill.paid && (
                  <TouchableOpacity style={styles.fireBtn} onPress={() => settleTableBill(tableId, 'equal', false).then((r) => r?.state && setState(r.state))}>
                    <Text style={styles.fireBtnText}>Pay Instant UPI →</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* SPLIT SECTION AT THE BOTTOM AFTER THE BILL */}
              <View style={{ marginTop: 16, borderTopWidth: 1, borderTopColor: '#D6CEC6', paddingTop: 12 }}>
                <Text style={styles.sectionHeading}>SPLIT EQUALLY AT BOTTOM ({splitPeople} GUESTS)</Text>
                <Text style={{ fontSize: 18, fontWeight: '900', color: T.orange, marginTop: 4 }}>
                  ₹{(bill.payableAmount / splitPeople).toFixed(2)} / person
                </Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                  <TouchableOpacity style={styles.addBtn} onPress={() => setSplitPeople(Math.max(2, splitPeople - 1))}><Text style={styles.addBtnText}>− Guest</Text></TouchableOpacity>
                  <TouchableOpacity style={styles.addBtn} onPress={() => setSplitPeople(Math.min(12, splitPeople + 1))}><Text style={styles.addBtnText}>+ Guest</Text></TouchableOpacity>
                </View>
              </View>
            </View>
          )
        )}

        {/* GAMIFIED SOCIAL CLUB */}
        {tab === 'club' && lp && (
          <View style={styles.darkCard}>
            <Text style={{ color: T.orange, fontWeight: '900' }}>TIER {lp.tierLevel} · {lp.tierName.toUpperCase()} · 🔥 {lp.streakWeeks}-WK STREAK</Text>
            <Text style={{ color: T.white, fontSize: 26, fontWeight: '900', marginTop: 6 }}>{lp.points.toLocaleString('en-IN')} PTS</Text>
            <Text style={{ color: '#D4CEC9', fontSize: 12, marginTop: 4 }}>{lp.pointsToNext} pts to {lp.nextTierName}</Text>
            <TouchableOpacity style={[styles.fireBtn, { marginTop: 14 }]} onPress={() => { setTttActive(true); setShowSplash(true); }}>
              <Text style={styles.fireBtnText}># Play Splash Tic-Tac-Toe Bot →</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {cart.length > 0 && tab === 'menu' && !locked && (
        <TouchableOpacity style={styles.floatCart} onPress={handleFireRound}>
          <Text style={styles.fireBtnText}>FIRE ROUND ({cart.reduce((s, c) => s + c.qty, 0)} ITEMS) AS {dinerName.split(' ')[0].toUpperCase()} →</Text>
        </TouchableOpacity>
      )}

      {/* REDESIGNED BOTTOM BAR WITH CENTER RAISED # SCANNER BUTTON */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navBtn} onPress={() => setTab('menu')}><Text style={[styles.navBtnText, tab === 'menu' && { color: T.orange }]}>MENU</Text></TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={() => setTab('orders')}><Text style={[styles.navBtnText, tab === 'orders' && { color: T.orange }]}>ORDERS</Text></TouchableOpacity>
        <TouchableOpacity style={styles.centerHashBtn} onPress={() => setShowEntryScan(true)}>
          <View style={styles.centerHashOrb}><Text style={styles.centerHashTxt}>#</Text></View>
          <Text style={{ color: T.orange, fontSize: 9, fontWeight: '900', marginTop: 2 }}>SCAN IN</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={() => setTab('bill')}><Text style={[styles.navBtnText, tab === 'bill' && { color: T.orange }]}>PAY BILL</Text></TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={() => setTab('club')}><Text style={[styles.navBtnText, tab === 'club' && { color: T.orange }]}>CLUB</Text></TouchableOpacity>
      </View>

      {/* SHARE TABLE QR MODAL */}
      <Modal visible={showTableQr} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionHeading}>SHARE TABLE QR · {tableId}</Text>
            <Text style={styles.itemDesc}>Friends scan code {table?.joinCode || 'SOC-T24'} to co-order into your batch.</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginVertical: 12 }}>
              {(table?.tablemates || ['Aryan Sharma', 'Kabir M.', 'Riya S.']).map((m: string) => (
                <TouchableOpacity key={m} style={[styles.addBtn, dinerName === m && styles.addBtnActive]} onPress={() => { setDinerName(m); setShowTableQr(false); }}>
                  <Text style={[styles.addBtnText, dinerName === m && { color: T.white }]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.fireBtn} onPress={() => setShowTableQr(false)}><Text style={styles.fireBtnText}>Close</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* CENTER # ENTRY QR SCANNER -> GUARD GATE PASS MODAL */}
      <Modal visible={showEntryScan} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={[styles.modalCard, { backgroundColor: T.black, borderColor: T.orange, borderWidth: 1.5 }]}>
            <Text style={{ color: T.orange, fontWeight: '900', fontSize: 16 }}># ENTRY QR · GUARD GATE PASS</Text>
            <Text style={{ color: '#D4CEC9', fontSize: 12, marginVertical: 8 }}>
              Scan the single Entry QR at SOCIAL — show your wait time pass directly to the guard (zero entry hostess needed).
            </Text>
            {guardPass ? (
              <View style={{ padding: 16, backgroundColor: '#231F1F', borderRadius: 12, alignItems: 'center', marginVertical: 10 }}>
                <Text style={{ color: '#4ADE80', fontWeight: '900', fontSize: 32 }}>{guardPass.token}</Text>
                <Text style={{ color: T.white, fontWeight: '800' }}>WAIT TIME: ~{guardPass.quotedWaitMin} MINS · SHOW GUARD</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.fireBtn}
                onPress={async () => {
                  const res = await joinEntryQrQueue({ guestName: dinerName, phone: '+91 98100 24240', partySize: 4, zonePreference: 'Main Floor', loyaltyTier: 'Tier 3 · VVIP' });
                  if (res?.entry) setGuardPass(res.entry);
                }}
              >
                <Text style={styles.fireBtnText}>Scan Entry QR → Issue Guard Pass</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={{ marginTop: 12, alignItems: 'center' }} onPress={() => setShowEntryScan(false)}>
              <Text style={{ color: '#9E9691', fontWeight: '700' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: T.white },
  splashRoot: { flex: 1, backgroundColor: T.black, alignItems: 'center', justifyContent: 'center', padding: 24 },
  splashKicker: { color: T.orange, fontWeight: '800', fontSize: 11, letterSpacing: 2, marginBottom: 16 },
  splashLogoBtn: { alignItems: 'center' },
  splashBig: { color: T.white, fontSize: 64, fontWeight: '900', letterSpacing: 6 },
  splashHint: { color: '#D4CEC9', fontSize: 12, fontWeight: '700', marginTop: 18 },
  tttTitle: { color: T.orange, fontWeight: '900', fontSize: 15, marginBottom: 14 },
  tttGrid: { width: 252, height: 252, flexDirection: 'row', flexWrap: 'wrap', borderWidth: 3, borderColor: T.orange, borderRadius: 12 },
  tttCell: { width: 82, height: 82, borderWidth: 1.5, borderColor: T.orange, alignItems: 'center', justifyContent: 'center' },
  tttMark: { fontSize: 38, fontWeight: '900', color: T.white },
  header: { padding: 14, borderBottomWidth: 1, borderBottomColor: T.borderLight, backgroundColor: T.white },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  logoBox: { backgroundColor: T.black, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  logoText: { color: T.white, fontWeight: '900', letterSpacing: 1 },
  venueSub: { fontSize: 11, color: T.muted },
  venueTitle: { fontSize: 14, fontWeight: '800', color: T.black },
  tablePill: { borderWidth: 1.5, borderColor: T.orange, backgroundColor: '#FFF6F0', paddingHorizontal: 11, paddingVertical: 5, borderRadius: 99 },
  tablePillText: { color: T.orange, fontWeight: '800', fontSize: 12 },
  greetingBar: { marginTop: 9, backgroundColor: T.black, borderRadius: 10, padding: 8, flexDirection: 'row', justifyContent: 'space-between' },
  greetingText: { color: T.white, fontSize: 12 },
  liveTag: { color: '#4ADE80', fontWeight: '800', fontSize: 11 },
  body: { flex: 1, padding: 14 },
  filterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionHeading: { fontSize: 13, fontWeight: '900', color: T.black, letterSpacing: 0.6 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  catTile: { width: '48%', backgroundColor: T.orange, borderRadius: 14, padding: 13, minHeight: 78, justifyContent: 'space-between' },
  catTileActive: { borderWidth: 2, borderColor: T.black },
  catStencil: { color: T.white, fontWeight: '900', fontSize: 12 },
  catLabel: { color: '#FFF6F0', fontSize: 11, fontWeight: '700' },
  usualsBox: { backgroundColor: T.black, borderRadius: 14, padding: 12, marginBottom: 14, borderWidth: 1.5, borderColor: T.orange },
  usualChip: { backgroundColor: '#231F1F', borderRadius: 10, padding: 10, marginRight: 8, width: 150, borderWidth: 1, borderColor: 'rgba(255,105,0,0.4)' },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: T.borderLight },
  itemTitle: { fontWeight: '800', fontSize: 14, color: T.black },
  itemDesc: { fontSize: 12, color: T.muted, marginTop: 2 },
  itemPrice: { fontSize: 13, fontWeight: '800', color: T.black, marginTop: 4 },
  soldOut: { opacity: 0.5 },
  stamp: { borderWidth: 2, borderColor: T.red, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2, transform: [{ rotate: '-2deg' }] },
  stampText: { color: T.red, fontWeight: '900', fontSize: 13 },
  addBtn: { borderWidth: 1.5, borderColor: T.orange, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 7 },
  addBtnActive: { backgroundColor: T.orange },
  addBtnText: { color: T.orange, fontWeight: '800', fontSize: 12 },
  roundCard: { backgroundColor: T.offwhite, borderRadius: 14, padding: 14, marginTop: 10, borderWidth: 1, borderColor: T.borderLight },
  roundTitle: { fontWeight: '900', fontSize: 12, color: T.orange, marginBottom: 8 },
  orderLine: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#EAE4DD' },
  darkCard: { backgroundColor: T.black, borderRadius: 16, padding: 18 },
  floatCart: { position: 'absolute', bottom: 72, left: 16, right: 16, backgroundColor: T.orange, borderRadius: 14, padding: 13, alignItems: 'center' },
  fireBtn: { backgroundColor: T.orange, borderRadius: 12, padding: 13, alignItems: 'center' },
  fireBtnText: { color: T.white, fontWeight: '900', fontSize: 13 },
  bottomNav: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#2E2927', backgroundColor: T.black, paddingVertical: 10 },
  navBtn: { flex: 1, alignItems: 'center' },
  navBtnText: { fontSize: 10, fontWeight: '800', color: '#9E9691' },
  centerHashBtn: { alignItems: 'center', marginTop: -24, flex: 1 },
  centerHashOrb: { width: 50, height: 50, borderRadius: 16, backgroundColor: T.orange, borderWidth: 3, borderColor: T.black, alignItems: 'center', justifyContent: 'center' },
  centerHashTxt: { color: T.white, fontSize: 26, fontWeight: '900' },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: T.white, borderRadius: 18, padding: 20 }
});
