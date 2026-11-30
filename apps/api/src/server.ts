import { buildApp } from './app.js';
import { db, pool } from './db.js';
import { env } from './env.js';
import { createDrizzleBearRepository } from './repositories/drizzleBearRepository.js';
import { createDrizzleCommentRepository } from './repositories/drizzleCommentRepository.js';
import { createDrizzleUserRepository } from './repositories/drizzleUserRepository.js';
import { createSessionStore } from './sessionStore.js';

const app = await buildApp({
  repos: {
    bears: createDrizzleBearRepository(db),
    comments: createDrizzleCommentRepository(db),
    users: createDrizzleUserRepository(db),
  },
  allowedOrigins: env.CORS_ORIGINS,
  checkReadiness: async () => {
    await pool.query('SELECT 1');
  },
  sessionStore: createSessionStore(pool),
  sessionSecret: env.SESSION_SECRET,
  secureCookies: env.NODE_ENV === 'production',
  logger: true,
});

pool.on('error', (err) => {
  app.log.warn({ err }, 'Idle PostgreSQL connection failed');
});

app.addHook('onClose', async () => {
  await pool.end();
});

try {
  await app.listen({
    port: env.PORT,
    host: '0.0.0.0',
  });
} catch (error) {
  app.log.error(error);
  await app.close();
  process.exitCode = 1;
}
