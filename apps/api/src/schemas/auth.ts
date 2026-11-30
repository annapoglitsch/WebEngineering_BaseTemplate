import { z } from 'zod';

export const RegisterBodySchema = z.object({
  email: z.email(),
  password: z.string().min(12).max(128),
});
