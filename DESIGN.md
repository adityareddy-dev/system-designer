# System Designer

**Build the system. Survive the day. See why it held.**

System Designer is a free, open-source browser game where you design real systems, from a URL shortener to a bank ledger to a concert ticket drop, then fast-forward through a traffic day full of viral spikes, outages and retry storms. Every request flows through your design where you can watch it, and a plain-words debrief shows what held, what broke, what it cost per month, and why.

Static site at https://systemdesigner.io (GitHub Pages, custom domain). The hosted site needs a free sign-in with Google or GitHub (a small service at https://api.systemdesigner.io, see API.md) before any play; the readable pages stay public. Progress is kept on every device and leaderboards are added. Copies run anywhere else (forks, localhost, file serves) play with no account: that is the open source promise. `?preview=hosted` shows the hosted behaviour on any address with a stand-in sign-in.

The name matches its home, https://systemdesigner.io (Adi bought the domain on Nov 3, 2026). The *hot path*, the route most requests take through a system, is literal in the game: the busiest wires carry the biggest crowds.

---

## 1. Who it is for

| Player | What they get |
|---|---|
| Never heard of a load balancer | The 3-minute intro and the Learn track, in plain words, with live demos |
| Student or bootcamp grad | Easy problems that teach the building blocks one at a time |
| Interview candidate | The clarify, numbers, draw, failure, cost habit on 86 problems with editorials |
| Junior or senior engineer | Hard problems with real failure modes, real cost lines, and trade-offs to argue about |
| Product person, curious non-engineer | Sandbox and Learn: see why "just add servers" is not the whole answer |
| Friends | Daily challenge, personal bests, "beat my design" links and result cards |

---

## 2. Core loop

Every Practice and Challenge problem runs the same five steps. They are the interview habit, made into a game.

1. **Clarify** (30 s). Read the brief and requirements card. Tap 2 to 4 questions to reveal hidden facts ("Can a link change after it is made?" "No."). Each answer changes what a good design looks like.
2. **Numbers** (30 to 60 s). Estimate one to three figures on a log slider (peak reads per second, storage per year, bandwidth). Within 2 times of the worked answer counts as a good guess. Then the worked numbers are shown with the arithmetic.
3. **Draw** (build phase, untimed). Drag elements from the toolbar, connect them, tune knobs in the inspector. A live cost meter and a live "will it hold at peak?" check update as you build. Validation shows plain warnings ("Payments never reach a payment processor").
4. **Traffic day** (about 2.5 minutes at 1x). Press Start. The simulated clock runs 00:00 to 24:00 with the problem's daily traffic curve and its scheduled events. Requests stream along the wires, load bars fill, and overloaded parts rattle and throw off the requests they refuse. Pause, change speed, and (in Practice only) adjust knobs during the day. Adding or removing elements is build-phase only.
5. **Debrief**. Score out of 1,000, stars, the four SLO cards, a timeline, the story of each event, the trade-offs you made, and one thing to try next. Then retry, read hints, open the editorial, share, or go to the next problem.

Loop length: a first attempt takes 5 to 8 minutes; a retry about 3.

---

## 3. Sections

### 3.1 Learn

41 lessons, one concept each. The original 24 take 2 to 4 minutes and use the real engine in a small embedded canvas. The 17 lessons in Go deeper and Lead the design take 5 to 8 minutes. They use worked examples where the engine cannot honestly show the mechanism, plus numbers, three reasoning quizzes, two written defenses and a transfer case.

Lesson shape: **hook** (one real situation) → **see it** (a running mini-system that breaks) → **try it** (one change with a clear goal, such as "get the database under 70 percent busy") → **numbers** (two or three real-world approximations) → **one quiz question** → **takeaway** (one sentence).

All lessons are open; the suggested path is shown as tracks.

| Track | Lessons (id: title) |
|---|---|
| Start | `intro`: Your first system (the 3-minute onboarding) · `requests-and-latency`: What a request is, and p50 versus p99 · `back-of-envelope`: Numbers you can do in your head |
| Scale the front | `load-balancing`: Spreading load · `caching`: Remembering answers · `cdn`: Copies near users · `autoscaling`: Adding servers, and why it is late |
| Scale the data | `replication-lag`: Copies are a little behind · `sharding`: Splitting data · `hot-keys`: When one item is popular · `search-indexing`: Search is a copy · `storage-tiers`: Hot, warm, cold and archive |
| Work later | `queues-backpressure`: Waiting instead of breaking · `fanout`: One post, millions of feeds · `realtime-connections`: Live sockets and presence |
| Stay correct | `consistency`: Which copy is the truth · `idempotency-retries`: Exactly once, on purpose |
| Stay up | `rate-limiting`: Saying "slow down" politely · `circuit-breakers`: Timeouts and failing fast · `multi-region`: Surviving a region · `observability`: Seeing problems early |
| Business | `cost`: Where the money goes · `security-compliance`: Proof built in · `ai-serving`: GPUs, tokens and fallbacks |
| Go deeper | `consistent-hashing`: Consistent hashing and moving data · `copies-quorums`: Copies and quorums · `leader-consensus`: Agreeing on one leader · `consistency-models`: What consistent really means · `storage-engine`: Inside a storage engine · `work-across-services`: Work across services · `ordering-time`: Ordering and time · `device-sync`: Syncing across devices · `privacy-design`: Privacy by design · `metrics-systems`: How metrics systems work · `logs-traces`: Logs and traces · `slos-error-budgets`: SLOs and error budgets · `multi-tenancy`: Many customers on one system |
| Lead the design | `lead-interview`: How to lead a design interview · `simplest-design`: The simplest thing that works · `running-migrations`: Changing a running system · `team-boundaries`: Designs that other teams must live with |

