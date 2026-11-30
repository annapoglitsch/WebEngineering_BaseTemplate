import { eq } from 'drizzle-orm';
import type { db } from '../db.js';
import { bears } from '../db/schema.js';
import { BearSchema, type Bear } from '../schemas/bear.js';
import type { BearRepository } from './bearRepository.js';

function toBear(row: typeof bears.$inferSelect): Bear {
  return BearSchema.parse({
    id: row.id,
    name: row.name,
    binomial: row.binomial,
    fileName: row.fileName,
    range: row.range,
    ...(row.imageUrl === null ? {} : { image: row.imageUrl }),
  });
}

export function createDrizzleBearRepository(
  database: typeof db
): BearRepository {
  return {
    async list() {
      const rows = await database
        .select()
        .from(bears)
        .orderBy(bears.name, bears.id);
      return rows.map(toBear);
    },

    async findById(id) {
      const [row] = await database
        .select()
        .from(bears)
        .where(eq(bears.id, id))
        .limit(1);

      return row ? toBear(row) : null;
    },
  };
}
