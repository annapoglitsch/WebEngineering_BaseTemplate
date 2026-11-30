import { sql, eq } from 'drizzle-orm';
import { db, pool } from './db.js';
import { fetchBears } from './services/bearService.js';
import { argon2id, hash } from 'argon2';
import { z } from 'zod';
import { bears, users } from './db/schema.js';

async function seedModerator(): Promise<void> {
  const { MODERATOR_EMAIL, MODERATOR_PASSWORD } = z
    .object({
      MODERATOR_EMAIL: z.email(),
      MODERATOR_PASSWORD: z.string().min(12).max(128),
    })
    .parse(process.env);

  const passwordHash = await hash(MODERATOR_PASSWORD, { type: argon2id });

  await db
    .insert(users)
    .values({
      email: MODERATOR_EMAIL,
      passwordHash,
      role: 'moderator',
    })
    .onConflictDoNothing({ target: users.email });

  const [account] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.email, MODERATOR_EMAIL));

  if (account?.role !== 'moderator') {
    throw new Error(
      'Die Seed-E-Mail ist bereits vergeben. Wähle eine eigene Moderator-Adresse.'
    );
  }
}

async function seed() {
  try {
    await seedModerator();
    const fetchedBears = await fetchBears();
    const fetchedAt = new Date();

    await db
      .insert(bears)
      .values(
        fetchedBears.map((bear) => ({
          id: bear.id,
          name: bear.name,
          binomial: bear.binomial,
          fileName: bear.fileName,
          imageUrl: bear.image ?? null,
          range: bear.range,
          fetchedAt,
        }))
      )
      .onConflictDoUpdate({
        target: bears.id,
        set: {
          name: sql`excluded.name`,
          binomial: sql`excluded.binomial`,
          fileName: sql`excluded.file_name`,
          imageUrl: sql`excluded.image_url`,
          range: sql`excluded.range`,
          fetchedAt: sql`excluded.fetched_at`,
        },
      });

    console.log(`${fetchedBears.length} Bären gespeichert.`);
  } finally {
    await pool.end();
  }
}

seed().catch((error) => {
  console.error('Seed fehlgeschlagen:', error);
  process.exitCode = 1;
});
