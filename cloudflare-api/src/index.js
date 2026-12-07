// Cloudflare Workers + SQLite Durable Object host for api.systemdesigner.io.
import { DurableObject } from 'cloudflare:workers';
import { loadConfig } from '../../api/config.js';
import { initDb } from '../../api/db-core.js';
import { createApp } from '../../api/app.js';
import { createGoogleVerifier } from '../../api/google.js';
import { createGithub } from '../../api/github.js';
import { createLimiter } from '../../api/ratelimit.js';
import { createMarketingSync } from '../../api/marketing.js';
import { replayPayload } from '../../api/replay-core.js';
import { createDoSqliteAdapter } from './sqlite-adapter.js';
import { runNodeHandler } from './http-bridge.js';
import { getWorkerGame } from './game-loader.js';

export class SystemDesignerApi extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.env = env;
    this.adapter = createDoSqliteAdapter(this.ctx.storage.sql);
    this.db = null;
    this.app = null;
    this.marketing = null;

    ctx.blockConcurrencyWhile(async () => {
      this.db = initDb(this.adapter, {
        txFn: (fn) => this.ctx.storage.transactionSync(fn),
        skipPragma: true,
      });
      const game = getWorkerGame();
      const { config, errors } = loadConfig({
        NODE_ENV: 'production',
        HOST: '127.0.0.1',
        PORT: '8791',
        SESSION_SECRET: env.SESSION_SECRET || '',
        GOOGLE_CLIENT_ID: env.GOOGLE_CLIENT_ID || '',
        GITHUB_CLIENT_ID: env.GITHUB_CLIENT_ID || '',
        GITHUB_CLIENT_SECRET: env.GITHUB_CLIENT_SECRET || '',
      });
      if (errors.length) {
        throw new Error('Config errors: ' + errors.join('; '));
      }
      const log = (msg) => console.log(`[sd-api] ${msg}`);
      this.marketing = createMarketingSync({
        db: this.db,
        getKey: env.KLAVIYO_API_KEY ? async () => env.KLAVIYO_API_KEY : null,
        log,
      });
      const replayer = {
        async run(payload) {
          return replayPayload(payload);
        },
        close() {},
      };
      this.app = createApp({
        config,
        db: this.db,
        game,
        limiter: createLimiter(),
        replayer,
        log,
        marketingSync: this.marketing,
        google: createGoogleVerifier({ clientId: config.google.clientId }),
        github: createGithub(config.github),
      });

      const currentAlarm = await this.ctx.storage.getAlarm();
      if (!currentAlarm) {
        await this.ctx.storage.setAlarm(Date.now() + 3600_000);
      }
    });
  }

  async alarm() {
    try {
      this.db.expireSessions(Date.now());
      this.db.cleanupObservation(Date.now());
      if (this.marketing) await this.marketing.flush();
    } catch (e) {
      console.error('[sd-api] alarm error:', e?.message || e);
    } finally {
      await this.ctx.storage.setAlarm(Date.now() + 3600_000);
    }
  }

  async fetch(request) {
    const resp = await runNodeHandler(request, this.app);
    if (this.marketing) {
      this.ctx.waitUntil(this.marketing.flush());
    }
    return resp;
  }
}

export default {
  async fetch(request, env) {
    const stub = env.API_DO.getByName('primary');
    return stub.fetch(request);
  },
};
