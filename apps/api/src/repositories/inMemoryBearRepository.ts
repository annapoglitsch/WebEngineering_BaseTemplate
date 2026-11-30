import type { Bear } from '../schemas/bear.js';
import type { BearRepository } from './bearRepository.js';

export function createInMemoryBearRepository(
  initialBears: readonly Bear[]
): BearRepository {
  const bearsById = new Map<string, Bear>(
    initialBears.map((bear) => [bear.id, bear])
  );

  return {
    async list() {
      return Array.from(bearsById.values());
    },

    async findById(id) {
      return bearsById.get(id) ?? null;
    },
  };
}
