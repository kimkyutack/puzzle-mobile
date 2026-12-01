ALTER TABLE garden_invitations ADD COLUMN friend_shared_at INTEGER;
-- A newer invitation replaces the previous one from the same friend.
CREATE TABLE garden_friend_invitations (
 id TEXT NOT NULL UNIQUE,
 owner_id TEXT NOT NULL REFERENCES garden_invitations(owner_id) ON DELETE CASCADE,
 recipient_id TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
 created_at INTEGER NOT NULL,
 read_at INTEGER,
 PRIMARY KEY(owner_id,recipient_id),
 CHECK(owner_id<>recipient_id)
);
CREATE INDEX garden_friend_inbox ON garden_friend_invitations(recipient_id,read_at,created_at);
