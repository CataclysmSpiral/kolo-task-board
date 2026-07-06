export type ActivityEvent = {
  id: number
  eventType: string
  message: string
  boardId: number | null
  columnId: number | null
  taskId: number | null
  createdAt: string
}
