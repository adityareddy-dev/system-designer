// Edge delivery, browser telemetry, global identity and routing control: source-specific workloads and protocol checkpoints.
// S is a locked request source on the left, N is a part you place.
const S = (ref, type, y, label, knobs) => ({ ref, type, x: -480, y, locked: true, label, ...(knobs ? { knobs } : {}) });
const N = (ref, type, x, y, o = {}) => ({ ref, type, x, y, ...o });
const RETRY = { retries: 2, backoff: 'exponential-jitter' };
const ONE_RETRY = { retries: 1, backoff: 'exponential-jitter' };
const SOURCE_NOTE = 'Sources emit only their assigned request types. The source rates below reproduce the aggregate workload. Protocol guarantees still require the separate design checkpoint.';

export default {
  group: { id: 'devtools', title: 'Developer platforms' },
  problems: [
    {
      id: 'edge-cdn-telemetry', title: 'Global edge CDN and fault attribution', difficulty: 'Hard', daily: false,
      requires: {}, palette: null,
      concepts: ['cdn', 'multi-region', 'logs-traces', 'observability', 'slos-error-budgets'],
      like: 'an OS-update edge CDN like Apple CDN, Cloudflare or Fastly',
      brief: 'You run the download edge for a major OS update. Devices fetch a small signed manifest, then pull the update in 2 MB chunks. Failed installs send small beacons, and on-call engineers watch fault dashboards. On release day the crowd arrives in seconds. Keep origin safe through a cache purge and a region outage, and use telemetry alone to tell a broken device from a bad ISP, a sick edge POP or a failing origin.',
      clarify: [
        { q: 'Can a device install a chunk it fetched from any edge server?', a: 'Yes, after it checks the chunk hash listed in the signed manifest. Every chunk and manifest has a versioned name and never changes, so edges can keep them for a day. To pull a release, you publish a new manifest version and purge the old one.' },
        { q: 'Which faults must the telemetry separate?', a: 'Four fault domains: the device, the ISP or network path, one edge POP, and the origin. Each beacon carries the device model, OS build, network id, POP id, an error class and the trace id the edge returned. Blame a domain only when beacons, edge logs and synthetic probes agree.' },
        { q: 'Can beacons be lost?', a: 'Losing up to a minute of beacons in a regional failure is acceptable. Devices always report failures, sample successes, and cap beacons per device so a crash loop cannot flood intake.' },
        { q: 'What happens to origin when the release goes live?', a: 'Downloads and manifest checks jump to about ten times normal within 30 seconds. Origin storage should only see the misses from one shield layer, never one request per edge server.' }
      ],
      requirements: {
        users: '2 million devices pulling a 750 MB delta update in the first week (approx.)', monthlyUsers: 2000000, peakRps: 2500,
        mix: { stream: 0.72, read: 0.182, telemetry: 0.098 },
        latencyP99Ms: { default: 500, stream: 2000, telemetry: 1500 }, availability: 0.999,
        dataSafety: 'rpo-1m', readYourWrites: false, compliance: [], budgetPerMonth: 200000, storageTb: 0.5,
        userRegions: { us: 0.4, eu: 0.35, apac: 0.25 }, homeRegion: 'us',
        notes: [
          'A chunk is 2 MB and a manifest is about 4 KB. A failure beacon batch carries about 100 readings. Versioned files kept for a day hit the edge about 99% of the time, and the origin shield answers about 80% of the rest (approx.).',
          'The score measures chunk and manifest delivery, beacon intake and dashboard reads. It does not verify chunk hashes, beacon correlation or trace context. Those are checked in the design checkpoint.',
          SOURCE_NOTE
        ]
      },
      traffic: {
        curve: 'global-follow-sun',
        sources: { 'mobile-app': 0.9, 'iot-device': 0.098, 'admin-console': 0.002 },
        sourceTypes: { devices: ['stream', 'read'], beacons: ['telemetry'], oncall: ['read'] }, params: {}
      },
      starter: { nodes: [S('devices', 'mobile-app', -140, 'Updating devices', RETRY), S('beacons', 'iot-device', 0, 'Failure beacons', ONE_RETRY), S('oncall', 'admin-console', 140, 'On-call dashboards', ONE_RETRY)], edges: [] },
      workloadPlan: [
        { sourceRef: 'devices', entryRef: 'geo', peakRps: 2250, mix: { stream: 0.8, read: 0.2 }, role: 'chunk downloads and signed manifest checks' },
        { sourceRef: 'beacons', entryRef: 'lb', peakRps: 245, mix: { telemetry: 1 }, role: 'failure beacon batches' },
        { sourceRef: 'oncall', entryRef: 'qlb', peakRps: 5, mix: { read: 1 }, role: 'fault dashboard queries' }
      ],
      events: [
        { id: 'flash-crowd', at: '10:00', params: { factor: 10, types: ['stream', 'read'] } },
        { id: 'cache-stampede', at: '13:00' },
        { id: 'region-outage', at: '17:00', params: { durationSec: 3600 } }
      ],
      eventPool: ['dns-misconfig', 'retry-storm', 'cost-blowout'],
      numbers: [
        { label: 'Chunk egress at peak', value: 3.6, unit: 'GB/s', how: '2,500 requests/s × 0.72 = 1,800 chunks/s. 1,800 × 2 MB = 3,600 MB/s, about 3.6 GB/s or 29 Gbps (approx.).', ask: true },
        { label: 'Chunk reads reaching origin storage', value: 3.6, unit: 'reads/s', how: '1,800 chunks/s × (1 − 0.99 edge hits) × (1 − 0.8 shield hits) = 3.6 reads/s (approx.).', ask: true },
        { label: 'Beacon readings at peak', value: 24500, unit: 'readings/s', how: '2,500 × 0.098 = 245 beacon batches/s. 245 × 100 readings = 24,500 readings/s (approx.).', ask: true }
      ],
      hints: [
        'Almost every byte is an immutable chunk. Which parts can answer it without your origin?',
        'Put a shield between the edge and storage, and give beacons their own buffered path into a time-series store. Origin and intake need a second region.',
        'GeoDNS to a CDN with long chunk lifetimes and collapsed misses, an origin shield over object storage, a buffered beacon pipeline, a separate dashboard path, probes, logs and traces, and an active-active standby region.'
      ],
      editorial: {
        summary: 'Chunks and manifests are served from the edge. Misses collapse at an origin shield before they reach object storage. Beacons take a separate path through admission and a stream into a time-series store, and dashboards read that store through their own fleet and cache. Synthetic probes, edge logs and traces give the independent signals needed to place a fault. An active-active standby region keeps origin and intake alive through a regional failure.',
        designs: [{
          name: 'Shielded edge and a separate fault pipeline',
          why: 'Long edge lifetimes are safe because chunks never change and devices verify hashes from the signed manifest. The shield turns a cold edge into one fetch per chunk. Beacon intake never shares capacity with downloads, and dashboard reads never share capacity with intake.',
          graph: {
            nodes: [
              S('devices', 'mobile-app', -140, 'Updating devices', RETRY), S('beacons', 'iot-device', 0, 'Failure beacons', ONE_RETRY), S('oncall', 'admin-console', 140, 'On-call dashboards', ONE_RETRY),
              N('geo', 'geo-dns', -300, -140, { knobs: { ttlSec: 60, mode: 'latency' } }),
              N('cdn', 'cdn', -120, -140, { knobs: { ttlSec: 86400, coalesce: true } }),
              N('shield', 'origin-shield', 60, -140, { knobs: { coalesce: true } }),
              N('objects', 'object-storage', 240, -140, { knobs: { retentionDays: 30 } }),
              N('dr', 'disaster-recovery', 420, -140, { region: 'eu', knobs: { mode: 'active-active' } }),
              N('lb', 'regional-lb', -300, 0, { units: 3, zones: 3 }),
              N('limit', 'rate-limiter', -120, 0, { units: 2, zones: 2, knobs: { limitRps: 100, mode: 'fail-open' } }),
              N('ingest', 'container-cluster', 60, 0, { units: 3, zones: 3, knobs: { ...ONE_RETRY } }),
              N('es', 'event-stream', 240, 0, { units: 3, zones: 3, knobs: { partitions: 24, retentionDays: 1 } }),
              N('sp', 'stream-processor', 420, 0, { units: 2, zones: 2 }),
              N('tsdb', 'timeseries-db', 600, 70, { units: 3, zones: 3, knobs: { retentionDays: 14 } }),
              N('qlb', 'regional-lb', -300, 140, { units: 2, zones: 2 }),
              N('qapi', 'container-cluster', -120, 140, { units: 2, zones: 2 }),
              N('qcache', 'distributed-cache', 60, 140, { units: 2, zones: 2, knobs: { ttlSec: 30, coalesce: true } }),
              N('probe', 'synthetic-probe', -120, -280),
              N('logs', 'logs', 60, -280),
              N('traces', 'traces', 240, -280),
              N('metrics', 'metrics', -120, 280),
              N('alerts', 'alerting', 60, 280),
              N('pager', 'pager', 240, 280),
              N('dash', 'dashboards', 420, 280)
            ],
            edges: [
              ['devices', 'geo'], ['geo', 'cdn'], ['cdn', 'shield'], ['shield', 'objects'],
              ['beacons', 'lb'], ['lb', 'limit'], ['limit', 'ingest'], ['ingest', 'es'], ['es', 'sp'], ['sp', 'tsdb'],
              ['oncall', 'qlb'], ['qlb', 'qapi'], ['qapi', 'qcache'], ['qcache', 'tsdb'], ['qapi', 'tsdb'],
              ['cdn', 'probe'], ['cdn', 'logs'], ['ingest', 'traces'],
              ['ingest', 'metrics'], ['qapi', 'metrics'], ['metrics', 'alerts'], ['alerts', 'pager'], ['metrics', 'dash'],
              ['dr', 'shield'], ['dr', 'objects'], ['dr', 'lb'], ['dr', 'limit'], ['dr', 'ingest'], ['dr', 'es'], ['dr', 'sp'], ['dr', 'tsdb'], ['dr', 'qlb'], ['dr', 'qapi'], ['dr', 'qcache']
            ]
          },
          expect: { score: 0, costPerMonth: 0 }
        }],
        tradeoffs: [
          'A day-long edge lifetime saves origin and egress cost because chunks and manifests have versioned names and never change. Pulling a release means publishing a new manifest version and purging the old one, which sends one wave of misses to the shield.',
          'Collapsing misses at the edge and the shield bounds origin load by distinct chunks, not by crowd size. A purge still sends one wave per chunk, so keep origin headroom for it.',
          'Fault attribution needs independent evidence. Beacons alone blame whatever POP a device used. Probes from many networks and edge logs keyed by the same trace id separate an ISP fault from a POP fault.',
          'Beacon intake has its own admission and stream so a failing release cannot slow downloads, and dashboards read through a separate fleet so an incident rush cannot slow intake.',
          'An active-active standby doubles the origin and intake bill. A cheaper warm standby would leave origin misses failing for about 15 minutes after a region loss.'
        ],
        realWorld: 'At 1,800 chunks/s of 2 MB, the edge carries about 3.6 GB/s, near 29 Gbps. With 99% edge hits and 80% shield hits, origin storage sees about 3.6 chunk reads a second. When a purge empties the edge, collapsed misses and the shield keep origin near one fetch per chunk instead of one per device (approx.).'
      },
      correctness: {
        prompt: 'An edge POP starts serving corrupted chunks while devices on one ISP also time out. How do devices stay safe and how do you place each fault?',
        discussion: 'Devices verify every chunk against the hash in the signed manifest and refetch from another POP or origin when it fails. The beacon carries the POP id, network id, error class and the trace id returned by the edge. Engineers place a fault only when beacons, edge logs and probes agree. A POP that fails probes from many networks is drained. An ISP whose devices fail on healthy POPs is reported to that network. The traffic score does not verify hashes or correlation.',
        fields: [
          { label: 'Chunk hash mismatch', options: ['Discard, refetch elsewhere and report the POP and trace id', 'Install because the edge returned success'], correct: 0, explanation: 'A success code does not prove content integrity. The signed manifest hash decides.' },
          { label: 'One ISP failing on a healthy POP', options: ['Drain the POP', 'Attribute it to the network path and keep the POP serving'], correct: 1, explanation: 'Independent probes and other networks on the same POP show the edge is healthy.' }
        ],
        limits: 'The traffic score does not verify chunk hashes, beacon correlation, probe coverage or trace propagation.'
      }
    },
    {
      id: 'browser-rum-vitals', title: 'Browser RUM and Web Vitals', difficulty: 'Medium', daily: false,
      requires: {}, palette: null,
      concepts: ['observability', 'logs-traces', 'metrics-systems', 'privacy-design', 'queues-backpressure'],
      like: 'a browser telemetry pipeline like OpenTelemetry Browser, Grafana Faro or Datadog RUM',
      brief: 'You run real user monitoring for 2,000 websites. Browsers send Web Vitals such as INP and LCP plus error beacons, and product teams open dashboards built from rollups. A viral page can multiply beacons in minutes, and one raw URL label can explode your series count. Strip personal data at intake and keep dashboards fast.',
      clarify: [
        { q: 'What does a vitals beacon carry?', a: 'One beacon per page view, sent when the page is hidden. It holds INP, LCP and CLS, the page route, the browser family, the country and a session id. It is about 1 KB and counts as one telemetry batch (approx.).' },
        { q: 'Can raw URLs or query strings become labels?', a: 'No. Intake rewrites each URL to a route template such as /product/:id and drops the query string and fragment. Session ids, emails and tokens never become labels, and error messages are scrubbed before storage.' },
        { q: 'How fresh must dashboards be, and can beacons be lost?', a: 'Rollups may lag by up to a minute. Losing up to a minute of beacons in a failure is acceptable. Dashboard queries must stay under a second even while intake is under pressure.' },
        { q: 'Do we keep every beacon?', a: 'Every beacon feeds the rollups. Raw beacons are kept for drill-down only for errors and a 10% sample of healthy page views, for 30 days.' }
      ],
      requirements: {
        users: '250 million page views a day across 2,000 sites (approx.)', monthlyUsers: 100000000, peakRps: 10000,
        mix: { telemetry: 0.7, event: 0.22, read: 0.08 },
        latencyP99Ms: { default: 1000, telemetry: 1500, event: 1500 }, availability: 0.999,
        dataSafety: 'rpo-1m', readYourWrites: false, compliance: [], budgetPerMonth: 40000, storageTb: 2,
        userRegions: { us: 0.45, eu: 0.35, apac: 0.2 }, homeRegion: 'us',
        notes: [
          'A vitals beacon is about 1 KB and an error beacon about 0.5 KB. Dashboards refresh their panels automatically, so teams send about 800 rollup queries a second at peak. Plan rollups for 50 route templates, 3 vitals and 4 browser families per site (approx.).',
          'The score measures beacon intake and dashboard reads. It does not verify URL templating, PII removal or per-site series limits. Those are checked in the design checkpoint.',
          SOURCE_NOTE
        ]
      },
      traffic: {
        curve: 'consumer-evening',
        sources: { 'iot-device': 0.7, 'web-browser': 0.22, 'admin-console': 0.08 },
        sourceTypes: { vitals: ['telemetry'], errors: ['event'], teams: ['read'] }, params: {}
      },
      starter: { nodes: [S('vitals', 'iot-device', -140, 'Vitals beacons', ONE_RETRY), S('errors', 'web-browser', 0, 'Error beacons', ONE_RETRY), S('teams', 'admin-console', 140, 'Product dashboards', ONE_RETRY)], edges: [] },
      workloadPlan: [
        { sourceRef: 'vitals', entryRef: 'lb', peakRps: 7000, mix: { telemetry: 1 }, role: 'Web Vitals beacons' },
        { sourceRef: 'errors', entryRef: 'lb', peakRps: 2200, mix: { event: 1 }, role: 'error beacons' },
        { sourceRef: 'teams', entryRef: 'qlb', peakRps: 800, mix: { read: 1 }, role: 'rollup dashboard queries' }
      ],
      events: [
        { id: 'viral-spike', at: '12:00', params: { factor: 5 } },
        { id: 'cardinality-explosion', at: '15:00' }
      ],
      eventPool: ['retry-storm', 'zone-outage', 'cost-blowout'],
      numbers: [
        { label: 'Beacon intake bandwidth', value: 8.1, unit: 'MB/s', how: '10,000 × 0.7 = 7,000 vitals beacons/s × 1 KB = 7,000 KB/s. 10,000 × 0.22 = 2,200 error beacons/s × 0.5 KB = 1,100 KB/s. Total 8,100 KB/s, about 8.1 MB/s (approx.).', ask: true },
        { label: 'Active series with route templates', value: 1200000, unit: 'series', how: '2,000 sites × 50 routes × 3 vitals × 4 browser families = 1,200,000 series (approx.).', ask: true },
        { label: 'Series if raw URLs become labels', value: 1200000000, unit: 'series', how: '1,200,000 × about 1,000 distinct URLs per route template = 1,200,000,000 series (approx.).', ask: true }
      ],
      hints: [
        'Beacons are many and small, and dashboards are few. Should they share one fleet?',
        'Buffer beacons in a stream before the rollup workers, and give dashboard reads their own path with a cache. Templates and scrubbing happen at intake.',
        'Load balancer, admission limits, an intake fleet that templates URLs and strips personal data, an event stream, rollup workers, a time-series store, and a separate query fleet with a cache.'
      ],
      editorial: {
        summary: 'Beacons enter through admission limits into an intake fleet that rewrites URLs to route templates and strips personal data. A stream absorbs bursts and rollup workers write a time-series store. Dashboards read that store through their own fleet and cache, so a beacon burst never slows a query.',
        designs: [{
          name: 'Buffered intake and a separate query path',
          why: 'The stream turns a viral burst into a short wait for rollups instead of failed beacons. Templates and scrubbing at intake keep tokens out of storage and series bounded. The query path has its own capacity and cache.',
          graph: {
            nodes: [
              S('vitals', 'iot-device', -140, 'Vitals beacons', ONE_RETRY), S('errors', 'web-browser', 0, 'Error beacons', ONE_RETRY), S('teams', 'admin-console', 140, 'Product dashboards', ONE_RETRY),
              N('lb', 'regional-lb', -300, -70, { units: 3, zones: 3 }),
              N('limit', 'rate-limiter', -120, -70, { units: 2, zones: 2, knobs: { limitRps: 100, mode: 'fail-open' } }),
              N('intake', 'container-cluster', 60, -70, { units: 12, zones: 3, knobs: { ...ONE_RETRY } }),
              N('es', 'event-stream', 240, -70, { units: 3, zones: 3, knobs: { partitions: 48, retentionDays: 1 } }),
              N('sp', 'stream-processor', 420, -70, { units: 2, zones: 2 }),
              N('tsdb', 'timeseries-db', 600, 40, { units: 3, zones: 3, knobs: { retentionDays: 30 } }),
              N('qlb', 'regional-lb', -300, 140, { units: 2, zones: 2 }),
              N('qapi', 'container-cluster', -120, 140, { units: 2, zones: 2 }),
              N('qcache', 'distributed-cache', 60, 140, { units: 2, zones: 2, knobs: { ttlSec: 60, coalesce: true } }),
              N('metrics', 'metrics', 60, 280),
              N('alerts', 'alerting', 240, 280),
              N('pager', 'pager', 420, 280),
              N('dash', 'dashboards', 600, 280)
            ],
            edges: [
              ['vitals', 'lb'], ['errors', 'lb'], ['lb', 'limit'], ['limit', 'intake'], ['intake', 'es'], ['es', 'sp'], ['sp', 'tsdb'],
              ['teams', 'qlb'], ['qlb', 'qapi'], ['qapi', 'qcache'], ['qcache', 'tsdb'], ['qapi', 'tsdb'],
              ['intake', 'metrics'], ['qapi', 'metrics'], ['metrics', 'alerts'], ['alerts', 'pager'], ['metrics', 'dash']
            ]
          },
          expect: { score: 0, costPerMonth: 0 }
        }],
        tradeoffs: [
          'Route templates lose the exact URL but keep series bounded. Keep exact URLs only in sampled raw beacons, scrubbed of query strings.',
          'Stripping personal data at intake is cheaper and safer than cleaning it later. Once a token reaches storage, every copy and backup holds it.',
          'A stream adds a minute of rollup lag in a burst but keeps beacons from failing. Dashboards show the rollup watermark so a gap reads as late, not as healthy.',
          'Sampling healthy raw beacons cuts storage cost. Rollups still count every beacon, so percentiles stay accurate.'
        ],
        realWorld: 'At 7,000 vitals beacons and 2,200 error beacons a second, intake carries about 8.1 MB/s. Route templates hold about 1.2 million series. One raw URL label can push that toward 1.2 billion series, which no budget survives (approx.).'
      },
      correctness: {
        prompt: 'A beacon arrives with a session token in its URL while a viral page multiplies traffic. What does intake store, and how do dashboards stay fast?',
        discussion: 'Intake rewrites the URL to a route template, drops the query string and fragment, and scrubs error messages before anything is stored. A per-site series limit rejects new label values beyond the budget and reports it. Beacons go into a stream so a burst becomes rollup lag, and dashboards read through their own fleet and cache. Dashboards show the rollup watermark. The traffic score does not verify templating, scrubbing or series limits.',
        fields: [
          { label: 'URL with a token', options: ['Store the full URL for debugging', 'Store the route template without the query string'], correct: 1, explanation: 'Tokens must never reach storage, and raw URLs create one series per visitor.' },
          { label: 'Viral burst during an incident', options: ['Buffer beacons and keep a separate query path', 'Serve both from one shared fleet'], correct: 0, explanation: 'Separating ingest from queries keeps a burst from slowing dashboards.' }
        ],
        limits: 'The traffic score does not verify URL templating, PII removal, sampling or per-site series limits.'
      }
    },
    {
      id: 'multi-region-identity', title: 'Multi-region identity and tokens', difficulty: 'Hard', daily: false,
      requires: {}, palette: null,
      concepts: ['security-compliance', 'multi-region', 'rate-limiting', 'caching', 'consistency-models'],
      like: 'a global identity and token service like Apple ID, Auth0 or Okta',
      brief: 'You run sign-in and tokens for apps used on every continent. Resource servers check access tokens on almost every request, people sign in and refresh sessions, and security tools revoke compromised sessions. Check tokens near users, make a revocation reach every region within seconds, and keep sign-in working through credential stuffing, a leaked signing key and a region outage.',
      clarify: [
        { q: 'How fast must a revocation take effect everywhere?', a: 'Within about 5 seconds in every region. A revoked session must not keep working until its token expires an hour later.' },
        { q: 'Where are tokens checked?', a: 'Resource servers ask the nearest edge. The edge checks the signature with cached public keys and checks a revocation list that is cached for at most 5 seconds. Misses go to the session store.' },
        { q: 'What happens when a signing key leaks?', a: 'Publish a new key id, stop signing with the old key, and reject tokens it signed once the new key set reaches every edge. Affected users sign in again. Keys live in a key service, never in code.' },
        { q: 'Can a sign-in or a revocation be lost?', a: 'No. An acknowledged revocation or password change must survive a region failure. Sign-in may slow under attack, but real users must still get through.' }
      ],
      requirements: {
        users: '100 million accounts across three continents (approx.)', monthlyUsers: 100000000, peakRps: 20000,
        mix: { read: 0.9, login: 0.08, write: 0.02 },
        latencyP99Ms: { default: 250, login: 1500, write: 600 }, availability: 0.9995,
        dataSafety: 'no-loss', readYourWrites: false, compliance: ['audit-log', 'encryption'], budgetPerMonth: 120000, storageTb: 0.2,
        userRegions: { us: 0.4, eu: 0.3, apac: 0.3 }, homeRegion: 'us',
        notes: [
          'A token check is a small read. A sign-in runs a deliberately slow password hash, which the score counts as ordinary app server work. Each account holds about 2 KB of profile and session state (approx.).',
          'The edge key cache keeps answers for 5 seconds, which bounds how long a revoked token can still pass. The score measures token checks, sign-ins and revocations. It does not verify signatures, key ids or revocation order.',
          SOURCE_NOTE
        ]
      },
      traffic: {
        curve: 'global-follow-sun',
        sources: { 'partner-system': 0.9, 'mobile-app': 0.1 },
        sourceTypes: { services: ['read'], apps: ['login', 'write'] }, params: {}
      },
      starter: { nodes: [S('services', 'partner-system', -140, 'Resource servers', ONE_RETRY), S('apps', 'mobile-app', 140, 'Client apps', RETRY)], edges: [] },
      workloadPlan: [
        { sourceRef: 'services', entryRef: 'edge', peakRps: 18000, mix: { read: 1 }, role: 'access token checks' },
        { sourceRef: 'apps', entryRef: 'waf', peakRps: 2000, mix: { login: 0.8, write: 0.2 }, role: 'sign-ins, refreshes and revocations' }
      ],
      events: [
        { id: 'ddos-attack', at: '09:00', params: { factorOfPeak: 10, types: ['login'], layer: 'app' }, text: {
          name: 'Credential stuffing', description: 'A botnet replays stolen passwords against sign-in at ten times your peak rate for half an hour.',
          debrief: { headline: 'Credential stuffing: {factor} times your peak in junk sign-ins.', hurt: 'Junk sign-ins reached {node} and crowded out {failed} real requests.', fix: 'Filter sign-in at the edge with bot rules, then limit per account and per source before the password hash.' } } },
        { id: 'key-leak', at: '13:00' },
        { id: 'region-outage', at: '18:00', params: { durationSec: 3600 } }
      ],
      eventPool: ['bot-scraping', 'network-partition', 'retry-storm'],
      numbers: [
        { label: 'Token checks at peak', value: 18000, unit: 'reads/s', how: '20,000 requests/s × 0.9 = 18,000 token checks/s (approx.).', ask: true },
        { label: 'Token checks reaching origin with a 5-second edge cache', value: 7740, unit: 'reads/s', how: 'A 5-second lifetime cuts the edge hit rate to about 57%. 18,000 × (1 − 0.57) = 7,740 reads/s (approx.).', ask: true },
        { label: 'Account and session state', value: 200, unit: 'GB', how: '100,000,000 accounts × 2 KB = 200,000,000 KB, about 200 GB before copies (approx.).', ask: true }
      ],
      hints: [
        'Nine in ten requests are token checks. Where can they be answered without crossing an ocean?',
        'Cache public keys and the revocation list at the edge for a few seconds. Filter sign-in before the password hash, keep keys in a managed service and write sessions to a store that survives a region loss.',
        'An edge function and edge key cache for token checks, a firewall and rate limiter in front of sign-in, an app fleet with a key service, secrets manager and audit log, a cache and a consensus database, and an active-active second region.'
      ],
      editorial: {
        summary: 'Token checks run at the edge against cached keys and a revocation list that lives for at most 5 seconds. Misses reach a regional fleet with a cache over a consensus database. Sign-in passes bot rules and per-source limits before the password hash. Signing keys sit in a key service and the secrets manager rotates them without a redeploy. An active-active second region keeps sign-in, revocation and token checks running through a regional failure.',
        designs: [{
          name: 'Edge token checks and a consensus session store',
          why: 'The edge answers most checks close to users. The 5-second lifetime bounds revocation delay. Every acknowledged revocation commits to a quorum of copies, so a region loss does not undo it.',
          graph: {
            nodes: [
              S('services', 'partner-system', -140, 'Resource servers', ONE_RETRY), S('apps', 'mobile-app', 140, 'Client apps', RETRY),
              N('edge', 'edge-fn', -300, -140),
              N('keys', 'cdn', -120, -140, { knobs: { ttlSec: 5, coalesce: true } }),
              N('waf', 'waf', -300, 140),
              N('limit', 'rate-limiter', -120, 140, { units: 2, zones: 2, knobs: { limitRps: 20, mode: 'fail-closed' } }),
              N('lb', 'regional-lb', 60, 0, { units: 3, zones: 3 }),
              N('api', 'container-cluster', 240, 0, { units: 12, zones: 3, knobs: { timeoutMs: 1000, ...ONE_RETRY } }),
              N('secrets', 'secrets-manager', 240, -280),
              N('cache', 'distributed-cache', 420, -140, { units: 3, zones: 3, knobs: { ttlSec: 30 } }),
              N('db', 'distributed-sql', 600, 0, { units: 3, zones: 3 }),
              N('kms', 'kms', 420, 140),
              N('audit', 'audit-log', 600, 140, { knobs: { retentionDays: 395 } }),
              N('dr', 'disaster-recovery', 780, 0, { region: 'eu', knobs: { mode: 'active-active' } }),
              N('metrics', 'metrics', 240, 280),
              N('alerts', 'alerting', 420, 280),
              N('pager', 'pager', 600, 280)
            ],
            edges: [
              ['services', 'edge'], ['edge', 'keys'], ['keys', 'lb'],
              ['apps', 'waf'], ['waf', 'limit'], ['limit', 'lb'],
              ['lb', 'api'], ['api', 'cache'], ['cache', 'db'], ['api', 'db'], ['api', 'kms'], ['api', 'audit'], ['secrets', 'api'],
              ['api', 'metrics'], ['metrics', 'alerts'], ['alerts', 'pager'],
              ['dr', 'limit'], ['dr', 'lb'], ['dr', 'api'], ['dr', 'cache'], ['dr', 'db'], ['dr', 'kms'], ['dr', 'audit']
            ]
          },
          expect: { score: 0, costPerMonth: 0 }
        }],
        tradeoffs: [
          'A 5-second edge lifetime bounds revocation delay but lets about 43% of token checks reach origin. A 60-second lifetime would cut origin load by more than half and stretch the revocation window to a minute.',
          'Fail-closed admission on sign-in protects the password hash fleet during an attack but rejects some real users when the limiter itself fails. Token checks do not pass through it.',
          'A consensus store waits for a quorum on each revocation, adding a few milliseconds. In return no acknowledged revocation is lost when a zone or region fails.',
          'Key ids in every token let verifiers accept a new key before the old one is retired. Without them, rotation forces every session to sign in again at once.',
          'Running a second region active-active doubles the bill. A warm standby would cut cost but leave sign-in down for about 15 minutes.'
        ],
        realWorld: 'At 18,000 token checks a second, a 5-second edge cache answers about 57% and sends about 7,740 a second to origin. A 60-second cache would answer about 82% and send about 3,240, at the cost of a minute-long revocation window (approx.).'
      },
      correctness: {
        prompt: 'A signing key leaks during a credential stuffing attack, then a region fails. Which tokens are accepted, and how is each revocation kept?',
        discussion: 'Every token carries a key id. On a leak, publish a new key id, stop signing with the old key and reject its tokens once the new key set reaches every edge. Revocations commit to a quorum before acknowledgement and the edge revocation list lives at most 5 seconds. Sign-in passes bot rules and per-account and per-source limits before the password hash. The traffic score does not verify signatures, key ids or revocation delay.',
        fields: [
          { label: 'Leaked signing key', options: ['Keep both keys until the next scheduled rotation', 'Publish a new key id and reject tokens from the old key'], correct: 1, explanation: 'A leaked key lets attackers mint tokens. Retire it on a short, explicit schedule.' },
          { label: 'Revocation during a region failure', options: ['Acknowledge after a quorum commit', 'Acknowledge from a local cache and replicate later'], correct: 0, explanation: 'An acknowledged revocation must survive the loss of its region.' }
        ],
        limits: 'The traffic score does not verify token signatures, key rotation order, revocation delay or lockout policy.'
      }
    },
    {
      id: 'edge-routing-control-plane', title: 'Global edge routing control plane', difficulty: 'Hard', daily: false,
      requires: {}, palette: null,
      concepts: ['multi-region', 'circuit-breakers', 'running-migrations', 'slos-error-budgets', 'observability'],
      like: 'a global traffic steering control plane like Cloudflare, Fastly or AWS Route 53',
      brief: 'You run the control plane that tells 300 edge POPs where to send traffic. Edge servers poll routing tables and health maps, probes report POP health every second, and operators push routing changes. Drain a failing POP within a minute, survive a region outage, and contain a bad config push or a DNS mistake with a canary and automatic rollback before it reaches every POP.',
      clarify: [
        { q: 'What happens if a POP cannot reach the control plane?', a: 'It keeps serving with the last good routing table it holds. The control plane can be down for minutes without dropping traffic, but changes and drains stop until it returns.' },
        { q: 'How is a routing change rolled out?', a: 'Each change gets a version. It is validated, then published to about 10% of POPs as a canary. If error rates rise, the control plane rolls back to the last good version automatically. Otherwise it widens the rollout.' },
        { q: 'When is a POP drained?', a: 'When probes from at least three independent networks agree it is failing for 30 seconds. No more than a set share of global traffic moves in one step, so neighbors are not overloaded (approx.).' },
        { q: 'Can a routing change or a probe report be lost?', a: 'A routing change, never. It must survive a region failure and keep its version order. Probe reports refresh every second, so losing up to a minute of them in a regional failure is acceptable.' }
      ],
      requirements: {
        users: '300 POPs with about 80,000 edge servers (approx.)', monthlyUsers: 80000, peakRps: 20000,
        mix: { read: 0.8, telemetry: 0.195, write: 0.005 },
        latencyP99Ms: { default: 300, telemetry: 1000, write: 1000 }, availability: 0.9995,
        dataSafety: 'rpo-1m', readYourWrites: false, compliance: [], budgetPerMonth: 60000, storageTb: 0.5,
        userRegions: { us: 0.35, eu: 0.3, apac: 0.25, latam: 0.1 }, homeRegion: 'us',
        notes: [
          'Each edge server polls every 5 seconds. Each POP is probed from 13 networks once a second. Operators and steering jobs push about 100 changes a second at peak (approx.).',
          'POPs keep the last good table when the control plane is unreachable. The score measures polls, probe reports and changes. It does not verify version order, canary analysis or drain decisions.',
          'The score allows up to a minute of lost writes because probe reports are replaceable. Routing changes use synchronous copies, and their no-loss promise is part of the design checkpoint.',
          SOURCE_NOTE
        ]
      },
      traffic: {
        curve: 'global-follow-sun',
        sources: { 'partner-system': 0.8, 'iot-device': 0.195, 'admin-console': 0.005 },
        sourceTypes: { pops: ['read'], probes: ['telemetry'], ops: ['write'] }, params: {}
      },
      starter: { nodes: [S('pops', 'partner-system', -140, 'Edge POP agents', RETRY), S('probes', 'iot-device', 0, 'Health probes', ONE_RETRY), S('ops', 'admin-console', 140, 'Operators', ONE_RETRY)], edges: [] },
      workloadPlan: [
        { sourceRef: 'pops', entryRef: 'geo', peakRps: 16000, mix: { read: 1 }, role: 'routing table and health map polls' },
        { sourceRef: 'probes', entryRef: 'geo', peakRps: 3900, mix: { telemetry: 1 }, role: 'POP health reports' },
        { sourceRef: 'ops', entryRef: 'geo', peakRps: 100, mix: { write: 1 }, role: 'routing changes' }
      ],
      events: [
        { id: 'region-outage', at: '09:00', params: { durationSec: 3600 } },
        { id: 'bad-config-push', at: '13:00' },
        { id: 'dns-misconfig', at: '18:00' }
      ],
      eventPool: ['retry-storm', 'zone-outage', 'thundering-herd'],
      numbers: [
        { label: 'Routing table polls', value: 16000, unit: 'reads/s', how: '80,000 edge servers ÷ 5 seconds = 16,000 polls/s (approx.).', ask: true },
        { label: 'Probe reports', value: 3900, unit: 'reports/s', how: '300 POPs × 13 networks × 1 report/s = 3,900 reports/s (approx.).', ask: true },
        { label: 'POPs in a 10% canary', value: 30, unit: 'POPs', how: '300 POPs × 0.1 = 30 POPs see a change first (approx.).', ask: true }
      ],
      hints: [
        'POPs keep their last good table. What must stay up for traffic to keep flowing, and what may pause?',
        'Serve polls from a cache over a replicated config store, stream probe reports into a time-series store, and roll changes out through a staged config service with a kill switch. Lower DNS lifetimes before changing records.',
        'GeoDNS with a 30-second lifetime, a load balancer, an API fleet behind a config service and flags, a cache over a synchronously replicated document store, a probe stream into a time-series store, synthetic probes, and an active-active second region.'
      ],
      editorial: {
        summary: 'Polls are served from a short-lived cache over a synchronously replicated config store. Probe reports flow through a stream into a time-series store where drain decisions are made. Every change goes through a staged config service that publishes to a canary first and keeps the last good version, with a kill switch for instant rollback. A 30-second DNS lifetime bounds a DNS mistake, and an active-active second region keeps the control plane up through a regional failure.',
        designs: [{
          name: 'Staged changes and a replicated config store',
          why: 'POPs keep their last good table, so the control plane protects change safety more than raw uptime. The staged config service limits a bad push to a canary slice. Synchronous replication keeps every acknowledged change across a region loss.',
          graph: {
            nodes: [
              S('pops', 'partner-system', -140, 'Edge POP agents', RETRY), S('probes', 'iot-device', 0, 'Health probes', ONE_RETRY), S('ops', 'admin-console', 140, 'Operators', ONE_RETRY),
              N('geo', 'geo-dns', -300, 0, { knobs: { ttlSec: 30, mode: 'failover' } }),
              N('probe', 'synthetic-probe', -120, -140),
              N('lb', 'regional-lb', -120, 0, { units: 3, zones: 3 }),
              N('api', 'container-cluster', 60, 0, { units: 12, zones: 3, knobs: { timeoutMs: 1000, ...ONE_RETRY } }),
              N('cfg', 'config-service', 60, -280),
              N('ff', 'feature-flags', 240, -280),
              N('cache', 'distributed-cache', 240, -140, { units: 3, zones: 3, knobs: { ttlSec: 5, coalesce: true } }),
              N('db', 'document-db', 420, -140, { units: 3, zones: 3, knobs: { replication: 'sync' } }),
              N('dr', 'disaster-recovery', 600, -140, { region: 'eu', knobs: { mode: 'active-active' } }),
              N('es', 'event-stream', 240, 140, { units: 3, zones: 3, knobs: { partitions: 24, retentionDays: 1 } }),
              N('sp', 'stream-processor', 420, 140, { units: 2, zones: 2 }),
              N('tsdb', 'timeseries-db', 600, 140, { units: 3, zones: 3, knobs: { retentionDays: 7 } }),
              N('traces', 'traces', -120, 280),
              N('metrics', 'metrics', 60, 280),
              N('alerts', 'alerting', 240, 280),
              N('pager', 'pager', 420, 280),
              N('dash', 'dashboards', 600, 280)
            ],
            edges: [
              ['pops', 'geo'], ['probes', 'geo'], ['ops', 'geo'], ['geo', 'lb'], ['lb', 'api'],
              ['api', 'cache'], ['cache', 'db'], ['api', 'db'], ['api', 'es'], ['es', 'sp'], ['sp', 'tsdb'],
              ['cfg', 'api'], ['ff', 'api'], ['lb', 'probe'], ['api', 'traces'],
              ['api', 'metrics'], ['metrics', 'alerts'], ['alerts', 'pager'], ['metrics', 'dash'],
              ['dr', 'lb'], ['dr', 'api'], ['dr', 'cache'], ['dr', 'db'], ['dr', 'es'], ['dr', 'sp'], ['dr', 'tsdb']
            ]
          },
          expect: { score: 0, costPerMonth: 0 }
        }],
        tradeoffs: [
          'A canary on 10% of POPs slows every change by minutes. In return a bad push hurts a tenth of the edge instead of all of it.',
          'A 5-second cache keeps polls off the store but delays a drain by up to 5 seconds. Drains that must land faster can bypass the cache with a version check.',
          'Draining on agreement from three networks avoids moving traffic for one bad probe but adds about 30 seconds before a real failure is drained.',
          'A 30-second DNS lifetime makes record mistakes short but sends more lookups to the resolvers. Lower it before a change and raise it after.',
          'Synchronous replication adds a few milliseconds to each change. In return no acknowledged change is lost and versions stay in order after a failover.'
        ],
        realWorld: '80,000 edge servers polling every 5 seconds make 16,000 reads a second. 300 POPs probed from 13 networks once a second add 3,900 reports a second. A 10% canary exposes 30 POPs to each change before the rest (approx.).'
      },
      correctness: {
        prompt: 'An operator pushes a routing table that overloads one POP, while probes show another POP failing. What publishes, what drains, and what rolls back?',
        discussion: 'Each change is validated, versioned and published to a 10% canary of POPs first. When canary error rates rise, the control plane republishes the last good version under a newer version number. A failing POP is drained only after probes from several networks agree, and each step moves a capped share of traffic. POPs keep their last good table if the control plane is unreachable. The traffic score does not verify canary analysis, version order or drain policy.',
        fields: [
          { label: 'Overloading routing change', options: ['Publish to a canary and roll back on rising errors', 'Publish everywhere because it passed syntax checks'], correct: 0, explanation: 'Syntax checks do not prove safety. A canary bounds the blast radius.' },
          { label: 'One probe reports a POP down', options: ['Drain it immediately', 'Wait for independent probes to agree, then drain in capped steps'], correct: 1, explanation: 'Agreement avoids draining healthy POPs, and capped steps avoid overloading neighbors.' }
        ],
        limits: 'The traffic score does not verify version order, canary analysis, drain decisions or last-good-table behavior on POPs.'
      }
    }
  ]
};
