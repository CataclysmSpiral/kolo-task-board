import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  addBoardMember,
  getBoardMembers,
  removeBoardMember,
} from '../../api/boardMembers'
import { OperationFeedbackMessage } from '../../components/OperationFeedbackMessage'
import { useOperationFeedback } from '../../hooks/useOperationFeedback'
import type { BoardMember } from '../../types/boardMember'

type BoardMembersPanelProps = {
  boardId: number
}

type MemberState =
  | { status: 'loading' }
  | { status: 'success'; members: BoardMember[] }
  | { status: 'error'; message: string }

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

/**
 * Displays the additional registered collaborators of an owned board.
 *
 * This component is rendered only for the authoritative board owner. The
 * backend independently enforces the same owner-only authorization boundary.
 */
export function BoardMembersPanel({
  boardId,
}: BoardMembersPanelProps) {
  const [state, setState] = useState<MemberState>({
    status: 'loading',
  })
  const [memberEmail, setMemberEmail] = useState('')
  const [isAddingMember, setIsAddingMember] = useState(false)
  const [removingUserAccountId, setRemovingUserAccountId] =
    useState<number | null>(null)
  const {
    feedback: memberFeedback,
    showSuccess: showMemberSuccess,
    showError: showMemberError,
    clearFeedback: clearMemberFeedback,
  } = useOperationFeedback()

  useEffect(() => {
    let ignoreResult = false

    async function loadMembers() {
      setState({ status: 'loading' })

      try {
        const members = await getBoardMembers(boardId)

        if (!ignoreResult) {
          setState({
            status: 'success',
            members,
          })
        }
      } catch (error) {
        if (!ignoreResult) {
          setState({
            status: 'error',
            message:
              error instanceof Error
                ? error.message
                : 'An unknown error occurred while loading members.',
          })
        }
      }
    }

    void loadMembers()

    return () => {
      ignoreResult = true
    }
  }, [boardId])

  async function handleAddMember(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    clearMemberFeedback()

    const normalizedEmail = memberEmail.trim()

    if (!normalizedEmail) {
      showMemberError('Member email is required.')
      return
    }

    setIsAddingMember(true)

    try {
      const createdMember = await addBoardMember(boardId, {
        email: normalizedEmail,
      })

      setState((currentState) => {
        if (currentState.status !== 'success') {
          return {
            status: 'success',
            members: [createdMember],
          }
        }

        const memberAlreadyExists = currentState.members.some(
          (member) =>
            member.membershipId === createdMember.membershipId,
        )

        if (memberAlreadyExists) {
          return currentState
        }

        return {
          status: 'success',
          members: [...currentState.members, createdMember],
        }
      })

      setMemberEmail('')
      showMemberSuccess(
        `${createdMember.displayName} was added to this board.`,
      )
    } catch (error) {
      showMemberError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while adding the member.',
      )
    } finally {
      setIsAddingMember(false)
    }
  }

  async function handleRemoveMember(
    member: BoardMember,
  ) {
    const shouldRemove = window.confirm(
      `Remove ${member.displayName} from this board?`,
    )

    if (!shouldRemove) {
      return
    }

    setRemovingUserAccountId(member.userAccountId)
    clearMemberFeedback()

    try {
      await removeBoardMember(
        boardId,
        member.userAccountId,
      )

      setState((currentState) => {
        if (currentState.status !== 'success') {
          return currentState
        }

        return {
          status: 'success',
          members: currentState.members.filter(
            (currentMember) =>
              currentMember.userAccountId !==
              member.userAccountId,
          ),
        }
      })

      showMemberSuccess(
        `${member.displayName} was removed from this board.`,
      )
    } catch (error) {
      showMemberError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while removing the member.',
      )
    } finally {
      setRemovingUserAccountId(null)
    }
  }

  return (
    <section
      className="board-members-panel"
      aria-label="Board membership management"
    >
      <div className="section-heading">
        <p className="eyebrow">Owner controls</p>
        <h3>Board members</h3>
        <p className="board-members-description">
          Manage the registered accounts that can collaborate on this board.
        </p>
      </div>

      <form
        className="board-member-form"
        onSubmit={(event) => void handleAddMember(event)}
      >
        <label className="form-field">
          <span>Registered account email</span>
          <input
            disabled={isAddingMember}
            maxLength={254}
            placeholder="member@example.com"
            type="email"
            value={memberEmail}
            onChange={(event) => {
              setMemberEmail(event.target.value)

              if (memberFeedback?.type === 'error') {
                clearMemberFeedback()
              }
            }}
          />
        </label>

        <OperationFeedbackMessage feedback={memberFeedback} />

        <button
          className="submit-button"
          disabled={isAddingMember}
          type="submit"
        >
          {isAddingMember ? 'Adding member...' : 'Add member'}
        </button>
      </form>

      {state.status === 'loading' ? (
        <p className="state-message">Loading board members...</p>
      ) : null}

      {state.status === 'error' ? (
        <div className="state-message error-message" role="alert">
          <strong>Could not load board members.</strong>
          <span>{state.message}</span>
        </div>
      ) : null}

      {state.status === 'success' && state.members.length === 0 ? (
        <p className="state-message">
          No additional members have access to this board.
        </p>
      ) : null}

      {state.status === 'success' && state.members.length > 0 ? (
        <ul className="board-member-list">
          {state.members.map((member) => (
            <li
              className="board-member-item"
              key={member.membershipId}
            >
              <div className="board-member-identity">
                <strong>{member.displayName}</strong>
                <span>{member.email}</span>
                <time dateTime={member.createdAt}>
                  Added {formatDateTime(member.createdAt)}
                </time>
              </div>

              <button
                className="danger-button small-button"
                disabled={
                  removingUserAccountId ===
                  member.userAccountId
                }
                type="button"
                onClick={() =>
                  void handleRemoveMember(member)
                }
              >
                {removingUserAccountId === member.userAccountId
                  ? 'Removing...'
                  : 'Remove'}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
