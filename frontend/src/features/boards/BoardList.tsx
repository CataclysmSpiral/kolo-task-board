import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { deleteBoard, getBoards, updateBoard } from '../../api/boards'
import { subscribeToGlobalActivity } from '../../api/realtimeActivity'
import { OperationFeedbackMessage } from '../../components/OperationFeedbackMessage'
import { useOperationFeedback } from '../../hooks/useOperationFeedback'
import { CreateBoardForm } from './CreateBoardForm'
import { BoardDetail } from './BoardDetail'
import type { ActivityEvent } from '../../types/activity'
import type { UserAccount } from '../../types/auth'
import type { Board } from '../../types/board'

type BoardListState =
  | { status: 'loading' }
  | { status: 'success'; boards: Board[] }
  | { status: 'error'; message: string }

const BOARD_LIST_REFRESH_EVENTS = new Set([
  'BOARD_CREATED',
  'BOARD_UPDATED',
  'BOARD_DELETED',
  'MEMBER_ADDED',
  'MEMBER_REMOVED',
])

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

type BoardListProps = {
  currentUser: UserAccount
}

export function BoardList({
  currentUser,
}: BoardListProps) {
  const [state, setState] = useState<BoardListState>({ status: 'loading' })
  const [selectedBoard, setSelectedBoard] = useState<Board | null>(null)
  const [editingBoardId, setEditingBoardId] = useState<number | null>(null)
  const [updatingBoardId, setUpdatingBoardId] = useState<number | null>(null)
  const [deletingBoardId, setDeletingBoardId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [boardEditWarning, setBoardEditWarning] = useState<string | null>(null)
  const {
    feedback: boardFeedback,
    showSuccess: showBoardSuccess,
    showError: showBoardError,
    clearFeedback: clearBoardFeedback,
  } = useOperationFeedback()

  const applyLoadedBoards = useCallback((boards: Board[]) => {
    setState({ status: 'success', boards })

    setSelectedBoard((currentSelectedBoard) => {
      if (!currentSelectedBoard) {
        return null
      }

      return (
        boards.find((board) => board.id === currentSelectedBoard.id) ?? null
      )
    })
  }, [])

  const refreshBoards = useCallback(async () => {
    const boards = await getBoards()
    applyLoadedBoards(boards)
  }, [applyLoadedBoards])

  useEffect(() => {
    let ignoreResult = false

    async function loadBoards() {
      try {
        const boards = await getBoards()

        if (!ignoreResult) {
          applyLoadedBoards(boards)
        }
      } catch (error) {
        if (!ignoreResult) {
          setState({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'An unknown error occurred while loading boards.',
          })
        }
      }
    }

    void loadBoards()

    return () => {
      ignoreResult = true
    }
  }, [applyLoadedBoards])

  useEffect(() => {
    const unsubscribe = subscribeToGlobalActivity({
      onActivityEvent: (event: ActivityEvent) => {
        if (!BOARD_LIST_REFRESH_EVENTS.has(event.eventType)) {
          return
        }

        if (event.eventType === 'BOARD_DELETED' && event.boardId !== null) {
          setState((currentState) => {
            if (currentState.status !== 'success') {
              return currentState
            }

            return {
              status: 'success',
              boards: currentState.boards.filter(
                (board) => board.id !== event.boardId,
              ),
            }
          })

          setSelectedBoard((currentSelectedBoard) =>
            currentSelectedBoard?.id === event.boardId
              ? null
              : currentSelectedBoard,
          )

          return
        }

        void refreshBoards()
      },
    })

    return unsubscribe
  }, [refreshBoards])

  function handleBoardCreated(board: Board) {
    setSelectedBoard(board)
    showBoardSuccess('Board created', 'create')

    setState((currentState) => {
      if (currentState.status !== 'success') {
        return { status: 'success', boards: [board] }
      }

      return {
        status: 'success',
        boards: [board, ...currentState.boards],
      }
    })
  }

  function beginEditingBoard(board: Board) {
    setEditingBoardId(board.id)
    setEditName(board.name)
    setEditDescription(board.description ?? '')
    setBoardEditWarning(null)
    clearBoardFeedback()
  }

  function cancelEditingBoard() {
    setEditingBoardId(null)
    setEditName('')
    setEditDescription('')
    setBoardEditWarning(null)
  }

  async function handleUpdateBoard(
    board: Board,
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    const trimmedName = editName.trim()
    const trimmedDescription = editDescription.trim()

    if (!trimmedName) {
      showBoardError('Board name is required.')
      return
    }

    if (trimmedName.length > 120) {
      showBoardError('Board name must be at most 120 characters.')
      return
    }

    if (trimmedDescription.length > 500) {
      showBoardError('Description must be at most 500 characters.')
      return
    }

    const originalDescription = board.description?.trim() ?? ''
    const nameChanged = trimmedName !== board.name
    const descriptionChanged =
      trimmedDescription !== originalDescription

    if (!nameChanged && !descriptionChanged) {
      setBoardEditWarning(
        'Change the board name or description before saving',
      )
      return
    }

    setBoardEditWarning(null)
    setUpdatingBoardId(board.id)
    clearBoardFeedback()

    try {
      const updatedBoard = await updateBoard(board.id, {
        name: trimmedName,
        description: trimmedDescription || null,
      })

      setState((currentState) => {
        if (currentState.status !== 'success') {
          return currentState
        }

        return {
          status: 'success',
          boards: currentState.boards.map((currentBoard) =>
            currentBoard.id === updatedBoard.id ? updatedBoard : currentBoard,
          ),
        }
      })

      setSelectedBoard((currentSelectedBoard) =>
        currentSelectedBoard?.id === updatedBoard.id
          ? updatedBoard
          : currentSelectedBoard,
      )

      cancelEditingBoard()
      showBoardSuccess('Changes saved', 'update')
    } catch (error) {
      showBoardError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while updating the board.',
      )
    } finally {
      setUpdatingBoardId(null)
    }
  }

  async function handleDeleteBoard(board: Board) {
    const shouldDelete = window.confirm(
      `Delete board "${board.name}"? This also deletes its columns and tasks.`,
    )

    if (!shouldDelete) {
      return
    }

    setDeletingBoardId(board.id)
    clearBoardFeedback()

    try {
      await deleteBoard(board.id)

      setState((currentState) => {
        if (currentState.status !== 'success') {
          return currentState
        }

        return {
          status: 'success',
          boards: currentState.boards.filter(
            (currentBoard) => currentBoard.id !== board.id,
          ),
        }
      })

      setSelectedBoard((currentSelectedBoard) =>
        currentSelectedBoard?.id === board.id ? null : currentSelectedBoard,
      )

      if (editingBoardId === board.id) {
        cancelEditingBoard()
      }

      showBoardSuccess('Board deleted', 'delete')
    } catch (error) {
      showBoardError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while deleting the board.',
      )
    } finally {
      setDeletingBoardId(null)
    }
  }

  if (state.status === 'loading') {
    return (
      <section className="board-section" aria-label="Boards">
        <div className="section-heading">
          <p className="eyebrow">Live backend data</p>
          <h2>Boards</h2>
        </div>

        <p className="state-message">Loading boards from the backend...</p>
      </section>
    )
  }

  if (state.status === 'error') {
    return (
      <section className="board-section" aria-label="Boards">
        <div className="section-heading">
          <p className="eyebrow">Live backend data</p>
          <h2>Boards</h2>
        </div>

        <div className="state-message error-message" role="alert">
          <strong>Could not load boards.</strong>
          <span>{state.message}</span>
        </div>
      </section>
    )
  }

  return (
    <section className="board-section" aria-label="Boards">
      <div className="section-heading">
        <p className="eyebrow">Live backend data</p>
        <h2>Boards</h2>
      </div>

      <CreateBoardForm onBoardCreated={handleBoardCreated} />

      <OperationFeedbackMessage feedback={boardFeedback} />

      {state.boards.length === 0 ? (
        <p className="state-message">
          No boards exist yet. Create one from the backend API to see it here.
        </p>
      ) : (
        <div className="board-grid">
          {state.boards.map((board) => {
            const isOwner = board.ownerId === currentUser.id
            const isEditing =
              isOwner && editingBoardId === board.id
            const isBoardBusy =
              updatingBoardId === board.id || deletingBoardId === board.id

            return (
              <article
                className={
                  selectedBoard?.id === board.id
                    ? 'board-card selected'
                    : 'board-card'
                }
                key={board.id}
              >
                {isEditing ? (
                  <form
                    className="board-edit-form"
                    onSubmit={(event) => void handleUpdateBoard(board, event)}
                  >
                    <label>
                      <span>Board name</span>
                      <input
                        disabled={updatingBoardId === board.id}
                        maxLength={120}
                        value={editName}
                        onChange={(event) => {
                          setEditName(event.target.value)

                          if (boardEditWarning) {
                            setBoardEditWarning(null)
                          }
                        }}
                      />
                    </label>

                    <label>
                      <span>Description</span>
                      <textarea
                        disabled={updatingBoardId === board.id}
                        maxLength={500}
                        rows={3}
                        value={editDescription}
                        onChange={(event) => {
                          setEditDescription(event.target.value)

                          if (boardEditWarning) {
                            setBoardEditWarning(null)
                          }
                        }}
                      />
                    </label>

                    {boardEditWarning ? (
                      <p
                        className="form-error edit-form-warning"
                        role="alert"
                      >
                        {boardEditWarning}
                      </p>
                    ) : null}

                    <div className="board-card-actions edit-form-actions">
                      <button
                        className="secondary-button small-button edit-save-button"
                        disabled={updatingBoardId === board.id}
                        type="submit"
                      >
                        {updatingBoardId === board.id ? 'Saving...' : 'Save'}
                      </button>

                      <button
                        className="ghost-button small-button edit-cancel-button"
                        disabled={updatingBoardId === board.id}
                        type="button"
                        onClick={cancelEditingBoard}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="board-card-header">
                      <div className="board-card-title">
                        <h3>{board.name}</h3>
                        <span
                          className={
                            isOwner
                              ? 'board-access-badge owned'
                              : 'board-access-badge shared'
                          }
                        >
                          {isOwner ? 'Owned' : 'Shared'}
                        </span>
                      </div>

                      {isOwner ? (
                        <div className="board-card-actions">
                          <button
                            className="ghost-button small-button"
                            disabled={isBoardBusy}
                            type="button"
                            onClick={() => beginEditingBoard(board)}
                          >
                            Edit
                          </button>

                          <button
                            className="danger-button small-button"
                            disabled={isBoardBusy}
                            type="button"
                            onClick={() => void handleDeleteBoard(board)}
                          >
                            {deletingBoardId === board.id
                              ? 'Deleting...'
                              : 'Delete'}
                          </button>
                        </div>
                      ) : null}
                    </div>

                    {board.description ? (
                      <p>{board.description}</p>
                    ) : (
                      <p className="muted-text">No description provided.</p>
                    )}

                    <dl className="board-metadata">
                      <div>
                        <dt>Owner</dt>
                        <dd>{board.ownerDisplayName}</dd>
                      </div>
                      <div>
                        <dt>Access</dt>
                        <dd>
                          {isOwner
                            ? 'You own this board'
                            : 'Shared with you'}
                        </dd>
                      </div>
                      <div>
                        <dt>Created</dt>
                        <dd>{formatDateTime(board.createdAt)}</dd>
                      </div>
                      <div>
                        <dt>Updated</dt>
                        <dd>{formatDateTime(board.updatedAt)}</dd>
                      </div>
                    </dl>

                    <button
                      className="select-board-button"
                      type="button"
                      onClick={() => setSelectedBoard(board)}
                    >
                      View board details
                    </button>
                  </>
                )}
              </article>
            )
          })}
        </div>
      )}

      {selectedBoard ? (
        <BoardDetail
          board={selectedBoard}
          isOwner={selectedBoard.ownerId === currentUser.id}
        />
      ) : null}
    </section>
  )
}
