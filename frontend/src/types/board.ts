export type Board = {
  id: number
  ownerId: number
  ownerDisplayName: string
  name: string
  description: string | null
  createdAt: string
  updatedAt: string
}

export type CreateBoardRequest = {
  name: string
  description?: string | null
}

export type UpdateBoardRequest = {
  name: string
  description?: string | null
}
