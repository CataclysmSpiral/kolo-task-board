import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import { authenticatedFetch } from './authenticatedFetch'
import { API_BASE_URL } from './config'
import { searchWorkspace } from './workspaceSearch'

vi.mock('./authenticatedFetch', () => ({
  authenticatedFetch: vi.fn(),
}))

const mockedAuthenticatedFetch =
  vi.mocked(authenticatedFetch)

const searchResponse = {
  query: 'release',
  boards: [
    {
      boardId: 10,
      boardName: 'Release Planning',
      description: 'Coordinate release work',
      ownerDisplayName: 'Board Owner',
    },
  ],
  columns: [
    {
      columnId: 20,
      columnName: 'Release Review',
      boardId: 10,
      boardName: 'Release Planning',
    },
  ],
  tasks: [
    {
      taskId: 30,
      taskTitle: 'Prepare release notes',
      taskDescription: 'Summarize completed work',
      columnId: 20,
      columnName: 'Release Review',
      boardId: 10,
      boardName: 'Release Planning',
    },
  ],
}

describe('searchWorkspace', () => {
  beforeEach(() => {
    mockedAuthenticatedFetch.mockReset()
  })

  it('sends an authenticated encoded query and returns grouped results', async () => {
    mockedAuthenticatedFetch.mockResolvedValue(
      new Response(
        JSON.stringify(searchResponse),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      ),
    )

    await expect(
      searchWorkspace('release planning'),
    ).resolves.toEqual(searchResponse)

    expect(
      mockedAuthenticatedFetch,
    ).toHaveBeenCalledOnce()
    expect(
      mockedAuthenticatedFetch,
    ).toHaveBeenCalledWith(
      `${API_BASE_URL}/api/search?q=release+planning`,
    )
  })

  it('uses the backend error message when available', async () => {
    mockedAuthenticatedFetch.mockResolvedValue(
      new Response(
        JSON.stringify({
          message:
            'Search query must contain at least 2 characters',
        }),
        {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      ),
    )

    await expect(
      searchWorkspace('a'),
    ).rejects.toThrow(
      'Search query must contain at least 2 characters',
    )
  })

  it('uses a generic message when the error body is unreadable', async () => {
    mockedAuthenticatedFetch.mockResolvedValue(
      new Response(
        'not-json',
        {
          status: 500,
          headers: {
            'Content-Type': 'text/plain',
          },
        },
      ),
    )

    await expect(
      searchWorkspace('release'),
    ).rejects.toThrow(
      'Could not search the workspace. Please try again.',
    )
  })
})
