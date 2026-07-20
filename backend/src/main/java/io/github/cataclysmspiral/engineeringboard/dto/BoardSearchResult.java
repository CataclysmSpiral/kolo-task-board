package io.github.cataclysmspiral.engineeringboard.dto;

import io.github.cataclysmspiral.engineeringboard.model.Board;

/**
 * BoardSearchResult represents one accessible board matched by workspace
 * search.
 */
public class BoardSearchResult {

    private final Long boardId;
    private final String boardName;
    private final String description;
    private final String ownerDisplayName;

    public BoardSearchResult(
            Long boardId,
            String boardName,
            String description,
            String ownerDisplayName
    ) {
        this.boardId = boardId;
        this.boardName = boardName;
        this.description = description;
        this.ownerDisplayName = ownerDisplayName;
    }

    /**
     * Creates a search result from an accessible board.
     *
     * @param board matched board with its owner loaded
     * @return board search result
     */
    public static BoardSearchResult fromEntity(Board board) {
        return new BoardSearchResult(
                board.getId(),
                board.getName(),
                board.getDescription(),
                board.getOwner().getDisplayName()
        );
    }

    public Long getBoardId() {
        return boardId;
    }

    public String getBoardName() {
        return boardName;
    }

    public String getDescription() {
        return description;
    }

    public String getOwnerDisplayName() {
        return ownerDisplayName;
    }
}
