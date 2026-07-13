import { API_BASE_URL } from './config'
import { authenticatedFetch } from './authenticatedFetch'
import type {
  AddBoardMemberRequest,
  BoardMember,
} from '../types/boardMember'

function getBoardMembersEndpoint(boardId: number): string {
  return `${API_BASE_URL}/api/boards/${boardId}/members`
}

async function parseErrorMessage(
  response: Response,
  fallbackMessage: string,
): Promise<string> {
  try {
    const body = (await response.json()) as {
      message?: string
    }

    if (body.message) {
      return body.message
    }
  } catch {
    // Fall back to the operation-specific message below.
  }

  return `${fallbackMessage} Status: ${response.status}`
}

export async function getBoardMembers(
  boardId: number,
): Promise<BoardMember[]> {
  const response = await authenticatedFetch(
    getBoardMembersEndpoint(boardId),
  )

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(
        response,
        'Failed to fetch board members.',
      ),
    )
  }

  return response.json() as Promise<BoardMember[]>
}

export async function addBoardMember(
  boardId: number,
  request: AddBoardMemberRequest,
): Promise<BoardMember> {
  const response = await authenticatedFetch(
    getBoardMembersEndpoint(boardId),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    },
  )

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(
        response,
        'Failed to add the board member.',
      ),
    )
  }

  return response.json() as Promise<BoardMember>
}

export async function removeBoardMember(
  boardId: number,
  userAccountId: number,
): Promise<void> {
  const response = await authenticatedFetch(
    `${getBoardMembersEndpoint(boardId)}/${userAccountId}`,
    {
      method: 'DELETE',
    },
  )

  if (!response.ok) {
    throw new Error(
      await parseErrorMessage(
        response,
        'Failed to remove the board member.',
      ),
    )
  }
}
