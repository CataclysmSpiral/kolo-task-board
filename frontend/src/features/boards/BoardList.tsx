import { useEffect, useState } from 'react'
import { getBoards } from '../../api/boards'
import { CreateBoardForm } from './CreateBoardForm'
import { BoardDetail } from './BoardDetail'
import type { Board } from '../../types/board'

type BoardListState =
  | { status: 'loading' }
  | { status: 'success'; boards: Board[] }
  | { status: 'error'; message: string }

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function BoardList() {
  const [state, setState] = useState<BoardListState>({ status: 'loading' })
  const [selectedBoard, setSelectedBoard] = useState<Board | null>(null)

  useEffect(() => {
    let ignoreResult = false

    async function loadBoards() {
      try {
        const boards = await getBoards()

        if (!ignoreResult) {
          setState({ status: 'success', boards })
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
  }, [])

  function handleBoardCreated(board: Board) {
    setSelectedBoard(board)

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

      {state.boards.length === 0 ? (
        <p className="state-message">
          No boards exist yet. Create one from the backend API to see it here.
        </p>
      ) : (
        <div className="board-grid">
          {state.boards.map((board) => (
            <article
           className={
           selectedBoard?.id === board.id ? 'board-card selected' : 'board-card'
           }
           key={board.id}>
              <h3>{board.name}</h3>

              {board.description ? (
                <p>{board.description}</p>
              ) : (
                <p className="muted-text">No description provided.</p>
              )}

              <dl className="board-metadata">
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
            </article>
          ))}
        </div>
      )}
        {selectedBoard ? <BoardDetail board={selectedBoard} /> : null}
    </section>
  )
}
