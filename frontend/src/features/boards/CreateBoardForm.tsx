import { useState } from 'react'
import { createBoard } from '../../api/boards'
import type { Board } from '../../types/board'

type CreateBoardFormProps = {
  onBoardCreated: (board: Board) => void
}

type FormStatus =
  | { type: 'idle' }
  | { type: 'submitting' }
  | { type: 'error'; message: string }

export function CreateBoardForm({ onBoardCreated }: CreateBoardFormProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<FormStatus>({ type: 'idle' })

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = name.trim()
    const trimmedDescription = description.trim()

    if (!trimmedName) {
      setStatus({ type: 'error', message: 'Board name is required.' })
      return
    }

    if (trimmedName.length > 120) {
      setStatus({
        type: 'error',
        message: 'Board name must be at most 120 characters.',
      })
      return
    }

    if (trimmedDescription.length > 500) {
      setStatus({
        type: 'error',
        message: 'Description must be at most 500 characters.',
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
            : 'An unknown error occurred while creating the board.',
      })
    }
  }

  const isSubmitting = status.type === 'submitting'

  return (
    <form className="create-board-form" onSubmit={handleSubmit}>
      <div className="form-header">
        <p className="eyebrow">Create from browser</p>
        <h3>New board</h3>
      </div>

      <label className="form-field">
        <span>Board name</span>
        <input
          maxLength={120}
          name="name"
          placeholder="Example: Frontend Integration Board"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>

      <label className="form-field">
        <span>Description</span>
        <textarea
          maxLength={500}
          name="description"
          placeholder="Optional short description for this board"
          rows={4}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </label>

      {status.type === 'error' ? (
        <p className="form-error" role="alert">
          {status.message}
        </p>
      ) : null}

      <button className="submit-button" disabled={isSubmitting} type="submit">
        {isSubmitting ? 'Creating board...' : 'Create board'}
      </button>
    </form>
  )
}