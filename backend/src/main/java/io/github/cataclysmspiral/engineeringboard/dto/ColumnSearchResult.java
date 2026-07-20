package io.github.cataclysmspiral.engineeringboard.dto;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;

/**
 * ColumnSearchResult represents one accessible board column matched by
 * workspace search.
 */
public class ColumnSearchResult {

    private final Long columnId;
    private final String columnName;
    private final Long boardId;
    private final String boardName;

    public ColumnSearchResult(
            Long columnId,
            String columnName,
            Long boardId,
            String boardName
    ) {
        this.columnId = columnId;
        this.columnName = columnName;
        this.boardId = boardId;
        this.boardName = boardName;
    }

    /**
     * Creates a search result with enough board context to open the matching
     * workspace.
     *
     * @param column matched column with its board loaded
     * @return column search result
     */
    public static ColumnSearchResult fromEntity(
            BoardColumn column
    ) {
        Board board = column.getBoard();

        return new ColumnSearchResult(
                column.getId(),
                column.getName(),
                board.getId(),
                board.getName()
        );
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
