import { API_BASE_URL } from './config'
import { authenticatedFetch } from './authenticatedFetch'
import type {
  Board,
  CreateBoardRequest,
  UpdateBoardRequest,
} from '../types/board'

const BOARDS_ENDPOINT = `${API_BASE_URL}/api/boards`

export async function getBoards(): Promise<Board[]> {
  const response = await authenticatedFetch(BOARDS_ENDPOINT)

  if (!response.ok) {
    throw new Error(`Failed to fetch boards. Status: ${response.status}`)
  }

  return response.json() as Promise<Board[]>
}

export async function createBoard(request: CreateBoardRequest): Promise<Board> {
  const response = await authenticatedFetch(BOARDS_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error(`Failed to create board. Status: ${response.status}`)
  }

  return response.json() as Promise<Board>
}

export async function updateBoard(
  boardId: number,
  request: UpdateBoardRequest,
): Promise<Board> {
  const response = await authenticatedFetch(`${BOARDS_ENDPOINT}/${boardId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error(`Failed to update board. Status: ${response.status}`)
  }

  return response.json() as Promise<Board>
}

export async function deleteBoard(boardId: number): Promise<void> {
  const response = await authenticatedFetch(`${BOARDS_ENDPOINT}/${boardId}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error(`Failed to delete board. Status: ${response.status}`)
  }
}
