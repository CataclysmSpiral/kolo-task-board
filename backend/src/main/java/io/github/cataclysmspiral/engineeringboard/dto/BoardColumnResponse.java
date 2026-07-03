package io.github.cataclysmspiral.engineeringboard.dto;

import java.time.Instant;

import io.github.cataclysmspiral.engineeringboard.model.BoardColumn;

/**
 * BoardColumnResponse represents the JSON response sent to clients
 * when board column data is returned from the API.
 *
 * Using a response DTO keeps the API separate from the database entity.
 */
public class BoardColumnResponse {

    private Long id;
    private Long boardId;
    private String name;
    private Integer position;
    private Instant createdAt;
    private Instant updatedAt;

    public BoardColumnResponse(
            Long id,
            Long boardId,
            String name,
            Integer position,
            Instant createdAt,
            Instant updatedAt
    ) {
        this.id = id;
        this.boardId = boardId;
        this.name = name;
        this.position = position;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    /**
     * Converts a BoardColumn database entity into a BoardColumnResponse DTO.
     *
     * @param column the BoardColumn entity from the database
     * @return a BoardColumnResponse suitable for returning from the API
     */
    public static BoardColumnResponse fromEntity(BoardColumn column) {
        return new BoardColumnResponse(
                column.getId(),
                column.getBoard().getId(),
                column.getName(),
                column.getPosition(),
                column.getCreatedAt(),
                column.getUpdatedAt()
        );
    }

    public Long getId() {
        return id;
    }

    public Long getBoardId() {
        return boardId;
    }

    public String getName() {
        return name;
    }

    public Integer getPosition() {
        return position;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}