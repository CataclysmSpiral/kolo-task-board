export type BoardMember = {
  membershipId: number
  userAccountId: number
  displayName: string
  email: string
  createdAt: string
}

export type AddBoardMemberRequest = {
  email: string
}
