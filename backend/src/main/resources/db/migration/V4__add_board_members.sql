CREATE TABLE board_members (
    id BIGSERIAL PRIMARY KEY,
    board_id BIGINT NOT NULL,
    user_account_id BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_board_members_board
        FOREIGN KEY (board_id)
        REFERENCES boards (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_board_members_user_account
        FOREIGN KEY (user_account_id)
        REFERENCES user_accounts (id)
        ON DELETE CASCADE,

    CONSTRAINT uk_board_members_board_user
        UNIQUE (board_id, user_account_id)
);

CREATE INDEX idx_board_members_user_account_id
    ON board_members (user_account_id);
