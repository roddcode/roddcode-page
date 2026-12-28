# Booking race

Twenty connections fight for 200 one-hour slots of a single professional: 2,000 attempts, picked at random. Then a query counts the hours that ended up with two patients.

It is a reduced model of a booking table, not the schema of any product.

## Results

One round, from [`result.json`](result.json), on PostgreSQL 17.4:

| Way of booking                                                | Hours with two patients |
| ------------------------------------------------------------- | ----------------------: |
| [Check, then insert](check-then-insert.sql)                   |                      15 |
| [Lock the conversation first](lock-conversation.sql)          |                      14 |
| [Exclusion constraint on the table](exclusion-constraint.sql) |                       0 |

The second one fails because each patient locks their own conversation. Nobody waits for anybody.

[`answers.json`](answers.json) goes further, with the median of five rounds: whether the pause between reading and writing matters, whether the number of connections does, and what [locking the professional](lock-professional.sql) and [serializable isolation](serializable.sql) cost.

## Run it

You need Node 24 and the PostgreSQL programs `initdb`, `pg_ctl`, `psql` and `pgbench`, with the `btree_gist` extension available. If they are not in your path, set `PG_BIN`.

```sh
PG_BIN=/usr/lib/postgresql/17/bin node experiments/booking-race/run.mjs
PG_BIN=/usr/lib/postgresql/17/bin node experiments/booking-race/answers.mjs strategies
```

The second script also takes `gaps` or `crowds`, or nothing to answer the three questions. Comparing strategies took seven minutes on a laptop, because locking the professional serves one patient at a time.

It creates a temporary cluster on port 54917 and deletes it at the end, so it never touches a database of yours. It overwrites the JSON files in this folder.

## What to expect

- **Your numbers will differ.** The slots are random and the race depends on your machine. What should hold is that the first two leave double bookings and the constraint leaves none.
- **The pause is artificial.** Each attempt waits between reading and writing: 2 ms in `run.mjs`, 20 ms when comparing strategies.
- **Slots are whole hours.** The constraint also refuses appointments that overlap in part, but this experiment does not try them.
- **Serializable does not retry.** PostgreSQL asks you to try again after a conflict. Here nobody does, so many hours stay empty.
