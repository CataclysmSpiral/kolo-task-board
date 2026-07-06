import { API_BASE_URL } from './config'
import type { ActivityEvent } from '../types/activity'

export async function getActivityEvents(): Promise<ActivityEvent[]> {
  const response = await fetch(`${API_BASE_URL}/api/activity`)

  if (!response.ok) {
    throw new Error(`Failed to fetch activity events. Status: ${response.status}`)
  }

  return response.json() as Promise<ActivityEvent[]>
}

export async function getBoardActivityEvents(
  boardId: number,
): Promise<ActivityEvent[]> {
  const response = await fetch(`${API_BASE_URL}/api/boards/${boardId}/activity`)

  if (!response.ok) {
    throw new Error(
      `Failed to fetch board activity events. Status: ${response.status}`,
    )
  }

  return response.json() as Promise<ActivityEvent[]>
}
