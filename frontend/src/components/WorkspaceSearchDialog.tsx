import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { searchWorkspace } from '../api/workspaceSearch'
import type {
  WorkspaceSearchFilter,
  WorkspaceSearchResponse,
  WorkspaceSearchTarget,
} from '../types/search'

type WorkspaceSearchDialogProps = {
  onClose: () => void
  onSelectResult: (
    target: WorkspaceSearchTarget,
  ) => void
}

type SearchState =
  | { status: 'idle' }
  | { status: 'loading' }
  | {
      status: 'success'
      response: WorkspaceSearchResponse
    }
  | {
      status: 'error'
      message: string
    }

type KeyboardSearchResult = {
  key: string
  target: WorkspaceSearchTarget
}

const SEARCH_FILTERS: {
  value: WorkspaceSearchFilter
  label: string
}[] = [
  { value: 'all', label: 'All' },
  { value: 'boards', label: 'Boards' },
  { value: 'columns', label: 'Columns' },
  { value: 'tasks', label: 'Tasks' },
]

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      className="workspace-search-close-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      className="workspace-search-input-icon"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  )
}

function ResultArrow() {
  return (
    <svg
      aria-hidden="true"
      className="workspace-search-result-arrow"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function getFocusableElements(
  container: HTMLElement,
): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      [
        'button:not([disabled])',
        'input:not([disabled])',
        '[href]',
        '[tabindex]:not([tabindex="-1"])',
      ].join(','),
    ),
  )
}

