package io.github.cataclysmspiral.engineeringboard.dto;

import java.time.Instant;

import io.github.cataclysmspiral.engineeringboard.model.Board;
import io.github.cataclysmspiral.engineeringboard.model.UserAccount;

/**
 * BoardResponse represents board data returned by the REST API.
 *
 * The response includes safe ownership information without exposing the
 * owner's password hash or other authentication internals.
 */
public class BoardResponse {

    private Long id;
    private Long ownerId;
    private String ownerDisplayName;
    private String name;
    private String description;
    private Instant createdAt;
    private Instant updatedAt;

    public BoardResponse(
            Long id,
            Long ownerId,
            String ownerDisplayName,
            String name,
            String description,
            Instant createdAt,
            Instant updatedAt
    ) {
        this.id = id;
        this.ownerId = ownerId;
        this.ownerDisplayName = ownerDisplayName;
        this.name = name;
        this.description = description;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    /**
     * Transitional constructor retained while existing tests are migrated to
     * ownership-aware board fixtures.
     *
     * @param id board ID
     * @param name board name
     * @param description optional board description
     * @param createdAt board creation time
     * @param updatedAt board update time
     */
    public BoardResponse(
            Long id,
            String name,
            String description,
            Instant createdAt,
            Instant updatedAt
    ) {
        this(
                id,
                null,
                null,
                name,
                description,
                createdAt,
                updatedAt
        );
    }

    /**
     * Converts a Board entity into a safe API response.
     *
     * Owner null handling is temporary while existing test fixtures are
     * migrated. Persisted production boards will require an owner.
     *
     * @param board board entity from the database
     * @return board response suitable for the API
     */
    public static BoardResponse fromEntity(Board board) {
        UserAccount owner = board.getOwner();

        return new BoardResponse(
                board.getId(),
                owner == null ? null : owner.getId(),
                owner == null ? null : owner.getDisplayName(),
                board.getName(),
                board.getDescription(),
                board.getCreatedAt(),
                board.getUpdatedAt()
        );
    }

    public Long getId() {
        return id;
    }

    public Long getOwnerId() {
        return ownerId;
    }

    public String getOwnerDisplayName() {
        return ownerDisplayName;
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
