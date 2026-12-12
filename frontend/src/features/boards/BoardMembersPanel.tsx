import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  addBoardMember,
  getBoardMembers,
  removeBoardMember,
} from '../../api/boardMembers'
import { ConfirmationDialog } from '../../components/ConfirmationDialog'
import { Presence } from '../../components/Presence'
import { OperationFeedbackMessage } from '../../components/OperationFeedbackMessage'
import { useOperationFeedback } from '../../hooks/useOperationFeedback'
import type { BoardMember } from '../../types/boardMember'

type BoardMembersPanelProps = {
  boardId: number
  profileRefreshKey?: number
  onMembersChange?: (members: BoardMember[]) => void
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

function getMemberInitials(displayName: string): string | null {
  const nameParts = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (nameParts.length === 0) {
    return null
  }

  if (nameParts.length === 1) {
    return nameParts[0].slice(0, 2).toUpperCase()
  }

  return (
    nameParts[0].charAt(0) +
    nameParts[nameParts.length - 1].charAt(0)
  ).toUpperCase()
}

/**
 * Displays the additional registered collaborators of an owned board.
 *
 * This component is rendered only for the authoritative board owner. The
 * backend independently enforces the same owner-only authorization boundary.
 */
export function BoardMembersPanel({
  boardId,
  profileRefreshKey = 0,
  onMembersChange,
}: BoardMembersPanelProps) {
  const [state, setState] = useState<MemberState>({
    status: 'loading',
  })
  const [memberEmail, setMemberEmail] = useState('')
  const [isAddingMember, setIsAddingMember] = useState(false)
  const [removingUserAccountId, setRemovingUserAccountId] =
    useState<number | null>(null)
  const [memberPendingRemoval, setMemberPendingRemoval] =
    useState<BoardMember | null>(null)
  const {
    feedback: memberFeedback,
    showSuccess: showMemberSuccess,
    showError: showMemberError,
    clearFeedback: clearMemberFeedback,
  } = useOperationFeedback()

  useEffect(() => {
    if (state.status === 'success') {
      onMembersChange?.(state.members)
    }
  }, [state, onMembersChange])

  useEffect(() => {
    let ignoreResult = false

    async function loadMembers() {
      setState((currentState) =>
        currentState.status === 'success'
          ? currentState
          : { status: 'loading' },
      )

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
          setState((currentState) => {
            if (currentState.status === 'success') {
              return currentState
            }

            return {
              status: 'error',
              message:
                error instanceof Error
                  ? error.message
                  : 'An unknown error occurred while loading members',
            }
          })
        }
      }
    }

    void loadMembers()

    return () => {
      ignoreResult = true
    }
  }, [boardId, profileRefreshKey])

  async function handleAddMember(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()
    clearMemberFeedback()

    const normalizedEmail = memberEmail.trim()

    if (!normalizedEmail) {
      showMemberError('Member email is required')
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
      showMemberSuccess('Member added', 'create')
    } catch (error) {
      showMemberError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while adding the member',
      )
    } finally {
      setIsAddingMember(false)
    }
  }

  async function handleRemoveMember(
    member: BoardMember,
  ) {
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

      setMemberPendingRemoval(null)
      showMemberSuccess('Member removed', 'delete')
    } catch (error) {
      showMemberError(
        error instanceof Error
          ? error.message
          : 'An unknown error occurred while removing the member',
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
      <div className="board-members-layout">
        <div
          className="board-members-section-icon"
          aria-hidden="true"
        >
          <svg fill="none" viewBox="0 0 24 24">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </div>

<div className="board-members-content">
          <div className="section-heading board-members-heading">
            <p className="eyebrow">Board members</p>
            <h3>Collaborators</h3>
            <p className="board-members-description">
              Invite registered teammates to collaborate on this board
            </p>
          </div>

          <form
            className="board-member-form"
            onSubmit={(event) => void handleAddMember(event)}
          >
            <div
              className="board-member-form-icon"
              aria-hidden="true"
            >
              <svg fill="none" viewBox="0 0 24 24">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </div>

            <label className="form-field board-member-email-field">
              <span>Invite by email</span>
              <input
                disabled={isAddingMember}
                maxLength={254}
                placeholder="Enter a registered email address"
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

            <button
              className="submit-button board-member-invite-button"
              disabled={isAddingMember}
              type="submit"
            >
              <svg
                aria-hidden="true"
                className="board-member-button-icon"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path d="M15 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="8" cy="7" r="4" />
                <path d="M19 8v6M16 11h6" />
              </svg>

              {isAddingMember
                ? 'Inviting member...'
                : 'Invite member'}
            </button>

            <OperationFeedbackMessage feedback={memberFeedback} />
          </form>

          {state.status === 'loading' ? (
            <p className="state-message">Loading board members...</p>
          ) : null}

          {state.status === 'error' ? (
            <div className="state-message error-message" role="alert">
              <strong>Could not load board members</strong>
              <span>{state.message}</span>
            </div>
          ) : null}

          {state.status === 'success' && state.members.length === 0 ? (
            <p className="state-message">
              No additional members have access to this board
            </p>
          ) : null}

          {state.status === 'success' && state.members.length > 0 ? (
            <ul className="board-member-list">
              {state.members.map((member) => {
                const memberInitials =
                  getMemberInitials(member.displayName)

                return (
                  <li
                    className="board-member-item"
                    key={member.membershipId}
                  >
                    <div
                      className="board-member-avatar"
                      aria-hidden="true"
                    >
                      {memberInitials ? (
                        <span>{memberInitials}</span>
                      ) : (
                        <svg fill="none" viewBox="0 0 24 24">
                          <path d="M20 21a8 8 0 0 0-16 0" />
                          <circle cx="12" cy="7" r="4" />
                        </svg>
                      )}
                    </div>

                    <div className="board-member-identity">
                      <strong>{member.displayName}</strong>
                      <span>{member.email}</span>

                      <time dateTime={member.createdAt}>
                        <svg
                          aria-hidden="true"
                          className="board-member-date-icon"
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

                        Joined {formatDateTime(member.createdAt)}
                      </time>
                    </div>

                    <button
                      className="danger-button board-member-remove-button"
                      disabled={
                        removingUserAccountId ===
                        member.userAccountId
                      }
                      type="button"
                      onClick={() =>
                        setMemberPendingRemoval(member)
                      }
                    >
                      <svg
                        aria-hidden="true"
                        className="board-member-button-icon"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <path d="M14 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="7.5" cy="7" r="4" />
                        <path d="m17 11 5 5M22 11l-5 5" />
                      </svg>

                      {removingUserAccountId === member.userAccountId
                        ? 'Removing access...'
                        : 'Remove access'}
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </div>
      </div>

      <Presence>
        {memberPendingRemoval ? (
          <ConfirmationDialog
            confirmLabel="Remove member"
            confirmingLabel="Removing member..."
            description={
              <p>
                <strong>{memberPendingRemoval.displayName}</strong> will
                immediately lose access to this board
              </p>
            }
            isConfirming={
              removingUserAccountId ===
              memberPendingRemoval.userAccountId
            }
            onCancel={() => setMemberPendingRemoval(null)}
            onConfirm={() =>
              void handleRemoveMember(memberPendingRemoval)
            }
            title="Remove board member?"
            warning={
              'The member will no longer receive board updates or be able to open this board'
            }
          />
        ) : null}
      </Presence>
    </section>
  )
}
