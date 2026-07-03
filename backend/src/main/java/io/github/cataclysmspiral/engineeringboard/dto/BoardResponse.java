package io.github.cataclysmspiral.engineeringboard.dto;

import java.time.Instant;

import io.github.cataclysmspiral.engineeringboard.model.Board;

/**
 * BoardResponse represents the JSON response sent to clients
 * when board data is returned from the API.
 *
 * Using a response DTO keeps the API separate from the database entity.
 * This gives us more control over what data is exposed to the frontend.
 */
public class BoardResponse {

    private Long id;
    private String name;
    private String description;
    private Instant createdAt;
    private Instant updatedAt;

    public BoardResponse(Long id, String name, String description, Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    /**
     * Converts a Board database entity into a BoardResponse DTO.
     *
     * @param board the Board entity from the database
     * @return a BoardResponse suitable for returning from the API
     */
    public static BoardResponse fromEntity(Board board) {
        return new BoardResponse(
                board.getId(),
                board.getName(),
                board.getDescription(),
                board.getCreatedAt(),
                board.getUpdatedAt()
        );
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}