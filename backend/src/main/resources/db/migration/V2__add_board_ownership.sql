ALTER TABLE boards
    ADD COLUMN owner_id BIGINT;

ALTER TABLE activity_events
    ADD COLUMN owner_id BIGINT;

DO $$
DECLARE
    ownerless_board_count BIGINT;
    user_count BIGINT;
    existing_user_id BIGINT;
BEGIN
    SELECT COUNT(*)
    INTO ownerless_board_count
    FROM boards
    WHERE owner_id IS NULL;

    IF ownerless_board_count > 0 THEN
        SELECT COUNT(*), MIN(id)
        INTO user_count, existing_user_id
        FROM user_accounts;

        IF user_count <> 1 THEN
            RAISE EXCEPTION
                'Cannot assign ownership to % existing board(s): expected exactly one user account, found %.',
                ownerless_board_count,
                user_count;
        END IF;

        UPDATE boards
        SET owner_id = existing_user_id
        WHERE owner_id IS NULL;
    END IF;
END
$$;

DO $$
DECLARE
    ownerless_event_count BIGINT;
    user_count BIGINT;
    existing_user_id BIGINT;
BEGIN
    SELECT COUNT(*)
    INTO ownerless_event_count
    FROM activity_events
    WHERE owner_id IS NULL;

    IF ownerless_event_count > 0 THEN
        SELECT COUNT(*), MIN(id)
        INTO user_count, existing_user_id
        FROM user_accounts;

        IF user_count <> 1 THEN
            RAISE EXCEPTION
                'Cannot assign ownership to % existing activity event(s): expected exactly one user account, found %.',
                ownerless_event_count,
                user_count;
        END IF;

        UPDATE activity_events
        SET owner_id = existing_user_id
        WHERE owner_id IS NULL;
    END IF;
END
$$;

ALTER TABLE boards
    ALTER COLUMN owner_id SET NOT NULL;

ALTER TABLE activity_events
    ALTER COLUMN owner_id SET NOT NULL;

ALTER TABLE boards
    ADD CONSTRAINT fk_boards_owner
        FOREIGN KEY (owner_id)
        REFERENCES user_accounts (id);

ALTER TABLE activity_events
    ADD CONSTRAINT fk_activity_events_owner
        FOREIGN KEY (owner_id)
        REFERENCES user_accounts (id);

CREATE INDEX idx_boards_owner_id
    ON boards (owner_id);

CREATE INDEX idx_activity_events_owner_id
    ON activity_events (owner_id);

CREATE INDEX idx_activity_events_owner_board_id
    ON activity_events (owner_id, board_id);
