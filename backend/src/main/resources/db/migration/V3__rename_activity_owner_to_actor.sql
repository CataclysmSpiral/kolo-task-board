ALTER TABLE activity_events
    RENAME COLUMN owner_id TO actor_id;

ALTER TABLE activity_events
    RENAME CONSTRAINT fk_activity_events_owner
        TO fk_activity_events_actor;

ALTER INDEX idx_activity_events_owner_id
    RENAME TO idx_activity_events_actor_id;

ALTER INDEX idx_activity_events_owner_board_id
    RENAME TO idx_activity_events_actor_board_id;
