import type { db } from '../db.js';
import { users } from '../db/schema.js';
import type { UserRepository } from './userRepository.js';
import { eq } from 'drizzle-orm';
export function createDrizzleUserRepository(
  database: typeof db
): UserRepository {
  return {
    async create(email, passwordHash) {
      const [user] = await database
        .insert(users)
        .values({ email, passwordHash })
        .onConflictDoNothing({ target: users.email })
        .returning({ id: users.id });

      return user ?? null;
    },
    async findByEmail(email) {
      const [user] = await database
        .select({
          id: users.id,
          passwordHash: users.passwordHash,
        })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      return user ?? null;
    },
    async findById(id) {
      const [user] = await database
        .select({
          id: users.id,
          email: users.email,
          role: users.role,
        })
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

      return user ?? null;
    },
  };
}
