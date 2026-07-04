import { API_BASE_URL } from './config'
import type { Board, CreateBoardRequest } from '../types/board'

const BOARDS_ENDPOINT = `${API_BASE_URL}/api/boards`

export async function getBoards(): Promise<Board[]> {
  const response = await fetch(BOARDS_ENDPOINT)

  if (!response.ok) {
    throw new Error(`Failed to fetch boards. Status: ${response.status}`)
  }

  return response.json() as Promise<Board[]>
}

export async function createBoard(request: CreateBoardRequest): Promise<Board> {
  const response = await fetch(BOARDS_ENDPOINT, {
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
