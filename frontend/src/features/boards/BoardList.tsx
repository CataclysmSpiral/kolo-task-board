import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import type { FormEvent } from 'react'
import { deleteBoard, getBoards, updateBoard } from '../../api/boards'
import { subscribeToGlobalActivity } from '../../api/realtimeActivity'
import { ConfirmationDialog } from '../../components/ConfirmationDialog'
import { Presence } from '../../components/Presence'
import { IconActionButton } from '../../components/IconActionButton'
import { OperationFeedbackMessage } from '../../components/OperationFeedbackMessage'
import { useOperationFeedback } from '../../hooks/useOperationFeedback'
import { CreateBoardForm } from './CreateBoardForm'
import { CollapsibleForm } from '../../components/CollapsibleForm'
import { BoardDetail } from './BoardDetail'
import { WorkspaceSummary } from './WorkspaceSummary'
import { useWorkspaceSummary } from '../../hooks/useWorkspaceSummary'
import type { ActivityEvent } from '../../types/activity'
import type { UserAccount } from '../../types/auth'
import type { Board } from '../../types/board'
import type { WorkspaceSearchRequest } from '../../types/search'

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

// Events that change how many boards, columns or tasks the user can access.
const SUMMARY_REFRESH_EVENTS = new Set([
  'BOARD_CREATED',
  'BOARD_DELETED',
  'MEMBER_ADDED',
  'MEMBER_REMOVED',
  'COLUMN_CREATED',
  'COLUMN_DELETED',
  'TASK_CREATED',
  'TASK_DELETED',
])

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

type BoardListProps = {
  currentUser: UserAccount
  profileRefreshKey?: number
  searchRequest?: WorkspaceSearchRequest | null
  onSelectedBoardChange?: (hasSelectedBoard: boolean) => void
}

