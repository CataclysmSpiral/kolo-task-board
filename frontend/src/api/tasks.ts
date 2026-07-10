import { API_BASE_URL } from './config'
import { authenticatedFetch } from './authenticatedFetch'
import type {
  CreateTaskRequest,
  MoveTaskRequest,
  Task,
  UpdateTaskRequest,
} from '../types/task'

export async function getColumnTasks(columnId: number): Promise<Task[]> {
  const response = await authenticatedFetch(`${API_BASE_URL}/api/columns/${columnId}/tasks`)

  if (!response.ok) {
    throw new Error(`Failed to fetch column tasks. Status: ${response.status}`)
  }

  return response.json() as Promise<Task[]>
}

export async function createTask(
  columnId: number,
  request: CreateTaskRequest,
): Promise<Task> {
  const response = await authenticatedFetch(`${API_BASE_URL}/api/columns/${columnId}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error(`Failed to create task. Status: ${response.status}`)
  }

  return response.json() as Promise<Task>
}

export async function updateTask(
  taskId: number,
  request: UpdateTaskRequest,
): Promise<Task> {
  const response = await authenticatedFetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error(`Failed to update task. Status: ${response.status}`)
  }

  return response.json() as Promise<Task>
}

export async function moveTask(
  taskId: number,
  request: MoveTaskRequest,
): Promise<Task> {
  const response = await authenticatedFetch(`${API_BASE_URL}/api/tasks/${taskId}/move`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error(`Failed to move task. Status: ${response.status}`)
  }

  return response.json() as Promise<Task>
}

export async function deleteTask(taskId: number): Promise<void> {
  const response = await authenticatedFetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error(`Failed to delete task. Status: ${response.status}`)
  }
}
