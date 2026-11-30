-- Allow multiple NFC tags to point to the same gift item so two owners can
-- each have their own physical tag and device secret while sharing one gift.
ALTER TABLE tags DROP CONSTRAINT IF EXISTS tags_item_id_key;
CREATE INDEX IF NOT EXISTS idx_tags_item_id ON tags(item_id);
