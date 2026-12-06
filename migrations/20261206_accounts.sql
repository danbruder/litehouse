-- Accounts (src/accounts.rs): people sign in to the admin UI with a
-- username and password instead of sharing the admin token. The admin
-- token stays as the machine credential (CLI, `lh connect`, local MCP) and
-- as the break-glass way in. Only hashes are stored: argon2id for
-- passwords, sha256 for session tokens.
CREATE TABLE user (
    id TEXT PRIMARY KEY NOT NULL,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    last_login_at INTEGER
);

CREATE TABLE user_session (
    id TEXT PRIMARY KEY NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    last_seen_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    user_agent TEXT
);

CREATE INDEX user_session_user ON user_session(user_id);

-- Who approved an MCP grant on the consent page (NULL: approved with the
-- admin token, or before accounts existed). Deleting a user revokes theirs.
ALTER TABLE oauth_code ADD COLUMN user_id TEXT;
ALTER TABLE oauth_token ADD COLUMN user_id TEXT;