export function WorkspaceSearchDialog({
  onClose,
  onSelectResult,
}: WorkspaceSearchDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const requestIdRef = useRef(0)

  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] =
    useState<WorkspaceSearchFilter>('all')
  const [
    activeResultIndex,
    setActiveResultIndex,
  ] = useState(-1)
  const [state, setState] =
    useState<SearchState>({
      status: 'idle',
    })

  const normalizedQuery = query.trim()

  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'
    inputRef.current?.focus()

    return () => {
      document.body.style.overflow =
        previousOverflow
    }
  }, [])

  useEffect(() => {
    if (normalizedQuery.length < 2) {
      requestIdRef.current += 1
      setState({
        status: 'idle',
      })
      return
    }

    const currentRequestId =
      requestIdRef.current + 1

    requestIdRef.current =
      currentRequestId

    const timeoutId = window.setTimeout(
      async () => {
        setState({
          status: 'loading',
        })

        try {
          const response =
            await searchWorkspace(
              normalizedQuery,
            )

          if (
            requestIdRef.current ===
            currentRequestId
          ) {
            setState({
              status: 'success',
              response,
            })
          }
        } catch (error) {
          if (
            requestIdRef.current ===
            currentRequestId
          ) {
            setState({
              status: 'error',
              message:
                error instanceof Error
                  ? error.message
                  : 'Could not search the workspace. Please try again',
            })
          }
        }
      },
      250,
    )

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [normalizedQuery])

  const resultCounts = useMemo(() => {
    if (state.status !== 'success') {
      return {
        all: 0,
        boards: 0,
        columns: 0,
        tasks: 0,
      }
    }

    const {
      boards,
      columns,
      tasks,
    } = state.response

    return {
      all:
        boards.length +
        columns.length +
        tasks.length,
      boards: boards.length,
      columns: columns.length,
      tasks: tasks.length,
    }
  }, [state])

  const keyboardResults = useMemo<
    KeyboardSearchResult[]
  >(() => {
    if (state.status !== 'success') {
      return []
    }

    const results: KeyboardSearchResult[] = []

    if (
      activeFilter === 'all' ||
      activeFilter === 'boards'
    ) {
      results.push(
        ...state.response.boards.map(
          (board) => ({
            key: `board-${board.boardId}`,
            target: {
              boardId: board.boardId,
              destination: 'board' as const,
            },
          }),
        ),
      )
    }

    if (
      activeFilter === 'all' ||
      activeFilter === 'columns'
    ) {
      results.push(
        ...state.response.columns.map(
          (column) => ({
            key: `column-${column.columnId}`,
            target: {
              boardId: column.boardId,
              destination: 'columns' as const,
              columnId: column.columnId,
            },
          }),
        ),
      )
    }

    if (
      activeFilter === 'all' ||
      activeFilter === 'tasks'
    ) {
      results.push(
        ...state.response.tasks.map(
          (task) => ({
            key: `task-${task.taskId}`,
            target: {
              boardId: task.boardId,
              destination: 'task' as const,
              columnId: task.columnId,
              taskId: task.taskId,
            },
          }),
        ),
      )
    }

    return results
  }, [activeFilter, state])

  const activeResultKey =
    activeResultIndex >= 0
      ? keyboardResults[activeResultIndex]?.key ??
        null
      : null

  useEffect(() => {
    setActiveResultIndex(-1)
  }, [activeFilter, normalizedQuery, state])

  function handleBackdropClick(
    event: MouseEvent<HTMLDivElement>,
  ) {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  function handleDialogKeyDown(
    event: KeyboardEvent<HTMLDivElement>,
  ) {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }

    if (
      event.key === 'ArrowDown' ||
      event.key === 'ArrowUp'
    ) {
      if (keyboardResults.length === 0) {
        return
      }

      event.preventDefault()

      setActiveResultIndex(
        (currentIndex) => {
          if (event.key === 'ArrowDown') {
            return currentIndex >=
              keyboardResults.length - 1
              ? 0
              : currentIndex + 1
          }

          return currentIndex <= 0
            ? keyboardResults.length - 1
            : currentIndex - 1
        },
      )

      return
    }

    if (
      event.key === 'Enter' &&
      activeResultIndex >= 0
    ) {
      const activeResult =
        keyboardResults[activeResultIndex]

      if (activeResult) {
        event.preventDefault()
        selectResult(activeResult.target)
      }

      return
    }

    if (
      event.key !== 'Tab' ||
      !dialogRef.current
    ) {
      return
    }

    const focusableElements =
      getFocusableElements(dialogRef.current)

    if (focusableElements.length === 0) {
      event.preventDefault()
      return
    }

    const firstElement =
      focusableElements[0]
    const lastElement =
      focusableElements[
        focusableElements.length - 1
      ]

    if (
      event.shiftKey &&
      document.activeElement === firstElement
    ) {
      event.preventDefault()
      lastElement.focus()
      return
    }

    if (
      !event.shiftKey &&
      document.activeElement === lastElement
    ) {
      event.preventDefault()
      firstElement.focus()
    }
  }

  function selectResult(
    target: WorkspaceSearchTarget,
  ) {
    onSelectResult(target)
    onClose()
  }

  const showsBoards =
    activeFilter === 'all' ||
    activeFilter === 'boards'
  const showsColumns =
    activeFilter === 'all' ||
    activeFilter === 'columns'
  const showsTasks =
    activeFilter === 'all' ||
    activeFilter === 'tasks'

  const activeFilterCount =
    resultCounts[activeFilter]

  return (
    <div
      className="workspace-search-backdrop"
      onMouseDown={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        aria-labelledby="workspace-search-title"
        aria-modal="true"
        className="workspace-search-dialog"
        role="dialog"
        onKeyDown={handleDialogKeyDown}
      >
        <div className="workspace-search-header">
          <div>
            <span className="workspace-search-eyebrow">
              Workspace search
            </span>

            <h2 id="workspace-search-title">
              Find your work
            </h2>

            <p>
              Search accessible boards,
              columns, and tasks
            </p>
          </div>

          <button
            aria-label="Close workspace search"
            className="workspace-search-close"
            type="button"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>

        <div
          aria-label="Search result filters"
          className="workspace-search-filters"
          role="group"
        >
          {SEARCH_FILTERS.map((filter) => (
            <button
              aria-pressed={
                activeFilter === filter.value
              }
              className={
                activeFilter === filter.value
                  ? 'active'
                  : undefined
              }
              key={filter.value}
              type="button"
              onClick={() =>
                setActiveFilter(filter.value)
              }
            >
              <span>{filter.label}</span>

              {state.status === 'success' ? (
                <span
                  aria-hidden="true"
                  className="workspace-search-filter-count"
                >
                  {resultCounts[filter.value]}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="workspace-search-field">
          <SearchIcon />

          <input
            ref={inputRef}
            aria-label="Search boards, columns, and tasks"
            aria-activedescendant={
              activeResultKey ?? undefined
            }
            aria-controls="workspace-search-results"
            maxLength={120}
            placeholder="Search boards, columns, and tasks..."
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
            }}
          />

          {query ? (
            <button
              className="workspace-search-clear"
              type="button"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
            >
              Clear
            </button>
          ) : null}
        </div>

        <div
          aria-live="polite"
          className="workspace-search-content"
        >
          {normalizedQuery.length < 2 ? (
            <div className="workspace-search-empty">
              <strong>
                Search your workspace
              </strong>
              <span>
                Enter at least 2 characters
                to find accessible work.
              </span>
            </div>
          ) : null}

          {state.status === 'loading' ? (
            <div className="workspace-search-loading">
              Searching workspace...
            </div>
          ) : null}

          {state.status === 'error' ? (
            <div
              className="workspace-search-error"
              role="alert"
            >
              {state.message}
            </div>
          ) : null}

          {state.status === 'success' &&
          activeFilterCount === 0 ? (
            <div className="workspace-search-empty">
              <strong>
                No matching{' '}
                {activeFilter === 'all'
                  ? 'results'
                  : activeFilter}
              </strong>
              <span>
                Try another search or choose
                a different filter.
              </span>
            </div>
          ) : null}

          {state.status === 'success' &&
          activeFilterCount > 0 ? (
            <div
              className="workspace-search-results"
              id="workspace-search-results"
            >
              {showsBoards &&
              state.response.boards.length > 0 ? (
                <section>
                  <div className="workspace-search-group-heading">
                    <h3>Boards</h3>
                    <span>
                      {state.response.boards.length}
                    </span>
                  </div>

                  <div className="workspace-search-result-list">
                    {state.response.boards.map(
                      (board) => (
                        <button
                          className={[
                            'workspace-search-result',
                            activeResultKey ===
                            `board-${board.boardId}`
                              ? 'keyboard-active'
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          id={`board-${board.boardId}`}
                          key={`board-${board.boardId}`}
                          type="button"
                          onClick={() =>
                            selectResult({
                              boardId: board.boardId,
                              destination: 'board',
                            })
                          }
                        >
                          <span>
                            <strong>
                              {board.boardName}
                            </strong>
                            <small>
                              Owned by{' '}
                              {board.ownerDisplayName}
                            </small>
                            {board.description ? (
                              <span>
                                {board.description}
                              </span>
                            ) : null}
                          </span>

                          <ResultArrow />
                        </button>
                      ),
                    )}
                  </div>
                </section>
              ) : null}

              {showsColumns &&
              state.response.columns.length > 0 ? (
                <section>
                  <div className="workspace-search-group-heading">
                    <h3>Columns</h3>
                    <span>
                      {state.response.columns.length}
                    </span>
                  </div>

                  <div className="workspace-search-result-list">
                    {state.response.columns.map(
                      (column) => (
                        <button
                          className={[
                            'workspace-search-result',
                            activeResultKey ===
                            `column-${column.columnId}`
                              ? 'keyboard-active'
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          id={`column-${column.columnId}`}
                          key={`column-${column.columnId}`}
                          type="button"
                          onClick={() =>
                            selectResult({
                              boardId: column.boardId,
                              destination: 'columns',
              columnId: column.columnId,
                            })
                          }
                        >
                          <span>
                            <strong>
                              {column.columnName}
                            </strong>
                            <small>
                              In {column.boardName}
                            </small>
                          </span>

                          <ResultArrow />
                        </button>
                      ),
                    )}
                  </div>
                </section>
              ) : null}

              {showsTasks &&
              state.response.tasks.length > 0 ? (
                <section>
                  <div className="workspace-search-group-heading">
                    <h3>Tasks</h3>
                    <span>
                      {state.response.tasks.length}
                    </span>
                  </div>

                  <div className="workspace-search-result-list">
                    {state.response.tasks.map(
                      (task) => (
                        <button
                          className={[
                            'workspace-search-result',
                            activeResultKey ===
                            `task-${task.taskId}`
                              ? 'keyboard-active'
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          id={`task-${task.taskId}`}
                          key={`task-${task.taskId}`}
                          type="button"
                          onClick={() =>
                            selectResult({
                              boardId: task.boardId,
                              destination: 'task',
              columnId: task.columnId,
              taskId: task.taskId,
                            })
                          }
                        >
                          <span>
                            <strong>
                              {task.taskTitle}
                            </strong>
                            <small>
                              {task.boardName}
                              {' / '}
                              {task.columnName}
                            </small>
                            {task.taskDescription ? (
                              <span>
                                {task.taskDescription}
                              </span>
                            ) : null}
                          </span>

                          <ResultArrow />
                        </button>
                      ),
                    )}
                  </div>
                </section>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
