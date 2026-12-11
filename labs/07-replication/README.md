# Lab 7: "I placed a bid and it disappeared"

Support says: "Users bid, the page reloads, and their bid isn't there. A few
seconds later it shows up. Some think the bid failed and bid again."

Last month the team moved all reads to a Postgres follower (a read replica) to
take load off the leader. Writes still go to the leader. This lab is that setup,
on your machine: one leader, one follower, a small auction API.

## Read
- DDIA chapter 5 (the replication chapter): "Leaders and Followers" and
  "Problems with Replication Lag". For this lab, the read-your-own-writes part
  matters most. Skip multi-leader and leaderless for now.
- [Postgres: log-shipping standby servers](https://www.postgresql.org/docs/17/warm-standby.html):
  only 26.2.5 "Streaming Replication" and 26.2.8 "Synchronous Replication".
- How real Node apps do it: [TypeORM replication](https://typeorm.io/docs/data-source/multiple-data-sources)
  (what NestJS apps usually use: SELECTs go to "slaves", writes to "master") and
  [Prisma read replicas](https://prisma.io/docs/orm/prisma-client/setup-and-configuration/read-replicas)
  (look at `$primary()`).
- How Rails solves this lab's bug: [Rails multiple databases, automatic role switching](https://guides.rubyonrails.org/v7.2/active_record_multiple_databases.html).
  Read it after you fix the bug yourself.

## Notes should answer
1. What does the follower get from the leader, and when? (Hint: Postgres calls it the WAL.)
2. Synchronous vs asynchronous follower: what does the leader wait for in each,
   and what do you gain and lose?
3. What is replication lag? Name two things that make it grow.
4. Read-your-own-writes: what does the user see when it breaks? Two ways to fix it.
5. The leader dies. What has to happen so writes work again, and what can be
   lost if the follower was async?

## Setup
Needs Docker and Node 22.18+.

    npm install
    docker compose up -d        # leader on port 5432, follower on 5433
    npm start                   # API on port 3000

If you need a clean start: `docker compose down -v`, then `up -d` again.

## Tasks (you write the code)

1. **Look at it.** Connect to the leader (`docker compose exec leader psql -U app -d auctions`)
   and run `SELECT * FROM pg_stat_replication;`. Is the follower sync or async?
   Then connect to the follower (`docker compose exec follower psql -U app -d auctions`),
   run `SELECT pg_is_in_recovery();`, and try to insert a bid there. What happens?

2. **Break it.** Two terminals: `npm run lag` and `npm run check`. Write down the
   lag and how many of 10 reads missed the user's bid. Then make the follower slow:

       FOLLOWER_DELAY=3s docker compose up -d

   Run both again and write down the numbers. Look at `getAuction` in
   `src/server.ts`: explain the bug in one sentence.

3. **Fix it: read your own writes.** Change the server so a user who just bid
   always sees their bid, while everyone else keeps reading from the follower.
   You decide: what to remember after a write, where to keep it, and for how long.
   Done when `npm run check` says 0 of 10 with `FOLLOWER_DELAY=3s`.
   Then answer: you run 4 copies of this API behind a load balancer. Does your
   fix still work? If not, what would you change?

4. **Kill the leader.** `docker compose stop leader`. Bid and read with curl:

       curl -X POST localhost:3000/auctions/1/bids -H 'x-user-id: henri' -d '{"amount": 99000}'
       curl localhost:3000/auctions/1

   Which works and which fails? Make the failing one return a clear 503 instead
   of a 500. Then promote the follower to be the new leader:

       docker compose exec follower psql -U app -d auctions -c "SELECT pg_promote();"

   What would the API need to change to send writes there? (Just answer; no code.)
   Clean start afterwards: `docker compose down -v && docker compose up -d`.

5. **Stretch: make the follower synchronous.** On the leader:

       ALTER SYSTEM SET synchronous_standby_names = '*';
       SELECT pg_reload_conf();

   Bid with curl and time it. Then `docker compose stop follower` and bid again.
   What happens, and why do real setups keep most followers async?
   (Undo: `ALTER SYSTEM RESET ALL; SELECT pg_reload_conf();`)

## Then answer, out loud
"How would you scale reads, and what goes wrong?" Use this lab as your example:
the setup, the bug you saw (with your numbers), your fix, what happens when the
leader dies, and where TypeORM or Prisma would do the same routing for you.
