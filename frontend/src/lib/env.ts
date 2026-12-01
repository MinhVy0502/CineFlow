import { z } from 'zod'

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().url().default('http://localhost:3000/api/v1'),
})

const parsed = envSchema.safeParse({
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL || undefined,
})

export const env = parsed.success
  ? parsed.data
  : {
      VITE_API_BASE_URL: 'http://localhost:3000/api/v1',
    }
