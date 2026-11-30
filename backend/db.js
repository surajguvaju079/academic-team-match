import { AsyncLocalStorage } from 'node:async_hooks';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
export async function database({
  url = process.env.DATABASE_URL,
  file = process.env.DB_FILE || './data/teammatch.sqlite'
} = {}) {
  let query, close, middleware;
  if (url) {
    const {
      createPool
    } = await import('mysql2/promise');
    const config = new URL(url);
    const pool = createPool({
      host: config.hostname,
      port: Number(config.port || 3306),
      user: decodeURIComponent(config.username),
      password: decodeURIComponent(config.password),
      database: decodeURIComponent(config.pathname.slice(1)),
      connectionLimit: 8
    });
    const scope = new AsyncLocalStorage();
    query = async (sql, values = []) => {
      const connection = scope.getStore();
      const [result] = await (connection || pool).query(sql, values);
      return result;
    };
    const runTransaction = async fn => {
      if (scope.getStore()) return fn(query);
      const connection = await pool.getConnection();
      try {
        await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
      await connection.beginTransaction();
        const result = await scope.run(connection, () => fn(query));
        await connection.commit();
        return result;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    };
    middleware = async (req, res, next) => {
      const connection = await pool.getConnection();
      let completed = false;
      const end = res.end.bind(res);
      const finish = async rollback => {
        if (completed) return;
        completed = true;
        try {
          await (rollback ? connection.rollback() : connection.commit());
        } finally {
          connection.release();
        }
      };
      try {
        await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
      await connection.beginTransaction();
        res.end = (...args) => {
          finish(res.statusCode >= 400).then(() => end(...args)).catch(error => {
            console.error(error);
            res.statusCode = 500;
            end('Database transaction failed.');
          });
          return res;
        };
        res.once('close', () => {
          if (!completed) finish(true).catch(console.error);
        });
        scope.run(connection, () => next());
      } catch (error) {
        await finish(true);
        next(error);
      }
    };
    middleware.transaction = runTransaction;
    close = () => pool.end();
  } else {
    if (file !== ':memory:') mkdirSync(dirname(resolve(file)), {
      recursive: true
    });
    const db = new DatabaseSync(file);
    db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    query = async (sql, values = []) => {
      const statement = db.prepare(sql);
      return /^\s*(SELECT|PRAGMA)/i.test(sql) ? statement.all(...values) : statement.run(...values);
    };
    close = async () => db.close();
  }
  // SQLite transactions share one connection; MySQL transactions are connection-scoped above.
  let pending = Promise.resolve();
  const transaction = fn => {
    const result = pending.then(async () => {
      await query(url ? 'START TRANSACTION' : 'BEGIN IMMEDIATE');
      try {
        const value = await fn(query);
        await query('COMMIT');
        return value;
      } catch (error) {
        await query('ROLLBACK');
        throw error;
      }
    });
    pending = result.catch(() => {});
    return result;
  };
  return {
    middleware,
    query,
    transaction: middleware?.transaction || transaction,
    close,
    dialect: url ? 'mysql' : 'sqlite'
  };
}
export async function migrate(db) {
  const tables = [`users (id VARCHAR(64) PRIMARY KEY, name VARCHAR(120) NOT NULL, email VARCHAR(190) NOT NULL UNIQUE, password TEXT NOT NULL, role VARCHAR(20) NOT NULL, status VARCHAR(20) NOT NULL, profile TEXT NOT NULL, created_at VARCHAR(40) NOT NULL)`, `sessions (id VARCHAR(64) PRIMARY KEY, user_id VARCHAR(64) NOT NULL, expires_at VARCHAR(40) NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE)`, `projects (id VARCHAR(64) PRIMARY KEY, teacher_id VARCHAR(64) NOT NULL, title VARCHAR(160) NOT NULL, description TEXT NOT NULL, category VARCHAR(80) NOT NULL, status VARCHAR(24) NOT NULL, requirements TEXT NOT NULL, created_at VARCHAR(40) NOT NULL, FOREIGN KEY (teacher_id) REFERENCES users(id))`, `teams (id VARCHAR(64) PRIMARY KEY, project_id VARCHAR(64) NOT NULL, leader_id VARCHAR(64) NOT NULL, name VARCHAR(120) NOT NULL, status VARCHAR(24) NOT NULL, feedback TEXT NOT NULL, created_at VARCHAR(40) NOT NULL, FOREIGN KEY (project_id) REFERENCES projects(id), FOREIGN KEY (leader_id) REFERENCES users(id))`, `memberships (team_id VARCHAR(64) NOT NULL, user_id VARCHAR(64) NOT NULL UNIQUE, PRIMARY KEY (team_id, user_id), FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE, FOREIGN KEY (user_id) REFERENCES users(id))`, `invitations (id VARCHAR(64) PRIMARY KEY, team_id VARCHAR(64) NOT NULL, sender_id VARCHAR(64) NOT NULL, recipient_id VARCHAR(64) NOT NULL, status VARCHAR(24) NOT NULL, created_at VARCHAR(40) NOT NULL, FOREIGN KEY (team_id) REFERENCES teams(id), FOREIGN KEY (sender_id) REFERENCES users(id), FOREIGN KEY (recipient_id) REFERENCES users(id))`, `guidance (id VARCHAR(64) PRIMARY KEY, student_id VARCHAR(64) NOT NULL, teacher_id VARCHAR(64) NOT NULL, topic VARCHAR(160) NOT NULL, body TEXT NOT NULL, status VARCHAR(24) NOT NULL, created_at VARCHAR(40) NOT NULL, FOREIGN KEY (student_id) REFERENCES users(id), FOREIGN KEY (teacher_id) REFERENCES users(id))`, `messages (id VARCHAR(64) PRIMARY KEY, guidance_id VARCHAR(64) NOT NULL, sender_id VARCHAR(64) NOT NULL, body TEXT NOT NULL, created_at VARCHAR(40) NOT NULL, FOREIGN KEY (guidance_id) REFERENCES guidance(id), FOREIGN KEY (sender_id) REFERENCES users(id))`, `meetings (id VARCHAR(64) PRIMARY KEY, guidance_id VARCHAR(64) NOT NULL, proposer_id VARCHAR(64) NOT NULL, starts_at VARCHAR(40) NOT NULL, duration INTEGER NOT NULL, status VARCHAR(24) NOT NULL, FOREIGN KEY (guidance_id) REFERENCES guidance(id), FOREIGN KEY (proposer_id) REFERENCES users(id))`, `milestones (id VARCHAR(64) PRIMARY KEY, team_id VARCHAR(64) NOT NULL, title VARCHAR(160) NOT NULL, due_at VARCHAR(40) NOT NULL, status VARCHAR(24) NOT NULL, note TEXT NOT NULL, FOREIGN KEY (team_id) REFERENCES teams(id))`, `notifications (id VARCHAR(64) PRIMARY KEY, user_id VARCHAR(64) NOT NULL, body TEXT NOT NULL, seen INTEGER NOT NULL DEFAULT 0, created_at VARCHAR(40) NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id))`, `audit (id VARCHAR(64) PRIMARY KEY, actor_id VARCHAR(64) NOT NULL, action VARCHAR(80) NOT NULL, target_id VARCHAR(64) NOT NULL, detail TEXT NOT NULL, created_at VARCHAR(40) NOT NULL, FOREIGN KEY (actor_id) REFERENCES users(id))`, `schema_migrations (version INTEGER PRIMARY KEY, applied_at VARCHAR(40) NOT NULL)`];
  for (const table of tables) await db.query(`CREATE TABLE IF NOT EXISTS ${table}`);
  if (!(await db.query('SELECT version FROM schema_migrations WHERE version = 1')).length) await db.query('INSERT INTO schema_migrations (version, applied_at) VALUES (1, ?)', [new Date().toISOString()]);
}
