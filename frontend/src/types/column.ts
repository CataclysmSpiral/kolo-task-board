export type BoardColumn = {
  id: number
  boardId: number
  name: string
  position: number
  createdAt: string
  updatedAt: string
}

export type CreateBoardColumnRequest = {
  name: string
  position: number
}

export type UpdateBoardColumnRequest = {
  name: string
  position: number
}
