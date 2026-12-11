import { useState } from 'react'
import { createBoard } from '../../api/boards'
import type { Board } from '../../types/board'

type CreateBoardFormProps = {
  onBoardCreated: (board: Board) => void
  onCancel: () => void
}

type FormStatus =
  | { type: 'idle' }
  | { type: 'submitting' }
  | { type: 'error'; message: string }

export function CreateBoardForm({
  onBoardCreated,
  onCancel,
}: CreateBoardFormProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<FormStatus>({ type: 'idle' })

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = name.trim()
    const trimmedDescription = description.trim()

    if (!trimmedName) {
      setStatus({ type: 'error', message: 'Board name is required' })
      return
    }

    if (trimmedName.length > 120) {
      setStatus({
        type: 'error',
        message: 'Board name must be at most 120 characters',
      })
      return
    }

    if (trimmedDescription.length > 500) {
      setStatus({
        type: 'error',
        message: 'Description must be at most 500 characters',
      })
      return
    }

    setStatus({ type: 'submitting' })

    try {
      const createdBoard = await createBoard({
        name: trimmedName,
        description: trimmedDescription || null,
      })

      onBoardCreated(createdBoard)
      setName('')
      setDescription('')
      setStatus({ type: 'idle' })
    } catch (error) {
      setStatus({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'An unknown error occurred while creating the board',
      })
    }
  }

  const isSubmitting = status.type === 'submitting'

  return (
    <form
      className="create-board-form"
      onSubmit={handleSubmit}
    >
      <div className="create-board-layout">
        <div
          className="create-board-section-icon"
          aria-hidden="true"
        >
          <svg fill="none" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M9 4v16" />
            <path d="M6 8h1M6 12h1M6 16h1" />
          </svg>
        </div>

<div className="create-board-content">
          <div className="form-header create-board-header">
            <p className="eyebrow">Board setup</p>
            <h3>Create new board</h3>
            <p className="create-board-description">
              Start a workspace for a project, team, or workflow
            </p>
          </div>

          <div className="create-board-fields">
            <div className="create-board-field-group">
              <div
                className="create-board-field-icon"
                aria-hidden="true"
              >
                <svg fill="none" viewBox="0 0 24 24">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <path d="M8 8h8M8 12h5M8 16h7" />
                </svg>
              </div>

              <label className="form-field create-board-name-field">
                <span>Board name</span>
                <input
                  autoFocus
                  disabled={isSubmitting}
                  maxLength={120}
                  name="name"
                  placeholder="e.g. Product roadmap"
                  type="text"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)

                    if (status.type === 'error') {
                      setStatus({ type: 'idle' })
                    }
                  }}
                />
              </label>
            </div>

            <div className="create-board-field-group description">
              <div
                className="create-board-field-icon"
                aria-hidden="true"
              >
                <svg fill="none" viewBox="0 0 24 24">
                  <path d="M6 3h9l4 4v14H6V3Z" />
                  <path d="M14 3v5h5M9 12h7M9 16h7" />
                </svg>
              </div>

              <label className="form-field create-board-description-field">
                <span>Description</span>
                <textarea
                  disabled={isSubmitting}
                  maxLength={500}
                  name="description"
                  placeholder="Optional details about this board"
                  rows={1}
                  value={description}
                  onChange={(event) => {
                    setDescription(event.target.value)

                    if (status.type === 'error') {
                      setStatus({ type: 'idle' })
                    }
                  }}
                />
              </label>
            </div>
          </div>

          {status.type === 'error' ? (
            <p className="form-error" role="alert">
              {status.message}
            </p>
          ) : null}

          <div className="create-board-actions">
            <button
              className="submit-button create-board-submit-button"
              disabled={isSubmitting}
              type="submit"
            >
              <svg
                aria-hidden="true"
                className="create-board-button-icon"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>

              {isSubmitting
                ? 'Creating board...'
                : 'Create board'}
            </button>

            <button
              className="create-board-cancel-button"
              disabled={isSubmitting}
              onClick={onCancel}
              type="button"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}
