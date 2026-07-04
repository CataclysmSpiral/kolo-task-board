export type Board = {
  id: number
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export type CreateBoardRequest = {
  name: string
  description?: string | null
}