The lesson ids (except `intro`) are also the **concept ids** used to tag problems. `content/problems/concept-links.js` adds relevant deeper lessons to existing problem tags without changing their saved ids or scoring.

### 3.2 Practice

The problem bank. 86 problems across 15 groups (section 5).

**List screen.** Filter chips: difficulty (Easy, Medium, Hard), group (industry), concept (multi-select), status (new, tried, solved). A search box matches titles, comparisons and concepts. Cards show title, the plain comparison ("a video service like Netflix"), difficulty, concept tags, best stars and best score. Default sort: suggested order (Easy first within each group, groups in the order of section 5).

**Problem screen.** The five steps of the core loop. Requirements card always visible (collapsible on phones): users, peak requests per second and mix, latency target (p99), availability target, data safety, budget per month, regions, compliance.

**New twist.** After a day, the debrief offers a calibrated quieter workload with a tighter cost ceiling. The original design must change to fit the new budget while preserving the same data and recovery promises. Before repairs on a failed twist, the player commits a changed tradeoff and an experiment that separates two explanations. It is practice only: traffic bests are unchanged, and an independent checked pass adds mastery credit.

**Hints.** Three tiers per problem, revealed one at a time: a nudge, the concept and element to consider, then a near-solution. Hints are free; the debrief and progress record how many were used.

**Editorial.** One to three strong reference designs with the reasoning, worked numbers, cost per month, and the trade-offs between them. Unlocked after one finished traffic day. If the player has not passed yet, a confirm says it contains spoilers. Each reference design can be loaded onto the canvas and run.

**Progress.** Saved locally: attempts, best score, stars, hints used, solved date, last design (auto-saved draft per problem). When signed in, local and server progress merge: union of solved problems and lessons, best score per problem, union of played days for the streak.

### 3.3 Challenge

**Daily challenge.** A new seeded scenario every local day. The date string (YYYY-MM-DD) seeds the choice of problem (a seeded shuffle of all problems flagged daily, so no repeat until the bank is exhausted) and a variant: event times shift by up to 60 minutes, magnitudes by up to 25 percent, and one extra event from the problem's pool. Everyone playing the same date gets the same scenario. No editing during the traffic day in Challenge: it is a pure design test.

**Personal bests.** Best score per day and per problem, a day streak, and a small history chart.

**Beat my design.** After any finished day, Share makes a link that encodes the problem, the seed, the full architecture and the score in the URL fragment (the link itself needs no server). Opening it shows the friend's score as the target and, on request, their design as a faint ghost overlay. When the friend finishes, the game replays the sender's design with the same seed and marks the sender's score "verified" if it matches.