export function BoardList({
  currentUser,
  profileRefreshKey = 0,
  searchRequest = null,
  onSelectedBoardChange,
}: BoardListProps) {
  const [state, setState] = useState<BoardListState>({ status: 'loading' })
  const [summaryRefreshKey, setSummaryRefreshKey] = useState(0)
  const workspaceSummary = useWorkspaceSummary(summaryRefreshKey)
  const [selectedBoard, setSelectedBoard] = useState<Board | null>(null)
  const [editingBoardId, setEditingBoardId] = useState<number | null>(null)
  const [updatingBoardId, setUpdatingBoardId] = useState<number | null>(null)
  const [deletingBoardId, setDeletingBoardId] = useState<number | null>(null)
  const [boardPendingDeletion, setBoardPendingDeletion] =
    useState<Board | null>(null)
  const [isCreateBoardOpen, setIsCreateBoardOpen] =
    useState(false)
  const [createBoardFormKey, setCreateBoardFormKey] = useState(0)
  const newBoardButtonRef =
    useRef<HTMLButtonElement>(null)
  const shouldRestoreNewBoardFocusRef =
    useRef(false)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [boardEditWarning, setBoardEditWarning] = useState<string | null>(null)
  const processedSearchRequestIdRef =
    useRef<number | null>(null)
  const highlightedDestinationRef = useRef<HTMLElement | null>(null)
  const highlightTimersRef = useRef<number[]>([])

  useEffect(() => {
    onSelectedBoardChange?.(selectedBoard !== null)
  }, [onSelectedBoardChange, selectedBoard])

  useEffect(() => {
    if (
      !isCreateBoardOpen &&
      shouldRestoreNewBoardFocusRef.current
    ) {
      shouldRestoreNewBoardFocusRef.current = false
      newBoardButtonRef.current?.focus()
    }
  }, [isCreateBoardOpen])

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

  useEffect(() => {
    return () => {
      highlightTimersRef.current.forEach(window.clearTimeout)
      highlightedDestinationRef.current?.classList.remove(
        'workspace-search-highlight',
        'is-fading',
      )
    }
  }, [])

  const refreshBoards = useCallback(async () => {
    const boards = await getBoards()
    applyLoadedBoards(boards)
  }, [applyLoadedBoards])

  useEffect(() => {
    if (
      !searchRequest ||
      state.status !== 'success' ||
      processedSearchRequestIdRef.current === searchRequest.requestId
    ) {
      return
    }

    const requestedBoard = state.boards.find(
      (board) => board.id === searchRequest.boardId,
    )

    if (!requestedBoard) {
      return
    }

    setSelectedBoard(requestedBoard)

    const destinationId =
      searchRequest.destination === 'task' && searchRequest.taskId != null
        ? `workspace-task-${searchRequest.taskId}`
        : searchRequest.destination === 'columns' &&
            searchRequest.columnId != null
          ? `workspace-column-${searchRequest.columnId}`
          : searchRequest.destination === 'board'
            ? 'board-detail-section'
            : 'column-workflow-section'

    let observer: MutationObserver | null = null
    let timeoutId: number | null = null
    let cancelled = false

    function navigateWhenReady(): boolean {
      if (cancelled) {
        return false
      }

      const destination = document.getElementById(destinationId)

      if (!destination) {
        return false
      }

      processedSearchRequestIdRef.current = searchRequest!.requestId

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      destination.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      })

      destination.focus({ preventScroll: true })

      highlightTimersRef.current.forEach(window.clearTimeout)
      highlightTimersRef.current = []

      highlightedDestinationRef.current?.classList.remove(
        'workspace-search-highlight',
        'is-fading',
      )

      highlightedDestinationRef.current = destination
      destination.classList.remove('is-fading')
      destination.classList.add('workspace-search-highlight')

      const fadeTimer = window.setTimeout(() => {
        destination.classList.add('is-fading')
      }, 2000)

      const removeTimer = window.setTimeout(() => {
        destination.classList.remove(
          'workspace-search-highlight',
          'is-fading',
        )

        if (highlightedDestinationRef.current === destination) {
          highlightedDestinationRef.current = null
        }
      }, 2300)

      highlightTimersRef.current = [fadeTimer, removeTimer]

      observer?.disconnect()

      if (timeoutId !== null) {
        window.clearTimeout(timeoutId)
      }

      return true
    }

    const frameId = window.requestAnimationFrame(() => {
      if (navigateWhenReady() || cancelled) {
        return
      }

      observer = new MutationObserver(() => {
        navigateWhenReady()
      })

      observer.observe(document.body, {
        childList: true,
        subtree: true,
      })

      // Check again in case the destination mounted before observation.
      if (navigateWhenReady()) {
        return
      }

      timeoutId = window.setTimeout(() => {
        observer?.disconnect()

        if (cancelled) {
          return
        }

        processedSearchRequestIdRef.current = searchRequest.requestId

        // Fall back to the board workflow without highlighting
        // an unrelated column or task.
        const fallback = document.getElementById(
          searchRequest.destination === 'board'
            ? 'board-detail-section'
            : 'column-workflow-section',
        )

        if (!fallback) {
          return
        }

        fallback.scrollIntoView({
          behavior: 'auto',
          block: 'start',
        })
        fallback.focus({ preventScroll: true })
      }, 10000)
    })

    return () => {
      cancelled = true
      window.cancelAnimationFrame(frameId)
      observer?.disconnect()

      if (timeoutId !== null) {
        window.clearTimeout(timeoutId)
      }
    }
  }, [searchRequest, state])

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
                : 'An unknown error occurred while loading boards',
          })
        }
      }
    }

    void loadBoards()

    return () => {
      ignoreResult = true
    }
  }, [applyLoadedBoards, profileRefreshKey])

  useEffect(() => {
    const unsubscribe = subscribeToGlobalActivity({
      onActivityEvent: (event: ActivityEvent) => {
        if (SUMMARY_REFRESH_EVENTS.has(event.eventType)) {
          setSummaryRefreshKey((key) => key + 1)
        }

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

  function closeCreateBoardForm() {
    shouldRestoreNewBoardFocusRef.current = true
    setIsCreateBoardOpen(false)
    setCreateBoardFormKey((key) => key + 1)
  }

  function collapseCreateBoardForm() {
    setIsCreateBoardOpen(false)
  }

  function handleBoardCreated(board: Board) {
    setSelectedBoard(board)
    closeCreateBoardForm()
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
      showBoardError('Board name is required')
      return
    }

    if (trimmedName.length > 120) {
      showBoardError('Board name must be at most 120 characters')
      return
    }

    if (trimmedDescription.length > 500) {
      showBoardError('Description must be at most 500 characters')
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
          : 'An unknown error occurred while updating the board',
      )
    } finally {
      setUpdatingBoardId(null)
    }
  }

  async function handleDeleteBoard(board: Board) {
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

      setBoardPendingDeletion(null)
      showBoardSuccess('Board deleted', 'delete')
    } catch (error) {
      showBoardError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while deleting the board',
      )
    } finally {
      setDeletingBoardId(null)
    }
  }

  if (state.status === 'loading') {
    return (
      <section
        id="boards-section"
        className="board-section"
        aria-label="Boards"
        tabIndex={-1}
      >
        <div className="section-heading boards-heading">
          <div className="boards-heading-identity" aria-hidden="true">
            <svg fill="none" viewBox="0 0 24 24">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M9 4v16" />
              <path d="M6 8h1M6 12h1M6 16h1" />
            </svg>
          </div>
          <div className="boards-heading-copy">
            <h2>Boards</h2>
            <p className="boards-heading-description">
              Create and manage your collaborative workspaces
            </p>
          </div>
        </div>

        <p className="state-message">Loading your boards</p>
      </section>
    )
  }

  if (state.status === 'error') {
    return (
      <section
        id="boards-section"
        className="board-section"
        aria-label="Boards"
        tabIndex={-1}
      >
        <div className="section-heading boards-heading">
          <div className="boards-heading-identity" aria-hidden="true">
            <svg fill="none" viewBox="0 0 24 24">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M9 4v16" />
              <path d="M6 8h1M6 12h1M6 16h1" />
            </svg>
          </div>
          <div className="boards-heading-copy">
            <h2>Boards</h2>
            <p className="boards-heading-description">
              Create and manage your collaborative workspaces
            </p>
          </div>
        </div>

        <div className="state-message error-message" role="alert">
          <strong>Could not load boards</strong>
          <span>{state.message}</span>
        </div>
      </section>
    )
  }

  return (
    <section
      id="boards-section"
      className="board-section"
      aria-label="Boards"
      tabIndex={-1}
    >
      <div className="section-heading boards-heading">
        <div className="boards-heading-identity" aria-hidden="true">
          <svg fill="none" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M9 4v16" />
            <path d="M6 8h1M6 12h1M6 16h1" />
          </svg>
        </div>
        <div className="boards-heading-copy">
          <h2>Boards</h2>
          <p className="boards-heading-description">
            Create and manage your collaborative workspaces
          </p>
        </div>

        {!isCreateBoardOpen ? (
          <button
            ref={newBoardButtonRef}
            className="new-board-button"
            onClick={() => setIsCreateBoardOpen(true)}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="new-board-button-icon"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>

            New board
          </button>
        ) : null}
      </div>

      {workspaceSummary && workspaceSummary.boards > 0 ? (
        <WorkspaceSummary summary={workspaceSummary} />
      ) : null}

      <CollapsibleForm
        isOpen={isCreateBoardOpen}
        onCollapse={collapseCreateBoardForm}
      >
        <CreateBoardForm
          key={createBoardFormKey}
          onBoardCreated={handleBoardCreated}
          onCancel={closeCreateBoardForm}
        />
      </CollapsibleForm>

      <OperationFeedbackMessage feedback={boardFeedback} />

      {state.boards.length === 0 ? (
        <div className="state-message boards-empty-state">
          <strong>No boards yet</strong>
          <span>Select New board to create your first workspace</span>
        </div>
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
                className={[
                  'board-card',
                  isOwner ? 'owned-board' : 'shared-board',
                  selectedBoard?.id === board.id
                    ? 'selected'
                    : null,
                ]
                  .filter(Boolean)
                  .join(' ')}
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
                          <svg
                            aria-hidden="true"
                            className="board-access-badge-icon"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            {isOwner ? (
                              <path d="m12 4 8 8-8 8-8-8 8-8Zm0 5-3 3 3 3 3-3-3-3Z" />
                            ) : (
                              <>
                                <path d="M9 15 15 9" />
                                <path d="m8 12-2 2a3 3 0 0 0 4 4l2-2" />
                                <path d="m16 12 2-2a3 3 0 0 0-4-4l-2 2" />
                              </>
                            )}
                          </svg>

                          {isOwner ? 'Owned' : 'Shared'}
                        </span>
                      </div>

                      {isOwner ? (
                        <div
                          className="board-card-actions"
                          aria-label={`Actions for board ${board.name}`}
                        >
                          <IconActionButton
                            disabled={isBoardBusy}
                            label={`Edit board ${board.name}`}
                            variant="edit"
                            onClick={() => beginEditingBoard(board)}
                          />

                          <IconActionButton
                            disabled={isBoardBusy}
                            label={
                              deletingBoardId === board.id
                                ? `Deleting board ${board.name}`
                                : `Delete board ${board.name}`
                            }
                            variant="delete"
                            onClick={() =>
                              setBoardPendingDeletion(board)
                            }
                          />
                        </div>
                      ) : null}
                    </div>

                    {board.description ? (
                      <p className="board-card-description">
                        {board.description}
                      </p>
                    ) : (
                      <p className="board-card-description muted-text">
                        No description provided
                      </p>
                    )}

                    <dl className="board-metadata">
                      <div>
                        <dt>
                          <svg
                            aria-hidden="true"
                            className="board-metadata-icon"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle cx="12" cy="7" r="4" />
                            <path d="M4 21a8 8 0 0 1 16 0" />
                          </svg>
                          Owner
                        </dt>
                        <dd>{board.ownerDisplayName}</dd>
                      </div>

                      <div>
                        <dt className="access">
                          <svg
                            aria-hidden="true"
                            className="board-metadata-icon"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                          </svg>
                          Access
                        </dt>
                        <dd>
                          {isOwner
                            ? 'You own this board'
                            : 'Shared with you'}
                        </dd>
                      </div>

                      <div>
                        <dt className="created">
                          <svg
                            aria-hidden="true"
                            className="board-metadata-icon"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <rect
                              x="3"
                              y="5"
                              width="18"
                              height="16"
                              rx="2"
                            />
                            <path d="M16 3v4M8 3v4M3 10h18" />
                          </svg>
                          Created
                        </dt>
                        <dd>{formatDateTime(board.createdAt)}</dd>
                      </div>

                      <div>
                        <dt className="updated">
                          <svg
                            aria-hidden="true"
                            className="board-metadata-icon"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                          </svg>
                          Updated
                        </dt>
                        <dd>{formatDateTime(board.updatedAt)}</dd>
                      </div>
                    </dl>

                    <button
                      aria-expanded={selectedBoard?.id === board.id}
                      className="select-board-button"
                      type="button"
                      onClick={() =>
                        setSelectedBoard(
                          selectedBoard?.id === board.id ? null : board,
                        )
                      }
                    >
                      <span>
                        {selectedBoard?.id === board.id
                          ? 'Hide board details'
                          : 'View board details'}
                      </span>

                      <svg
                        aria-hidden="true"
                        className="select-board-button-icon"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <path
                          d={
                            selectedBoard?.id === board.id
                              ? 'M12 19V5M6 11l6-6 6 6'
                              : 'M5 12h14M13 6l6 6-6 6'
                          }
                        />
                      </svg>
                    </button>
                  </>
                )}
              </article>
            )
          })}
        </div>
      )}

      <Presence>
        {boardPendingDeletion ? (
          <ConfirmationDialog
            confirmLabel="Delete board"
            confirmingLabel="Deleting board..."
            description={
              <p>
                <strong>{boardPendingDeletion.name}</strong> and all
                of its columns and tasks will be permanently deleted
              </p>
            }
            isConfirming={
              deletingBoardId === boardPendingDeletion.id
            }
            onCancel={() => setBoardPendingDeletion(null)}
            onConfirm={() =>
              void handleDeleteBoard(boardPendingDeletion)
            }
            title="Delete board?"
            warning="This action cannot be undone"
          />
        ) : null}
      </Presence>

      {selectedBoard ? (
        <BoardDetail
          board={selectedBoard}
          isOwner={selectedBoard.ownerId === currentUser.id}
          profileRefreshKey={profileRefreshKey}
        />
      ) : null}
    </section>
  )
}
