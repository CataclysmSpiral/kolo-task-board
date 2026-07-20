package io.github.cataclysmspiral.engineeringboard.dto;

import java.util.List;

/**
 * WorkspaceSearchResponse groups accessible workspace matches by entity type.
 *
 * Returning all groups together allows the frontend to switch instantly
 * between All, Boards, Columns, and Tasks without repeating the search
 * request.
 */
public class WorkspaceSearchResponse {

    private final String query;
    private final List<BoardSearchResult> boards;
    private final List<ColumnSearchResult> columns;
    private final List<TaskSearchResult> tasks;

    public WorkspaceSearchResponse(
            String query,
            List<BoardSearchResult> boards,
            List<ColumnSearchResult> columns,
            List<TaskSearchResult> tasks
    ) {
        this.query = query;
        this.boards = List.copyOf(boards);
        this.columns = List.copyOf(columns);
        this.tasks = List.copyOf(tasks);
    }

    public String getQuery() {
        return query;
    }

    public List<BoardSearchResult> getBoards() {
        return boards;
    }

    public List<ColumnSearchResult> getColumns() {
        return columns;
    }

    public List<TaskSearchResult> getTasks() {
        return tasks;
    }
}
