import connectPgSimple from 'connect-pg-simple';
import expressSession from 'express-session';
import type { FastifyRequest } from 'fastify';
import type { Pool } from 'pg';
import type {} from '@fastify/session';

const PgSessionStore = connectPgSimple(expressSession);
type SessionStore = FastifyRequest['sessionStore'];

export function createSessionStore(pool: Pool): SessionStore {
  const store = new PgSessionStore({
    pool,
    tableName: 'sessions',
    createTableIfMissing: false,
  });

  const compareAndSet: SessionStore['compareAndSet'] = (
    sessionStoreId,
    expectedGeneration,
    session,
    callback
  ) => {
    const sql = `
      UPDATE sessions
      SET sess = $3::jsonb,
          expire = COALESCE(
            ($3::jsonb #>> '{cookie,expires}')::timestamptz,
            expire
          )
      WHERE sid = $1
        AND expire > CURRENT_TIMESTAMP
        AND COALESCE(
          sess #>> '{__fastifySessionMetadata,generation}',
          sid
        ) = $2
    `;

    void pool.query(sql, [sessionStoreId, expectedGeneration, session]).then(
      (result) => {
        if (result.rowCount === 1) {
          callback();
          return;
        }

        const error = Object.assign(
          new Error('Session expired, deleted, or regenerated.'),
          { code: 'ENOENT' }
        );
        callback(error);
      },
      (error: Error) => callback(error)
    );
  };

  return Object.assign(store, { compareAndSet });
}
