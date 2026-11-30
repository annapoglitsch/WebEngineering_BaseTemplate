import type { db } from '../db.js';
import { users } from '../db/schema.js';
import type { UserRepository } from './userRepository.js';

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
  };
}
