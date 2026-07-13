export type ActivityEvent = {
  id: number
  actorId: number
  actorDisplayName: string
  eventType: string
  message: string
  boardId: number | null
  columnId: number | null
  taskId: number | null
  createdAt: string
}
