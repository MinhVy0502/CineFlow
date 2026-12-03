import { z } from 'zod'
import { apiRequest } from '@/lib/api-client'

const healthLiveSchema = z.object({
  status: z.literal('ok'),
})

const healthReadySchema = z.object({
  status: z.literal('ready'),
  database: z.literal('up'),
})

export type HealthLiveResponse = z.infer<typeof healthLiveSchema>
export type HealthReadyResponse = z.infer<typeof healthReadySchema>

export function fetchHealthLive(): Promise<HealthLiveResponse> {
  return apiRequest('/health/live', { schema: healthLiveSchema })
}

export function fetchHealthReady(): Promise<HealthReadyResponse> {
  return apiRequest('/health/ready', { schema: healthReadySchema })
}
