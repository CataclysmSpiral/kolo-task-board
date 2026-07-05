import { useState } from 'react'
import { createBoardColumn } from '../../api/columns'
import type { BoardColumn } from '../../types/column'

type CreateColumnFormProps = {
  boardId: number
  nextPosition: number
  onColumnCreated: (column: BoardColumn) => void
}

type FormStatus =
  | { type: 'idle' }
  | { type: 'submitting' }
  | { type: 'error'; message: string }

export function CreateColumnForm({
  boardId,
  nextPosition,
  onColumnCreated,
}: CreateColumnFormProps) {
  const [name, setName] = useState('')
  const [status, setStatus] = useState<FormStatus>({ type: 'idle' })

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = name.trim()

    if (!trimmedName) {
      setStatus({ type: 'error', message: 'Column name is required.' })
      return
    }

    if (trimmedName.length > 120) {
      setStatus({
        type: 'error',
        message: 'Column name must be at most 120 characters.',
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
            : 'An unknown error occurred while creating the column.',
      })
    }
  }

  const isSubmitting = status.type === 'submitting'

  return (
    <form className="create-column-form" onSubmit={handleSubmit}>
      <div className="form-header">
        <p className="eyebrow">Create workflow stage</p>
        <h3>New column</h3>
      </div>

      <label className="form-field">
        <span>Column name</span>
        <input
          maxLength={120}
          name="name"
          placeholder="Example: Review"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>

      {status.type === 'error' ? (
        <p className="form-error" role="alert">
          {status.message}
        </p>
      ) : null}

      <button className="submit-button" disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Creating column...' : 'Create column'}
      </button>
    </form>
  )
}