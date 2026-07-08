export type Task = {
  id: number
  columnId: number
  title: string
  description: string | null
  position: number
  createdAt: string
  updatedAt: string
}

export type CreateTaskRequest = {
  title: string
  description?: string | null
  position: number
}

export type UpdateTaskRequest = {
  title: string
  description?: string | null
}

export type MoveTaskRequest = {
  targetColumnId: number
  newPosition: number
}
