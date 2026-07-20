package io.github.cataclysmspiral.engineeringboard.dto;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;
import io.github.cataclysmspiral.engineeringboard.model.Task;

/**
 * TaskSearchResult represents one accessible task matched by workspace
 * search.
 */
public class TaskSearchResult {

    private final Long taskId;
    private final String taskTitle;
    private final String taskDescription;
    private final Long columnId;
    private final String columnName;
    private final Long boardId;
    private final String boardName;

    public TaskSearchResult(
            Long taskId,
            String taskTitle,
            String taskDescription,
            Long columnId,
            String columnName,
            Long boardId,
            String boardName
    ) {
        this.taskId = taskId;
        this.taskTitle = taskTitle;
        this.taskDescription = taskDescription;
        this.columnId = columnId;
        this.columnName = columnName;
        this.boardId = boardId;
        this.boardName = boardName;
    }

    /**
     * Creates a search result with its complete board and column path.
     *
     * @param task matched task with its column and board loaded
     * @return task search result
     */
    public static TaskSearchResult fromEntity(Task task) {
        BoardColumn column = task.getColumn();
        Board board = column.getBoard();

        return new TaskSearchResult(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                column.getId(),
                column.getName(),
                board.getId(),
                board.getName()
        );
    }

    public Long getTaskId() {
        return taskId;
    }

    public String getTaskTitle() {
        return taskTitle;
    }

    public String getTaskDescription() {
        return taskDescription;
    }

    public Long getColumnId() {
        return columnId;
    }

    public String getColumnName() {
        return columnName;
    }

    public Long getBoardId() {
        return boardId;
    }

    public String getBoardName() {
        return boardName;
    }
}
