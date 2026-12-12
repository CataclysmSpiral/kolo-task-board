export type BoardSearchResult = {
  boardId: number
  boardName: string
  description: string | null
  ownerDisplayName: string
}

export type ColumnSearchResult = {
  columnId: number
  columnName: string
  boardId: number
  boardName: string
}

export type TaskSearchResult = {
  taskId: number
  taskTitle: string
  taskDescription: string | null
  columnId: number
  columnName: string
  boardId: number
  boardName: string
}

export type WorkspaceSearchResponse = {
  query: string
  boards: BoardSearchResult[]
  columns: ColumnSearchResult[]
  tasks: TaskSearchResult[]
}

export type WorkspaceSearchFilter =
  | 'all'
  | 'boards'
  | 'columns'
  | 'tasks'

export type WorkspaceSearchTarget = {
  boardId: number
  destination: 'board' | 'columns' | 'task'
  columnId?: number
  taskId?: number
}

export type WorkspaceSearchRequest =
  WorkspaceSearchTarget & {
    requestId: number
  }
