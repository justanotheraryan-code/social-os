/* S[#]CIAL Voice — one copy bank for every surface (see docs/BRAND-LANGUAGE.md §2).
 *
 * Every line has two layers:
 *   fact  — what the guest needs to UNDERSTAND (plain English, numerals)
 *   feel  — what the guest RESPONDS to (Hinglish line or Devanagari tag)
 * and a rung on the Register Ladder:
 *   1 Street · 2 Floor · 3 Service · 4 Money · 5 Formal
 *
 * Usage:  SocialVoice.say('orderPlaced', { n: 3 }, 'app')  →  "Round 3 is in. Chal, cheers."
 */
(function (global) {
  const SURFACE_RUNG = { site: 1, brand: 2, app: 2, mobile: 2, ops: 3, pitch: 5 };

  const BANK = {
    heroGreeting:   { rung: 1, fact: 'Pull up a chair.', feel: "We're इधर ही." },
    emptyCart:      { rung: 2, fact: 'Nothing in your round yet.', feel: "The bar's not judging. Abhi tak." },
    emptyOrders:    { rung: 2, fact: 'No rounds yet.', feel: 'Round one is always the hardest.' },
    soldOut:        { rung: 3, fact: '{name} is sold out tonight.', feel: 'ख़त्म.' },
    soldOutStaff:   { rung: 3, fact: '{name} marked 86. Guests see it sold out now.', feel: '' },
    backOn:         { rung: 3, fact: '{name} is back on the menu.', feel: '' },
    waitlistJoined: { rung: 3, fact: "You're on the list. Token {token} · ~{min} min.", feel: 'Thodi der, phir scene.' },
    waitlistReady:  { rung: 3, fact: 'Your table {table} is ready. Head to the door.', feel: 'Chalo, andar.' },
    pingSent:       { rung: 3, fact: '{type} sent to your server.', feel: 'On its way.' },
    orderPlaced:    { rung: 2, fact: 'Round {n} is in.', feel: 'Chal, cheers.' },
    itemReady:      { rung: 3, fact: '{name} is ready.', feel: '#cheers' },
    rsvpDone:       { rung: 1, fact: "You're on the list for {title}.", feel: 'Milte hain.' },
    delayCredit:    { rung: 4, fact: '₹50 delay credit applied to this bill.', feel: 'Our bad.' },
    billPaid:       { rung: 4, fact: 'Paid ₹{amount}.', feel: 'Thanks for the time, yaar.' },
    payFailed:      { rung: 4, fact: "Payment didn't go through. You haven't been charged.", feel: '' },
    genericError:   { rung: 3, fact: "That didn't go through. Try again.", feel: '' },
    offline:        { rung: 3, fact: "You're offline. Your menu still works.", feel: '' }
  };

  function fill(template, vars) {
    return String(template || '').replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] !== undefined ? vars[k] : ''));
  }

  /**
   * Decide whether the "feel" layer is allowed to sit next to the fact.
   * This is THE brand line: how far up the Register Ladder each surface may go.
   *
   * @param {number} lineRung     the rung the line itself lives on (1–5)
   * @param {number} surfaceRung  the loudest rung the surface allows (1 = site … 5 = pitch)
   * @param {string} moment       the BANK key, for special cases
   * @returns {boolean}           true → render "fact feel", false → fact only
   */
  function allowFeel(lineRung, surfaceRung, moment) {
    // TODO(you): encode the brand's line between "understand" and "respond".
    // Default below: never joke on money (rung ≥ 4) and keep staff screens (rung 3 surfaces) fact-only.
    if (lineRung >= 4 && moment !== 'billPaid') return false;
    return surfaceRung <= 2;
  }

  function say(moment, vars = {}, surface = 'app') {
    const line = BANK[moment];
    if (!line) return '';
    const fact = fill(line.fact, vars);
    const feel = fill(line.feel, vars);
    const surfaceRung = SURFACE_RUNG[surface] || 2;
    return feel && allowFeel(line.rung, surfaceRung, moment) ? `${fact} ${feel}` : fact;
  }

  // Escape anything that came from a person before it goes into innerHTML.
  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  global.SocialVoice = { say, esc, BANK, SURFACE_RUNG, allowFeel };
})(typeof window !== 'undefined' ? window : globalThis);
