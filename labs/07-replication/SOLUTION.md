# Lab 7 — Solution notes

## Run it

From the repo root:

```bash
npm run 7-replication            # leader :5432, follower :5433, API :3000
npm run 7-replication:check      # in another terminal: bid, then read, 10 times
npm run 7-replication:lag        # follower lag in ms
npm run 7-replication:slow       # recreate follower with 3s apply delay
npm run 7-replication:down       # stop and wipe the databases
```

Expected with the fix, even with `:slow`: `0 of 10 reads did not show the user's own bid.`

## The bug

`getAuction` sent every read to the async follower. A user who had just bid read from a
replica that had not applied the leader's WAL yet, so their own bid was missing.

## The fix: read-your-own-writes, sticky by user

`src/server.ts`:

- On a successful `POST /auctions/:id/bids`, remember the writer:
  `recentWrites.set(userId, Date.now())` (user from `x-user-id`).
- On `GET /auctions/:id`, if that user wrote within the last 120 s, read from the **leader**;
  everyone else keeps reading from the follower.

Why a timestamp and not just a flag: the entry must expire, otherwise every user who ever bid
reads from the leader forever and the replica stops taking load. The window just has to be
longer than worst-case replication lag.

## Limits of this fix

- In-process `Map`: with 4 API copies behind a load balancer, the read may hit a copy that
  never saw the write. Fixes: sticky sessions, a shared store (Redis) for "last write" per
  user, or carry it with the client (cookie with the write timestamp / the leader's WAL LSN
  and only read from a follower that has replayed past it).
- Entries are never deleted, only ignored once stale. Fine for a lab; in production, evict
  (periodic sweep or a TTL cache).

## Observations

<!-- fill in: lag numbers and missed reads before/after FOLLOWER_DELAY=3s -->

## Answers

<!-- fill in: questions 1–5 from README.md, plus tasks 4 and 5 -->
