import { useState } from 'react'
import { createBoardColumn } from '../../api/columns'
import type { BoardColumn } from '../../types/column'

type CreateColumnFormProps = {
  boardId: number
  nextPosition: number
  onColumnCreated: (column: BoardColumn) => void
  onCancel: () => void
}

type FormStatus =
  | { type: 'idle' }
  | { type: 'submitting' }
  | { type: 'error'; message: string }

export function CreateColumnForm({
  boardId,
  nextPosition,
  onColumnCreated,
  onCancel,
}: CreateColumnFormProps) {
  const [name, setName] = useState('')
  const [status, setStatus] = useState<FormStatus>({ type: 'idle' })

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = name.trim()

    if (!trimmedName) {
      setStatus({ type: 'error', message: 'Column name is required' })
      return
    }

    if (trimmedName.length > 120) {
      setStatus({
        type: 'error',
        message: 'Column name must be at most 120 characters',
      })
      return
    }

    setStatus({ type: 'submitting' })

    try {
      const createdColumn = await createBoardColumn(boardId, {
        name: trimmedName,
        position: nextPosition,
      })

      onColumnCreated(createdColumn)
      setName('')
      setStatus({ type: 'idle' })
    } catch (error) {
      setStatus({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'An unknown error occurred while creating the column',
      })
    }
  }

  const isSubmitting = status.type === 'submitting'

  return (
    <form
      className="create-column-form"
      tabIndex={-1}
      onSubmit={handleSubmit}
    >
      <div className="create-column-layout">
        <div
          className="create-column-section-icon"
          aria-hidden="true"
        >
          <svg fill="none" viewBox="0 0 24 24">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M9 4v16M15 4v16" />
          </svg>
        </div>

<div className="create-column-content">
          <div className="form-header create-column-header">
            <p className="eyebrow">Board workflow</p>
            <h3>Add new column</h3>
            <p className="create-column-description">
              Create a new stage for your board workflow
            </p>
          </div>

          <div className="create-column-control-row">
            <div
              className="create-column-field-icon"
              aria-hidden="true"
            >
              <svg fill="none" viewBox="0 0 24 24">
                <path d="M4 5h16M4 10h10M4 15h7" />
                <path d="M16 14v7M12.5 17.5h7" />
              </svg>
            </div>

            <label className="form-field create-column-name-field">
              <span>Column name</span>
              <input
                autoFocus
                disabled={isSubmitting}
                maxLength={120}
                name="name"
                placeholder="e.g. Review"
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

            <div className="create-column-actions">
              <button
                className="submit-button create-column-submit-button"
                disabled={isSubmitting}
                type="submit"
              >
                <svg
                  aria-hidden="true"
                  className="create-column-button-icon"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>

                {isSubmitting
                  ? 'Creating column...'
                  : 'Create column'}
              </button>

              <button
                className="create-column-cancel-button"
                disabled={isSubmitting}
                onClick={onCancel}
                type="button"
              >
                Cancel
              </button>
            </div>
          </div>

          {status.type === 'error' ? (
            <p className="form-error" role="alert">
              {status.message}
            </p>
          ) : null}
        </div>
      </div>
    </form>
  )
}
