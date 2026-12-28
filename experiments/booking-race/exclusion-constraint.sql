-- PostgreSQL refuses an overlapping range while it writes. The loser gets zero rows.
\set slot random(1, 200)
\set me :client_id + 1
BEGIN;
SELECT state FROM conversation WHERE id = :me FOR UPDATE;
\sleep :gap ms
INSERT INTO booking_guarded VALUES (1, tstzrange('2026-01-01'::timestamptz + :slot * interval '1 hour', '2026-01-01'::timestamptz + (:slot + 1) * interval '1 hour'), :me)
ON CONFLICT DO NOTHING;
COMMIT;
