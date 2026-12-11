CREATE TABLE auctions (
  id          serial PRIMARY KEY,
  title       text NOT NULL,
  highest_bid integer NOT NULL DEFAULT 0,
  ends_at     timestamptz NOT NULL
);

CREATE TABLE bids (
  id         serial PRIMARY KEY,
  auction_id integer NOT NULL REFERENCES auctions(id),
  user_id    text NOT NULL,
  amount     integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX bids_auction_id_idx ON bids (auction_id, created_at DESC);

INSERT INTO auctions (title, highest_bid, ends_at) VALUES
  ('2018 VW Golf 1.5 TSI, 82,000 km', 9500, now() + interval '7 days'),
  ('2016 BMW 320d Touring, 140,000 km', 11200, now() + interval '7 days'),
  ('2020 Skoda Octavia Combi, 61,000 km', 14800, now() + interval '7 days');

-- Used by `npm run lag`: write a timestamp on the leader, time how long until the follower has it.
CREATE TABLE heartbeat (id integer PRIMARY KEY, n integer NOT NULL);
INSERT INTO heartbeat VALUES (1, 0);
