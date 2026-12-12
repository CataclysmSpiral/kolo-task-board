package io.github.cataclysmspiral.engineeringboard.dto;

/**
 * WorkspaceSummaryResponse reports how many boards, columns, and tasks the
 * authenticated user can access.
 *
 * The totals include boards the user owns and boards shared with the user.
 */
public class WorkspaceSummaryResponse {

    private final long boards;
    private final long columns;
    private final long tasks;

    public WorkspaceSummaryResponse(
            long boards,
            long columns,
            long tasks
    ) {
        this.boards = boards;
        this.columns = columns;
        this.tasks = tasks;
    }

    public long getBoards() {
        return boards;
    }

    public long getColumns() {
        return columns;
    }

    public long getTasks() {
        return tasks;
    }
}
