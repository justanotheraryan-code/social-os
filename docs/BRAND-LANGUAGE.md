# S[#]CIAL — Brand Voice, Design & Asset Language (v2)

> Working reference for everything built in S(#)CIAL OS: the website, guest app, staff ops, pitch and mobile app.
> Compiled 8 Dec 2026 from the in-venue teardown (`How-Social-feels-screen-by-screen.pdf`), the existing token file,
> and public trade press on SOCIAL / Impresario (sources at the end).
> Studying their work is fine. **Reusing their copyrighted artwork, fonts (Montana) or photography is not.** Every asset here is a stand-in.

---

## 1. What SOCIAL is trying to build

**One line:** a neighbourhood *third place*. It's a café by day, a co-working desk all afternoon and a bar by night, and it feels like yours.

| Pillar | What it means | Where it shows up |
|---|---|---|
| **Offline first** | The brand exists to get people off their phones and into a room together. The name is the thesis. | "Disconnect to connect" tie-ins, the in-venue flow feels like the venue already expects you |
| **Work · Play · Relax** | Weekday culture, not just weekend nights. The founding 2014 Hauz Khas pitch was a work-and-party space for bootstrapping founders. | Co-work seating, Dope Coffee, all-day menu (breakfast trays → chaat → patiala) |
| **Hyperlocal** | Each outlet belongs to its pincode. Local hero dishes, area-specific events, pincode on the signage. | Outlet pincode badges, city-specific menu specials |
| **Inclusive & young** | Core audience is 21–30 (Gen Z, with a millennial base and Gen Alpha next). Inclusivity is programmed in, e.g. Satrangi Mela. | Events calendar, voice that never talks down |
| **Platform for culture** | Emerging artists, comedians, pop-culture moments (cricket, Spotify Wrapped, Netflix, Swiftie nights). | Happenings, moment-marketing drops |
| **Consistently good** | Guests don't come for exceptional. They come for *reliably good*. | Service SLAs, timers, delay credits, no surprises on the bill |

The founding stance is **anti-design**: naked brick, exposed pipes, upcycled furniture, hand-painted signage (street artist Daku / Hanif Kureshi at Hauz Khas), aluminium plates, newspaper menus, water glasses etched `#पानी`. The space looks unfinished on purpose. The digital layer should feel like it was **painted on the same wall**, not bolted onto it.

The brand sells **time**, not food. The ~1.5-hour visit is the product. Every digital touchpoint should give that time back: no address gates, no waiting for a waiter to notice you, and a bill you can trust.

---

## 2. How the brand speaks

**Personality:** the friend who knows the bartender. Edgy, playful, self-aware, pop-culture fluent, and never corporate. It can take a roast (they turned a comedian's roast into #SOCIALExposed). It is warm without being cute.

**Do**
- Talk like a regular, not a host. ("Pull up a chair.", not "Welcome to our establishment.")
- Use short lines with a turn at the end. Setup → twist.
- Use Hinglish where a Delhi/Mumbai/Bengaluru 25-year-old would naturally switch.
- Use hashtags as *nouns*, not marketing: `#paani`, `#chhat`, `#veg`.
- Use self-deprecation over boasting.

**Don't**
- Use corporate hospitality speak ("valued guest", "kindly", "we regret the inconvenience").
- Use forced slang in serious moments.
- Use emoji as decoration in functional UI. A `#tag` does that job.
- Translate everything into Hindi. Hinglish is code-switching, not translation.

### 2.1 Languages & scripts

| Layer | Script | Use |
|---|---|---|
| Base | **English** (Indian English spelling: *neighbourhood, colour*) | All functional text |
| Flavour | **Hinglish** in Latin script (*yaar, scene, chal, ekdum, bas*) | Headlines, empty states, success moments |
| Identity | **Devanagari** in short tags and signage (`#पानी`, `#छत`, `इधर ही`, `ख़त्म`) | Tags, stamps, logo inner, wayfinding. **Max 1–3 words.** |
| Hyperlocal | City-flavoured words (Mumbai *bhai/scene*, Bengaluru *macha*, Delhi *yaar/scene kya hai*) | Outlet-specific happenings only |

Devanagari is **identity, not information**. It always sits beside an English fact, never in place of one.

### 2.2 The Register Ladder (formality levels)

This is the core rule for writing UI copy. Pick the register from the **surface and what's at stake**, not from mood.

| Rung | Register | Where | Hinglish? | Jokes? | Example |
|---|---|---|---|---|---|
| **R1 Street** | Loudest, campaign | Hero, splash, campaigns, social, happenings | Yes, freely | Yes | "Pull up a chair. We're इधर ही." |
| **R2 Floor** | Cheeky-functional | Menu, tiles, tickers, social proof, empty states | Light, one phrase | One per screen | "What's on others' plates? Borrow without asking." |
| **R3 Service** | Clear, friendly | Order status, waitlist, pings, timers | Tag only (`#paani`) | No | "Mixing at bar · ~4 min" |
| **R4 Money** | Precise, plain | Bill, tax lines, payment, split, credits | **No** | **No** | "₹50 delay credit applied to this bill." |
| **R5 Formal** | Legal / corporate | T&Cs, GSTIN, privacy, press, partner decks | No | No | "Prices are exclusive of applicable taxes." |

**Rule of thumb:** the closer the copy is to someone's money, time or safety, the lower the rung.

### 2.3 Understand vs respond — where the line sits

Guests **understand** facts and **respond** to feelings. SOCIAL keeps them on two separate layers so neither one waters down the other.

> **Fact in English. Feeling in Hinglish. Never mix the two in one phrase.**

| Understand (rational layer) | Respond (emotional layer) |
|---|---|
| Price, ETA, table, token number, tax, wait minutes | A tag, nickname, ritual, a crowd signal, a callback |
| Always numerals, always plain English | Short Hinglish line or Devanagari tag beside the fact |
| `18 min wait · 5 parties ahead` | `Full house vibe` |
| `₹695 · Vodka · 60 ml` | `HOUSE HIT` stamp |
| `Ready at bar` | `#cheers` |

What guests respond to, in rough order of pull (from campaign coverage):
1. **Belonging / FOMO**: live crowd, "what's on others' plates", a ticker of what's being ordered.
2. **Ritual**: nightly moments (shots poured at a fixed time during a festival), LLIIT Tuesday.
3. **Nostalgia & pop culture**: 90s Friendship Day, cricket ("Doosra Stadium"), Swiftie night.
4. **Status**: SOCIAL Club tiers, priority seating, a physical card at the top tier.
5. **Value**: 1+1s and flat discounts. They work, but they're the *least* on-brand lever, so never lead with them in R1.

### 2.4 Copy bank

| Moment | Copy |
|---|---|
| Splash / hero | `Pull up a chair.` · `We're इधर ही.` · `Your second place after home.` |
| Empty cart | `Nothing yet. The bar's not judging. Abhi tak.` |
| Empty orders | `No rounds yet. Round one is always the hardest.` |
| Item sold out (86) | `ख़त्म for tonight.` + R3 fact `Back tomorrow.` |
| Waitlist joined | `You're on the list. Token #S05 · ~12 min.` |
| Waitlist notified | `Your table's ready. Head to the door.` |
| Ping sent | `#paani on its way.` / `Server's coming over.` |
| Order placed | `Round {n} is in.` |
| Ready | `Ready at bar. Grab it or we'll run it over.` |
| Delay credit | `₹50 delay credit applied to this bill.` (R4, no joke) |
| Bill paid | `Paid. Thanks for the time, yaar.` (joke only *after* the money moment closes) |
| Error (generic) | `That didn't go through. Try again.` |
| Error (money) | `Payment didn't go through. You haven't been charged.` |
| Offline | `You're offline. Your menu still works.` |

---

## 3. Visual language

### 3.1 Colour

One loud colour on raw surfaces. Orange is paint on concrete.

| Token | Hex | Role |
|---|---|---|
| `--social-orange` | `#FF6900` | CTAs, logo hash, bracket tiles, live signals |
| `--social-orange-deep` | `#E55A00` | Pressed / hover |
| `--social-black` | `#141110` | Page frame (warm, not pure black, like stone) |
| `--social-surface` | `#1E1918` | Panels, nav |
| `--social-surface-2` | `#27211F` | Raised panels |
| `--social-paper` | `#F7F3EC` | Newspaper menu, e-bill, light cards |
| `--social-white` | `#FFFFFF` | Text on dark |
| `--social-steel` | `#B8B2AC` | Aluminium plate / metadata (new in v2) |
| Status | green `#16A34A` · amber `#F59E0B` · red `#EF4444` | Veg marker / ready, warning / nudge, blocked / 86 |

**Ratios:** ~70% dark stone, ~20% paper/white, ≤10% orange. Orange loses its power if it's everywhere (the teardown flagged the identical orange tiles as having "no appetite appeal").

### 3.2 Type

| Role | Face | Notes |
|---|---|---|
| Display / wordmark / stamps | **Saira Stencil One** | Stand-in for licensed *Montana*. All caps. Headlines, tile words, tokens. |
| UI / body | **Space Grotesk** | Slightly mechanical sans, warmer than Inter. |
| Devanagari tags | **Noto Sans Devanagari** 800–900 | Tags and stamps only. |
| Numbers / tickets / telemetry | **JetBrains Mono** | Order IDs, timers, KDS, pour specs, e-bill amounts. |

The teardown's biggest digital gap was that the body was a plain sans and the stencil appeared only in artwork. v2 puts stencil into **live UI**: section heads, category tiles, tokens and status stamps.

### 3.3 Signature devices (the asset language)

These translate the physical anti-design into reusable digital parts:

1. **The bracket `[ ]`**: from the `S[#]CIAL` hash-O. It frames category tiles (`[FOOD]`), stamps, CTAs (`.b-btn`), and the logo inner. One bracket pair per element, never nested.
2. **The hashtag-as-noun**: `#paani`, `#chhat`, `#veg`, `#cheers`. Used for pings, zones and tags. Devanagari variants for identity moments.
3. **Pincode plate**: every outlet carries its pincode in a steel-grey mono plate (`[ 110016 ]`), like the hyperlocal signage.
4. **Aluminium plate / ticket**: steel border, mono text, used for tokens, order IDs and KDS tickets.
5. **Newspaper menu**: paper background, column rules, stencil section heads. Used for the menu preview and e-bill.
6. **Stencil stamp**: rotated −2°, orange outline, for `HOUSE HIT`, `ख़त्म`, `PAID`. Max one per card.
7. **Chevron wave `››››`**: motion cue for "go / next / live".

### 3.4 Photography & illustration

- Food and drink on **saturated orange or red backdrops**, shot slightly overhead with one quirky prop.
- Venue photos: neon, brick, crowds. Faces are allowed and slightly blurred; the energy is the subject.
- Fixes for teardown issues: each flavour gets its own visual cue (colour chip + flavour tag), so identical can art never forces guests to read titles.
- Illustrations (SVG stand-ins in `/public/assets`): flat orange + stone, 2px line, no gradients beyond one radial glow.

### 3.5 Shape, motion, layout

- **Radius:** 6 / 12 / 18 px plus pills. Tickets and plates use 6 px. Brackets have soft 0.18em corners, so they feel like stencil paint, not CSS.
- **Motion:** one curve everywhere, `cubic-bezier(.23, 1, .32, 1)`, hovers at 0.3–0.35 s. Live dots pulse. Nothing bounces. Respect `prefers-reduced-motion`.
- **Texture:** the industrial grid (`.industrial-grid`) is the only background pattern.
- **Layout:** big type left, telemetry right. Dense where staff work, airy where guests browse.

---

## 4. Surface-by-surface application

| Surface | Default rung | Character |
|---|---|---|
| Website `/` | R1–R2 | Loud, photographic, Hinglish hero, live crowd telemetry |
| Guest app `/app` | R2–R3 (R4 on Bill) | Venue in your pocket. Stencil tiles, fast, a cheeky line per screen |
| Staff ops `/ops` | R3 | Dense, mono, colour = status. Zero jokes on the floor at 11 pm |
| Brand book `/brand` | R2 | This document, rendered live |
| Pitch `/pitch` | R5 with R1 headlines | Board-room numbers, brand-voice titles |
| Mobile (Expo) | same as `/app` | Native parity with the PWA |

---

## 5. Sources

- In-venue teardown PDF in this repo (Cyber Hub, Table T-24, 4–8 Dec 2026)
- BestMediaInfo: *Dissecting the SOCIAL DNA: From #पानी to hyperlocalisation…* (Sep 2024)
- Storyboard18: *Of Buzz and Business: Decoding Impresario's marketing…* and *Divya Aggarwal on going hyperlocal and catering to GenZ* (Feb 2024)
- Adgully: *How SOCIAL's moment marketing initiatives…* (Aug 2023)
- afaqs: *Tacos, salsa & shots: Why SOCIAL chose July to throw a Mexican party* (Jul 2026)
- Social Samosa: *SOCIAL digital media strategy amidst pandemic* (Sep 2020)
- Passionate in Marketing: *SOCIAL launches the SOCIAL Club…* (Oct 2024)
- Outlook Traveller / The Wild City / The News Minute coverage of the 2014 Hauz Khas launch and the café-coworking model
