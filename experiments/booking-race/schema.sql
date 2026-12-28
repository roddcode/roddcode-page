-- A reduced model of a booking table. It is not SoffIA's schema.
SET client_min_messages = warning;
CREATE EXTENSION IF NOT EXISTS btree_gist;
DROP TABLE IF EXISTS professional, conversation, booking_open, booking_guarded;
CREATE TABLE conversation (id int PRIMARY KEY, state text NOT NULL);
INSERT INTO conversation SELECT i, 'booking_confirmation' FROM generate_series(1, 20) i;
CREATE TABLE professional (id int PRIMARY KEY);
INSERT INTO professional VALUES (1);
CREATE TABLE booking_open (professional int, during tstzrange, conversation int);
CREATE TABLE booking_guarded (
  professional int,
  during tstzrange,
  conversation int,
  EXCLUDE USING gist (professional WITH =, during WITH &&)
);
