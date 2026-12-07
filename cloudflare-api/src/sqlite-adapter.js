// Synchronous adapter mapping Cloudflare Durable Object ctx.storage.sql onto the node:sqlite DatabaseSync subset used by api/db-core.js.

function splitStatements(sql) {
  const out = [];
  let cur = '';
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      cur += ch;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      cur += ch;
    } else if (ch === ';' && !inSingle && !inDouble) {
      const s = cur.trim();
      if (s) out.push(s);
      cur = '';
    } else {
      cur += ch;
    }
  }
  const tail = cur.trim();
  if (tail) out.push(tail);
  return out;
}

const SKIP_PRAGMA = /^PRAGMA\s+(journal_mode|busy_timeout|synchronous|secure_delete|wal_checkpoint|user_version|foreign_keys)\b/i;

export function createDoSqliteAdapter(sql) {
  return {
    exec(script) {
      for (const stmt of splitStatements(script)) {
        if (SKIP_PRAGMA.test(stmt)) continue;
        sql.exec(stmt);
      }
    },
    prepare(query) {
      const isInsert = /^\s*INSERT\b/i.test(query);
      return {
        get(...params) {
          const rows = [...sql.exec(query, ...params)];
          return rows.length ? rows[0] : undefined;
        },
        all(...params) {
          return [...sql.exec(query, ...params)];
        },
        run(...params) {
          const cur = sql.exec(query, ...params);
          let lastInsertRowid = 0;
          if (isInsert) {
            const r = [...sql.exec('SELECT last_insert_rowid() AS id')][0];
            if (r && r.id != null) lastInsertRowid = Number(r.id);
          }
          return { lastInsertRowid, changes: cur.rowsWritten ?? 0 };
        },
      };
    },
    close() {},
  };
}
