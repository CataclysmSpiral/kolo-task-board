import { API_BASE_URL } from './config'
import { authenticatedFetch } from './authenticatedFetch'
import type {
  BoardColumn,
  CreateBoardColumnRequest,
} from '../types/column'

export async function getBoardColumns(boardId: number): Promise<BoardColumn[]> {
  const response = await authenticatedFetch(`${API_BASE_URL}/api/boards/${boardId}/columns`)

  if (!response.ok) {
    throw new Error(`Failed to fetch board columns. Status: ${response.status}`)
  }

  return response.json() as Promise<BoardColumn[]>
}

export async function createBoardColumn(
  boardId: number,
  request: CreateBoardColumnRequest,
): Promise<BoardColumn> {
  const response = await authenticatedFetch(`${API_BASE_URL}/api/boards/${boardId}/columns`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error(`Failed to create board column. Status: ${response.status}`)
  }

  return response.json() as Promise<BoardColumn>
}
