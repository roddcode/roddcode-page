-- Read, then write, asking PostgreSQL to behave as if everyone took turns.
\set slot random(1, 200)
\set me :client_id + 1
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT count(*) AS taken FROM booking_open
WHERE professional = 1 AND during && tstzrange('2026-01-01'::timestamptz + :slot * interval '1 hour', '2026-01-01'::timestamptz + (:slot + 1) * interval '1 hour') \gset
\sleep :gap ms
\if :taken = 0
INSERT INTO booking_open VALUES (1, tstzrange('2026-01-01'::timestamptz + :slot * interval '1 hour', '2026-01-01'::timestamptz + (:slot + 1) * interval '1 hour'), :me);
\endif
COMMIT;