**Leaderboards (optional sign-in).** Signed-in players get a leaderboard per daily challenge and per practice problem: top 50 plus your own rank, best score per player. The server never trusts a score from the browser: it decodes the same payload a "beat my design" link carries, rebuilds the scenario (base problem or that day's variant) and replays the day with the same deterministic engine, then stores its own score as verified. Changes made during a practice day are not replayed. The display name also goes on share links and result cards. Signing in is never a wall: a quiet button in the top bar, and at most one gentle nudge, once ever, after a finished day.

**Result card.** A 1200 by 630 image: title, date, score dial and stars, the four SLO chips, a thumbnail of the architecture, and the link. Uses the system share sheet where available, else downloads.

### 3.4 Sandbox

Every element, no budget, no game over, no score. Traffic panel with a log-scale slider per request type (1 to 10 million requests per second), a curve picker, region shares, and an event deck that fires any event on demand. Live meters only: success rate, p99, cost per month, busiest element. Five local save slots and share links.

---

## 4. Controls

| Action | Mouse and keyboard | Touch |
|---|---|---|
| Place | Drag from toolbar onto canvas, or click item then click canvas | Tap item, then tap canvas (ghost follows the finger) |
| Connect | Drag from a node's port ring to another node | Tap a node, drag from its port ring; or tap node A, tap "Connect", tap node B |
| Select | Click node | Tap node |
| Inspector | Opens on select (right panel) | Bottom sheet |
| Move | Drag node | Long-press then drag |
| Delete | Delete or Backspace; context menu | Long-press menu |
| Duplicate | Ctrl+D | Long-press menu |
| Pan | Drag empty canvas, or Space+drag | One-finger drag on empty canvas |
| Zoom | Wheel or Ctrl+wheel (toward cursor) | Pinch |
| Fit view | F | Double-tap empty canvas |
| Search toolbar | / | Search field at the top of the drawer |
| Undo, redo | Ctrl+Z, Ctrl+Shift+Z (or Ctrl+Y) | Undo in the top bar, Redo in the tools list beside it |
| Start or pause the day | Enter to start, Space to pause | Big play button |
| Speed | 1 to 7 select 0, 0.25, 0.5, 1, 2, 4, 8 times | Speed pill |
| Hint | H | Hint button |
| Mute | M | Settings |
| Cancel | Esc | Tap empty canvas |

Every control has a visible button; keyboard shortcuts are accelerators only. The toolbar and inspector are fully keyboard navigable with visible focus rings.

---

## 5. Problem bank (as built)

86 problems across 15 groups, written to `content/data` by `tools/gen-content.mjs` from `content/problems/*.js`. "Events" are the scheduled signature events. Every problem also has a "new twist" replay (`content/problems/twists.js`, made by `tools/gen-twists.mjs`): its events move and one more is added, the reference design still passes it, and the day is practice only.

### core: Core building blocks

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| url-shortener | URL shortener | Easy | a link shortener like Bitly | caching, back-of-envelope | viral-spike, cache-stampede |
| rate-limiter-service | Rate limiter for a public API | Medium | the limits on a public API like GitHub's | rate-limiting, hot-keys | bot-scraping, retry-storm |
| search-autocomplete | Search autocomplete | Medium | suggestions as you type, like Google | caching, search-indexing | viral-spike, hot-key |
| notification-service | Notification service | Medium | the service that sends every push, email and text | queues-backpressure, idempotency-retries | third-party-rate-limit, duplicate-delivery, dependency-outage |
| login-sso | Login and single sign-on | Medium | the "Sign in with" button used by many apps | rate-limiting, security-compliance | bot-scraping, retry-storm |
| job-scheduler | Scheduled job service | Hard | a cron-as-a-service product | queues-backpressure, idempotency-retries | flash-crowd, duplicate-delivery |
| object-storage | Object storage service | Hard | a cloud file store like Amazon S3 | storage-tiers, sharding | viral-spike, zone-outage, cost-blowout |
| multi-region-identity | Multi-region identity and tokens | Hard | a global identity and token service like Apple ID, Auth0 or Okta | security-compliance, multi-region, rate-limiting, caching, consistency-models | ddos-attack, key-leak, region-outage |

### media: Media and streaming

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| photo-sharing | Photo sharing | Easy | a photo app like Instagram | cdn, storage-tiers | viral-spike, cache-stampede |
| podcast-hosting | Podcast hosting | Easy | a podcast host | cdn, cost | flash-crowd, cost-blowout |
| news-site | News site | Easy | a news site like the BBC or CNN | caching, cdn | flash-crowd, cache-stampede |
| music-streaming | Music streaming | Medium | a music service like Spotify | cdn, caching, search-indexing | hot-key, region-outage |
| video-on-demand | Video streaming | Medium | a video service like Netflix | cdn, cost, storage-tiers | flash-crowd, cache-stampede, cost-blowout |
| short-video-feed | Short-video feed | Medium | a short-video app like TikTok | cdn, caching, hot-keys | viral-spike, hot-key, slow-dependency |
| video-upload-pipeline | Video upload pipeline | Hard | uploads on a site like YouTube | queues-backpressure, idempotency-retries | viral-spike, poison-message, dependency-outage |
| live-streaming | Live streaming | Hard | a live platform like Twitch | cdn, realtime-connections, fanout | thundering-herd, flash-crowd, region-outage |

### social: Social and messaging

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| comments-and-likes | Comments and likes | Easy | the like counter under a post | hot-keys, caching | viral-spike, hot-key |
| chat-app | One-to-one chat | Medium | a chat app like WhatsApp | realtime-connections, idempotency-retries | thundering-herd, zone-outage, duplicate-delivery |
| stories | Disappearing stories | Medium | 24-hour stories | storage-tiers, cdn | viral-spike, cost-blowout |
| social-feed | Social feed | Hard | a home timeline like X or Facebook | fanout, caching, hot-keys | celebrity-fanout, hot-key, cache-stampede |
| group-chat-presence | Group chat and presence | Hard | team chat like Slack or Discord | realtime-connections, fanout, consistency | thundering-herd, celebrity-fanout, network-partition |

### fintech: Finance and payments

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| invoicing-billing | Invoicing and billing | Easy | an invoicing tool like QuickBooks | queues-backpressure, idempotency-retries | duplicate-delivery, deadline-surge, third-party-rate-limit |
| payroll-run | Payroll run | Easy | a payroll service like Gusto | idempotency-retries, queues-backpressure | deadline-surge, third-party-rate-limit, duplicate-delivery |
| payments-checkout | Checkout payments | Medium | a checkout like Stripe Checkout | idempotency-retries, circuit-breakers | duplicate-delivery, slow-dependency, dependency-outage |
| digital-wallet | Peer-to-peer wallet | Medium | a wallet app like Venmo | consistency, idempotency-retries, security-compliance | duplicate-delivery, compliance-audit, db-failover |
| insurance-claims | Insurance claims | Medium | filing a car insurance claim online | queues-backpressure, security-compliance | deadline-surge, dependency-outage, compliance-audit |
| bnpl-credit | Buy now, pay later | Medium | a pay-in-installments service like Klarna | circuit-breakers, queues-backpressure, idempotency-retries | third-party-rate-limit, compliance-audit, retry-storm |
| bank-ledger | Bank ledger | Hard | the core ledger of a bank | consistency, security-compliance, multi-region | db-failover, data-corruption, region-outage, compliance-audit |
| stock-order-matching | Stock order matching | Hard | an exchange like Nasdaq | consistency, queues-backpressure | flash-crowd, zone-outage, network-partition |
| fraud-detection | Real-time fraud detection | Hard | card fraud checks at a bank | ai-serving, circuit-breakers | bad-deploy, slow-dependency, viral-spike |
| crypto-exchange | Crypto exchange | Hard | a crypto exchange like Coinbase | rate-limiting, consistency, security-compliance | ddos-attack, flash-crowd, key-leak |

### health: Healthcare

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| appointment-booking | Clinic appointment booking | Easy | booking a doctor's visit online | consistency, queues-backpressure | flash-crowd, third-party-rate-limit |
| lab-results | Lab results portal | Easy | a patient portal that shows blood test results | caching, queues-backpressure, idempotency-retries | duplicate-delivery, flash-crowd |
| health-records | Patient health records | Medium | a hospital's electronic records | security-compliance, multi-region | key-leak, compliance-audit, region-outage |
| telehealth-video | Telehealth video visits | Medium | a video doctor visit | realtime-connections, multi-region | thundering-herd, zone-outage, dependency-outage |
| pharmacy-stock | Pharmacy stock and refills | Medium | a pharmacy chain's stock and refill system | replication-lag, search-indexing | noisy-neighbor, replication-lag, hot-key |
| vaccine-signup-surge | Vaccine sign-up surge | Hard | a county vaccine sign-up site | rate-limiting, queues-backpressure | flash-crowd, bot-scraping, db-failover |
| wearable-health | Health readings from a wearable | Hard | private health summaries from a wrist device | privacy-design, device-sync, storage-engine, ordering-time, slos-error-budgets | retry-storm, zone-outage, thundering-herd |

### civic: Government and education

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| benefits-portal | Benefits application portal | Easy | a state benefits site | queues-backpressure, security-compliance | compliance-audit, deadline-surge |
| course-enrollment-day | Course enrollment day | Medium | a university's registration day | hot-keys, rate-limiting | flash-crowd, hot-key, retry-storm |
| online-exam | Online exam | Medium | a timed online exam for 200,000 students | realtime-connections, multi-region | thundering-herd, cert-expiry, zone-outage |
| tax-deadline-surge | Tax filing deadline | Hard | a national tax filing site | queues-backpressure, autoscaling, security-compliance | compliance-audit, deadline-surge, third-party-rate-limit |

### mobility: Mobility and logistics

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| package-tracking | Package tracking | Easy | parcel tracking like UPS | caching, queues-backpressure | dependency-outage, viral-spike |
| fleet-telemetry | Fleet telemetry | Medium | trucks reporting every few seconds | queues-backpressure, storage-tiers, observability | thundering-herd, cardinality-explosion, disk-full |
| food-delivery | Food delivery | Medium | an app like DoorDash | realtime-connections, idempotency-retries, circuit-breakers | viral-spike, slow-dependency, duplicate-delivery |
| ride-hailing-dispatch | Ride-hailing dispatch | Hard | an app like Uber | realtime-connections, hot-keys, sharding | zone-outage, hot-key, flash-crowd |
| maps-routing | Maps and routing | Hard | a maps app like Google Maps | cdn, caching, multi-region | overseas-launch, viral-spike, cache-stampede |

### travel: Travel and events

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| restaurant-reservations | Restaurant reservations | Easy | a booking site like OpenTable | consistency, caching | flash-crowd, cache-stampede |
| hotel-booking | Hotel booking | Medium | a site like Booking.com | search-indexing, consistency, rate-limiting | bot-scraping, slow-dependency, replication-lag |
| airline-booking | Airline booking | Hard | an airline's booking and seat system | consistency, circuit-breakers, security-compliance | slow-dependency, flash-crowd, third-party-rate-limit |
| concert-ticket-drop | Concert ticket drop | Hard | a ticket sale like Ticketmaster | queues-backpressure, rate-limiting, idempotency-retries | bot-scraping, flash-crowd, retry-storm |

### iot: IoT and devices

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| ev-charging-network | EV charging network | Easy | a public charger network | idempotency-retries, queues-backpressure | dependency-outage, thundering-herd |
| smart-home-hub | Smart home | Medium | lights and locks controlled from a phone | realtime-connections, multi-region, queues-backpressure | thundering-herd, region-outage |
| smart-power-grid | Smart power grid | Medium | a power company reading millions of smart meters | storage-tiers, queues-backpressure, security-compliance | network-partition, thundering-herd, compliance-audit |
| industrial-sensors | Factory sensors | Medium | sensors on a factory floor | storage-tiers, observability | thundering-herd, network-partition |
| firmware-rollout | Firmware rollout | Hard | an over-the-air update for a million smart devices | cdn, rate-limiting | thundering-herd, network-partition |

### ai: AI, ads and search

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| semantic-search | Semantic search | Easy | "search by meaning" on a help center | ai-serving, search-indexing | viral-spike, bad-deploy |
| recommendations | Recommendations | Medium | a "you may also like" row | caching, ai-serving | slow-dependency, cache-stampede, replication-lag |
| ad-serving | Ad serving | Hard | ad auctions on a news site | caching, cost, ai-serving | viral-spike, slow-dependency, cost-blowout, compliance-audit |
| ai-chatbot-serving | AI chatbot serving | Hard | a chat assistant like ChatGPT | ai-serving, cost, rate-limiting | gpu-shortage, third-party-rate-limit, cost-blowout |

### games: Games

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| leaderboards | Leaderboards | Easy | a global high-score table | hot-keys, caching | hot-key, viral-spike |
| matchmaking | Multiplayer matchmaking | Medium | finding a match in an online game | queues-backpressure, multi-region | overseas-launch, flash-crowd, zone-outage |
| game-patch-day | Patch day downloads | Medium | a big game update | cdn, cost | flash-crowd, cost-blowout |
| battle-royale | Battle royale launch | Hard | a 100-player last-one-standing game on launch night | realtime-connections, hot-keys | viral-spike, hot-key |

### productivity: Productivity

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| calendar-invites | Calendar and invites | Easy | a shared calendar | queues-backpressure, idempotency-retries | third-party-rate-limit, duplicate-delivery |
| file-sync | File sync | Medium | a file sync app like Dropbox | storage-tiers, consistency | thundering-herd, hot-key, disk-full |
| collaborative-docs | Collaborative documents | Hard | shared docs like Google Docs | realtime-connections, consistency | thundering-herd, zone-outage, network-partition |
| email-service | Email service | Hard | an email service like Gmail | search-indexing, storage-tiers, queues-backpressure | bot-scraping, disk-full, replication-lag |
| device-notes | Notes that sync across your devices | Hard | a private offline notebook like Standard Notes | device-sync, ordering-time, privacy-design, consistency-models, work-across-services | zone-outage, thundering-herd, retry-storm |

### commerce: Commerce and retail

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| shopping-cart | Shopping cart | Easy | the cart on an online store like Amazon | caching, consistency | flash-crowd, cache-stampede |
| flash-sale-inventory | Flash sale inventory | Medium | a limited-stock sale like a sneaker drop | hot-keys, queues-backpressure | thundering-herd, bot-scraping |
| black-friday-marketplace | Black Friday marketplace | Hard | the biggest sale day of an online marketplace like Amazon | caching, hot-keys, idempotency-retries | flash-crowd, hot-key, duplicate-delivery, dependency-outage |

### telecom: Telecom and messaging

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| otp-sms-delivery | One-time code by text | Easy | the login code text that arrives in seconds | idempotency-retries, rate-limiting | third-party-rate-limit, duplicate-delivery |
| call-routing | Voice and video call setup | Medium | the ringing part of a calling app or phone carrier | realtime-connections, multi-region | flash-crowd, zone-outage |
| bulk-sms-campaigns | Bulk text campaigns | Hard | the platform behind store coupons and delivery alerts, like Twilio or Braze | queues-backpressure, rate-limiting, idempotency-retries | third-party-rate-limit, duplicate-delivery, poison-message |

### devtools: Developer platforms

| id | Title | Diff | Comparison | Concepts | Events |
|---|---|---|---|---|---|
| status-page | Status page | Easy | a public status page | multi-region, cdn | flash-crowd, zone-outage |
| ci-cd-pipeline | CI/CD build system | Medium | build runners like GitHub Actions | queues-backpressure, cost, autoscaling | flash-crowd, poison-message, cost-blowout |
| feature-flag-service | Feature flag service | Medium | a flag service like LaunchDarkly | realtime-connections, cdn | thundering-herd, bad-config-push |
| clickstream-analytics | Clickstream analytics | Medium | the page-view tracking behind a product analytics tool | queues-backpressure, storage-tiers | viral-spike, cardinality-explosion, cost-blowout |
| browser-rum-vitals | Browser RUM and Web Vitals | Medium | a browser telemetry pipeline like OpenTelemetry Browser, Grafana Faro or Datadog RUM | observability, logs-traces, metrics-systems, privacy-design, queues-backpressure | viral-spike, cardinality-explosion |
| observability-platform | Metrics platform | Hard | a metrics store like Mimir | sharding, observability, multi-region | cardinality-explosion, thundering-herd, zone-outage |
| logs-platform | Logs platform | Hard | a label-indexed log service like Loki | logs-traces, consistent-hashing, storage-engine, multi-tenancy, slos-error-budgets | noisy-neighbor, zone-outage, retry-storm |
| tracing-platform | Tracing platform | Hard | a trace store like Tempo | logs-traces, ordering-time, consistent-hashing, storage-engine, slos-error-budgets | zone-outage, thundering-herd, retry-storm |
| tenant-metrics | Metrics for many customers | Hard | a shared metrics service like Mimir | metrics-systems, multi-tenancy, copies-quorums, consistent-hashing, slos-error-budgets | cardinality-explosion, noisy-neighbor, zone-outage |
| edge-cdn-telemetry | Global edge CDN and fault attribution | Hard | an OS-update edge CDN like Apple CDN, Cloudflare or Fastly | cdn, multi-region, logs-traces, observability, slos-error-budgets | flash-crowd, cache-stampede, region-outage |
| edge-routing-control-plane | Global edge routing control plane | Hard | a global traffic steering control plane like Cloudflare, Fastly or AWS Route 53 | multi-region, circuit-breakers, running-migrations, slos-error-budgets, observability | region-outage, bad-config-push, dns-misconfig |

Totals: 19 Easy, 34 Medium, 33 Hard. Every group has at least one Hard problem.

## 6. The traffic day

- The clock runs 00:00 to 24:00 in the problem's home region. One simulation tick is 10 simulated seconds. At 1x, one simulated hour plays in 6 seconds, so a full day takes 144 seconds and the simulation advances exactly one tick per 60 fps frame.
- Speeds: pause, 0.25x, 0.5x, 1x, 2x, 4x, 8x. When an event starts at 1x or faster, the game eases to 1x for 3 seconds and shows the event banner, unless the player turned "auto slow-down" off.
- Load follows the problem's 24-hour curve (evening for consumer apps, office hours for B2B, commute for rides, meals for food, market hours for trading). Events stack on top.
- What the player sees: particles per request type along edges; each node's busy ring (0 to 100 percent and beyond); status glyphs; queue depth bars on queues; a HUD sparkline of success rate and p99 for the last 2 simulated hours; a cost meter in dollars per month; an event banner with the event's icon, name and one plain sentence.
- One visible dot stands for many requests. The legend shows the current scale, always a round number ("1 dot ≈ 500 req/s").

---

## 7. Scoring and the debrief

### 7.1 Score (out of 1,000)

| Part | Points | How |
|---|---|---|
| Reliability | 400 | Share of real user requests that succeeded, versus the availability target. Full points at or above target. One "nine" short scores 200, two nines short scores 0. |
| Latency | 200 | Award 200 when the latency check passes. Otherwise award 200 times the traffic-weighted share of served interactive requests that met their p99 target. |
| Data safety | 200 | Deduct 100 for lost writes under a no-loss requirement or 40 for exceeding a one-minute recovery allowance. Deduct 50 for duplicates, 30 for more than 0.1% stale reads under read-your-writes, and 40 for each failed compliance or data promise. The minimum is zero. |
| Cost | 200 | Start at 200 within budget and fall linearly to zero at twice the budget. Deduct the idle-capacity penalty, with a minimum of zero. |

**Pass** requires meeting availability and budget. The aggregate latency threshold defaults to 90% on Easy and 95% otherwise. Each measured interactive request type must reach 80%. Data safety must reach 150 points before availability scaling. Losses must stay within the recovery allowance, with zero duplicate effects or failed compliance or data promises. A read-your-writes requirement permits up to 0.1% stale reads. When availability misses its target, multiply latency, safety and cost points by the share of requests served.

A passing design earns one star, two at 800 points or three at 920 points. The scoring weights and rubric live in `catalog/world.json`. The calculations live in `sim/score.js`.

### 7.2 Debrief layout (top to bottom)

1. **The stamp and the verdict**, plain words. A passed day is stamped "Held the day" or "Clean sweep". A missed one is stamped with what gave way. The sentence beside it names the numbers.
2. **The day replayed.** The day's traffic draws itself from midnight to midnight under its own sky, with the requests that failed cut out of it in red and a flag at each event. This is the one big moment on the page.
3. **Score dial** (counts up), stars, pass or not, personal best.
4. **Four readings**: Reliability, Latency, Data safety, Cost. Each shows target, actual, points and one line of why. Every number carries ≈ and "approx." where it is an approximation. A reading with nothing to measure gets an empty dashed circle.
5. **What happened**, one card per event: what hit you, what it did to your design (with numbers), what helped, what would have helped, and one real-world sentence. Text comes from the event's templates in `catalog/events.json`.
6. **Trade-offs you made**: one line per element worth discussing, built from the element's `tradeoff` line plus its cost line and peak busy level ("3 read replicas: +$1,350 a month, reads spread out; they can be up to 1 s behind").
7. **One thing to try next**: the single change that would have recovered the most points, chosen by the sim.
8. **Actions**, always in reach at the bottom of the screen: retry, hints, editorial, share, next problem.

---

## 8. The first three minutes

For someone who has never heard of a load balancer. Plain words only; each new word is explained the first time it appears. The intro is the `intro` lesson and starts automatically on first visit (skippable, replayable from Learn).

| Time | What happens on screen | What the player does |
|---|---|---|
| 0:00 | A calm sheet of cream paper. A phone on the left, one server in the middle, one database on the right. Soft dots flow phone to server to database and back. Caption: "Every dot is someone tapping 'open' in your app." | Nothing. Watch for 8 seconds. |
| 0:10 | Morning arrives (clock in the corner speeds up). Dots multiply. The server's bar fills yellow, then red; it rattles and paper scraps of refused requests fly off it. Caption: "One server handles about 1,000 requests a second (approx.). You now have 3,000." | Tap the glowing "+" on the server twice. Now 3 servers. |
| 0:35 | Dots still only go to the first server; the others sit idle. Caption: "Your app knows only one address. A **load balancer** is a receptionist that hands each request to a free server." The Load balancer item pulses in the toolbar. | Drag the load balancer between phone and servers. It snaps in and connects itself. Dots split evenly; all green. A soft chime. |
| 1:15 | The database's bar turns yellow. Caption: "Most people ask for the same few things. A **cache** remembers recent answers, so the database is not asked again." Numbers chip: "cache ≈ 0.5 ms, database ≈ 2 ms (approx.)." | Drag the cache onto the line between servers and database. 90 percent of dots now bounce back from the cache with a small sparkle. The database calms down. |
| 2:05 | Banner: "Viral spike! Traffic is 5 times normal." Bars climb. Caption: "New servers take 2 to 4 minutes to start. Keep some spare room, or let an **autoscaler** add servers for you." | Toggle Autoscale on the servers, or add units. Survive the spike. |
| 2:40 | Mini debrief: "Held. 99.9 percent of requests worked. About $900 a month (approx.). You just did system design." Three stars burst softly. | Pick: "Learn the building blocks" (Learn) or "Try a real problem: URL shortener" (Practice, Easy). |

Rules for the intro: no score pressure, no failure state (if the player waits, the caption repeats and the target item pulses), every caption under 25 words, total under 3 minutes.

---

## 9. Art direction

**Living paper.** Everything is a cut-out card with a black outline and a hard offset shadow, lying on a desk of cream paper. The paper is alive: the light over the desk follows the simulated clock, so the hard shadows swing and stretch with the sun, the desk cools at night and warms at dusk, and a card has weight when you pick it up and put it down. There are no gradients on panels, no blur, no glow and no soft shadows.

Three rules keep it honest:

- **One material.** Cards, buttons, menus, maps, badges and dialogs are all the same paper, ink and hard shadow. Corners are small (6 to 14 px). Only meters and switches have round ends.
- **The day is the picture.** Every problem has its real traffic day, drawn as paper hills under that day's sky with a flag at each event (`ui/shell/day-strip.js` in the game, `tools/site-day.mjs` on the readable pages). The same picture is on the Practice cards, the Clarify step, the run bar, the debrief, the readable pages and the link previews. It is always the engine's own curve, never decoration.
- **One moment per screen.** A page has one thing that moves on its own. The rest moves when the player does something.

### 9.1 Palette tokens

Defined once in `assets/palette.css` (CSS) and `assets/palette.js` (the same values as numbers for PixiJS). The game ships one light theme.

| Token | Value | Use |
|---|---|---|
| --paper | #FFF4E0 | The desk, page background |
| --card | #FFFCF4 | Cards, panels, menus, the play canvas |
| --ink | #141414 | Outlines, hard shadows, main text |
| --tomato | #FF5B3A | Overload, the main call to act |
| --blue | #2D5BFF | Load bars, links in pictures |
| --yellow | #FFC93C | Busy, the current step, warnings |
| --mint | #7FD9A8 | Held, done, recovered |
| --accent | #2850F5 | Links and focus rings on paper |
| --accent-soft | #FFE59A | Selected backgrounds |
| --bg-2 | #F7E7C6 | Quiet bands |
| --border | #D9CFBB | Rules inside a card |
| --text-2, --text-3 | #33312C, #55514A | Secondary text, labels |
| --ok, --warn, --hot, --bad | #17663A, #7A4B00, #A33D0E, #B3261E | Status text and glyphs |

The five learning tracks and the lesson sheets use the grounds `#FFE59A`, `#CFE0FF`, `#FFD9CF`, `#BFEBD3` and `#E2DAF6`. Categories (`--cat-*`) colour the header band of a part's card. Request families (`--req-*`) colour the moving requests.

**The light** (`render/daylight.js`). Shadows of a full-size card are long and to the right at sunrise, short at noon and long to the left at sunset, and the moon carries the same circle back overnight. The desk is mixed between ten hours of paper colour. Cards stay cream at every hour, so ink on a card always has the same contrast. With no day running, everything sits in one plain studio light.

**Colour-blind safety.** Status is always shape plus colour: ok is a check in a circle, busy is a triangle, overloaded is an octagon with an x, down is a slashed circle. Request types are told apart by shape first. A "high contrast" setting draws heavier outlines, turns grey text to ink and keeps the studio light all day.

### 9.2 Typography

Both families are served from `assets/fonts`, with no request to another site:

- **Space Grotesk** 700 for titles, tight and large, and 400 to 700 for everything a person reads.
- **Space Mono** 700 for live numbers, with tabular figures.

Titles use sentence case and one colour. Body text is 15 to 18 px. Nothing is set in small capitals.

### 9.3 Parts, wires, panels

- **Parts**: a paper card with the part's name on a category band, a load bar, its status in words and its number. Units show as "×3" on the band. Zoomed out, a card becomes a compact label whose name never drops under 14 px, grows into whatever room its neighbours leave and opens a second line for its number while the day runs. Neighbours always keep a stretch of wire between them. Saved coordinates never change: spreading parts apart belongs to rendering (`paperSpread`).
- **Wires**: one thin smooth ink line with an arrow. A new wire is drawn by a moving pen, then rings once like a plucked string. Links that only watch or control a part are short dashes and never carry requests.
- **Panels**: the parts list on the left, the brief on the right, the run bar along the bottom. Their hard shadows swing with the same light as the cards. On phones (under 720 px wide) the parts list becomes a drawer, the inspector a bottom sheet and the run bar moves to the top. Up to 800 px high (every phone browser with its own bars on screen) a running day gives the canvas more room: Add component is only its plus sign, and the event line sits beside it at the bottom. On screens from 2200 px wide the workbench scales up by 1.35, 1.7 or 2.
- **The run bar** carries the clock, the day strip with a flag for each event ahead, the four readings and the speed. Before the start it says what the rough check found. A mix of more than four request types shows its biggest three in the key, and the brief lists them all. Under 1440 px wide the key gives its room to the readings.

### 9.4 Motion

| Token | Value | Use |
|---|---|---|
| --dur-1 | 120 ms | Hover, press |
| --dur-2 | 160 ms | Toggles, small panels |
| --dur-3 | 240 ms | Page and panel transitions |
| --dur-4 | 600 ms | Score count-up |
| --ease-out | cubic-bezier(0.22, 1, 0.36, 1) | Entrances |
| --ease-in-out | cubic-bezier(0.65, 0, 0.35, 1) | Moves |

- **Weight.** A part that is picked up rises, its shadow opens and it leans into the move. Let go, it drops, bounces once, puffs dust and its shadow snaps shut. A whole design is laid out part by part, left to right.
- **Buttons** press into their own shadow.
- **Overload is felt.** An overloaded part rattles, and each request it refuses flies off as a torn paper scrap that piles up under it. When it recovers it lets out a burst of mint.
- Camera pans with inertia, and zoom eases toward the cursor or pinch centre.
- **Reduced motion** (system setting or toggle): requests become static flow bands whose thickness shows load. The desk still changes colour with the hour and the shadows stay still. No springs, no rattle, no drawing pen.

### 9.5 Requests on the wires

- Each request type has a flat shape with an ink outline in its family colour. No trails and no glow.
- Requests travel at constant screen speed (240 px per second at 1x, scaling with the square root of game speed).
- **One dot means the same thing all day.** The scale is a round number chosen so the busiest wire carries about 18 dots a second at the day's normal peak. A quiet night looks quiet, and a spike looks like a crowd: the busiest wire may triple to 54 a second and spill over both sides of the line before the scale moves. The run bar says what one dot stands for.
- **Cache hit**: the request turns back at the cache. **Completed**: it shrinks into the part. **Failed**: it becomes a scrap. **Attack dropped** by a filter: the x fizzles at the filter.

### 9.6 Icons

All icons are our own SVGs per the briefs in the catalog: 24 by 24 viewBox, 1.75 px round strokes in `currentColor`, an optional duotone fill at 18 percent, no text, no logos or brand marks. They must read at 16 px. Coverage is total: every element, category, event and interface action has an icon before any other module is built.

---

## 10. Audio direction

All sounds are synthesised with Web Audio; there are no audio files. The mood is soft, glassy and musical, never arcade bleeps.

- **Chain**: voices → bus gain → gentle compressor → master gain → output. Master default 60 percent; mute with M; a separate ambient toggle.
- **Unlock** on the first tap or click; no sound before that.
- **Voices**: at most 10 at once; each sound has a 60 ms cooldown; crackle and error sounds are rate-limited to 4 per second in total.

| Name | Recipe | When |
|---|---|---|
| ui.tap | Sine 1,800 Hz gliding to 1,200 Hz, 25 ms | Buttons |
| place | Triangle plus sine an octave up, 140 ms exponential decay, 3 percent pitch drop. Pitch by category on a pentatonic scale (clients C5, edge D5, compute E5, data G4, messaging A4, platform G5, ops A5, ai D5, external E4) so building sounds musical | Element placed |
| connect | Two soft sines a fifth apart, 70 ms apart | Edge made |
| remove | Descending minor third with a short low-passed noise puff | Delete |
| start | Band-passed noise sweep 200 Hz to 3 kHz over 600 ms plus a low sine swell | Day starts |
| event.1 / event.2 / event.3 | Two soft pings / two low 220 Hz pulses / three deep 150 Hz pulses with filtered noise | Event starts, by severity |
| overload | Short noise bursts band-passed at 2 kHz, volume by overload share | Element over 100 percent |
| recover | Soft major-third arpeggio up | Element back to healthy |
| fail.burst | Muted 140 Hz triangle buzz, 120 ms | Large failure spike |
| count | Very soft ticks, at most 20 | Score count-up |
| star | Bell-like C5, E5, G5, one note per star | Stars |
| pass / miss | Bright open chord / two gentle descending notes (never harsh) | Debrief verdict |
| ambient | Two detuned sines (55 and 82.5 Hz) through a low-pass whose cutoff follows total load (200 to 1,200 Hz), very quiet | During the day, if on |

---

## 11. Performance budget

Target: a steady 60 fps on a mid laptop (4 cores, integrated graphics) and smooth play on phones and tablets (60 target, 45 floor).

| Budget per 16.7 ms frame | Limit |
|---|---|
| Simulation | at most 3 ms average, even at 8x (8 ticks per frame) |
| Rendering | at most 7 ms |
| DOM and UI | at most 2 ms |
| Slack | about 4.7 ms |

- **Fixed-step simulation, decoupled from rendering.** The sim advances in fixed 10-second simulated ticks from an accumulator fed by wall time times speed; at most 16 ticks per frame (beyond that the game slows rather than stutters, and `__perf` reports it). Rendering interpolates particle positions in wall time. The sim is deterministic: seeded random numbers only, no `Date.now` or `Math.random`, arrays iterated in id order.
- **No per-tick allocation.** Per-node and per-type values live in typed arrays allocated on graph change. Routing tables are rebuilt only when the graph changes.
- **Pooling.** Requests, paper scraps, dust and labels come from pools created at scene start; nothing is created or destroyed per frame.
- **Request caps**: high 520, medium 260, low 110 moving requests (240 on phones); at most 96 per wire.
- **Rendering**: one PixiJS application; static edge geometry rebuilt only on graph or theme change; request shapes, cards and glyphs pre-baked to textures; requests in a ParticleContainer; a card is redrawn only when something it shows has changed; no runtime filters; off-screen culling; device pixel ratio capped at 2 (1.5 on low).
- **UI throttling**: HUD and inspector numbers update at 4 Hz, charts at 2 Hz, DOM writes batched in one animation frame.
- **Auto quality**: if the rolling frame time is above 20 ms for 2 seconds, step down (fewer moving requests, pixel ratio 1); if below 13 ms for 10 seconds, step back up.
- **Load**: first paint under 1.5 s on a 4G phone; our own JavaScript under 400 KB uncompressed for v1; the catalog JSON (about 210 KB, about 40 KB compressed) loads once.
- **Memory**: JavaScript heap under 150 MB, textures under 64 MB.
- **`window.__perf`** exposes rolling frame time, p95 frame time, sim time and render time per frame in ms, ticks per frame, live particles, fps and the current quality level.

---

## 12. Teaching accuracy

- Every number shown is a sensible real-world approximation, marked with ≈ and an "approx." tooltip that shows the element's note from the catalog.
- Prices are rough 2026 public list prices and are always called rough.
- Each problem's Numbers step shows the arithmetic, the way an interviewer would want it said out loud: rate, size per unit, total per day, total stored, copies.
- When the model simplifies something (for example, the flow model treats traffic as rates rather than individual requests), the Learn lesson says so in one sentence.
- Accuracy beats flash: if an effect would mislead, it is cut.

---

## 13. Originality

The genre (build an architecture, then survive the traffic) is shared with other games. System Designer uses genre-level ideas only. Nobody on the team opens, reads or copies any other game's code, assets, element lists, level lists, text, names or layout. All names, text, icons, sounds, the element catalog, the problem bank and the UI here are original.

## 14. License and credits

MIT license. Published under Aditya Reddy's name. No AI attribution anywhere in the game, code comments, README or commits.
