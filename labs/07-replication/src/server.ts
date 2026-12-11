// Naive version: writes go to the leader, ALL reads go to the follower.
// This is the code you will break, then fix.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { leader, follower } from './db.ts';

const recentWrites = new Map<string, number>();

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<any> {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

// POST /auctions/:id/bids   body: { "amount": 10000 }   header: x-user-id
async function placeBid(auctionId: number, userId: string, amount: number) {
  const { rows } = await leader.query(
    `WITH bid AS (
       INSERT INTO bids (auction_id, user_id, amount) VALUES ($1, $2, $3) RETURNING *
     )
     UPDATE auctions SET highest_bid = (SELECT amount FROM bid)
     WHERE id = $1 AND highest_bid < $3
     RETURNING (SELECT id FROM bid) AS bid_id, highest_bid`,
    [auctionId, userId, amount],
  );
  if (rows[0]) return { ok: true, ...rows[0] };
  // Bid was not higher than the current one. Tell the caller the real highest bid.
  const current = await leader.query('SELECT highest_bid FROM auctions WHERE id = $1', [auctionId]);
  return { ok: false, highest_bid: current.rows[0]?.highest_bid };
}

// GET /auctions/:id
async function getAuction(auctionId: number, recentWrite: boolean = false) {
  const db = recentWrite ? leader : follower; // <- every read goes to the follower
  const auction = await db.query('SELECT * FROM auctions WHERE id = $1', [auctionId]);
  if (!auction.rows[0]) return null;
  const bids = await db.query(
    'SELECT id, user_id, amount, created_at FROM bids WHERE auction_id = $1 ORDER BY created_at DESC LIMIT 5',
    [auctionId],
  );
  return { ...auction.rows[0], latest_bids: bids.rows };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const userId = String(req.headers['x-user-id'] ?? 'anonymous');
  try {
    let m = url.pathname.match(/^\/auctions\/(\d+)\/bids$/);
    if (m && req.method === 'POST') {
      const { amount } = await readJson(req);
      const result = await placeBid(Number(m[1]), userId, Number(amount));
      recentWrites.set(userId, Date.now());
      const { ok, ...body } = result;
      return ok ? send(res, 201, body) : send(res, 409, { error: 'bid too low', ...body });
    }

    m = url.pathname.match(/^\/auctions\/(\d+)$/);
    if (m && req.method === 'GET') {
      const isActuallyRecent = (timestamp: number) => (Date.now() - timestamp) < 120000;
      const ts = recentWrites.get(userId);
      const hasRecentWrite = !!ts && isActuallyRecent(ts);
      const auction = await getAuction(Number(m[1]), hasRecentWrite);
      console.log('reading for ' + userId + ': hasRecentWrite -> ', hasRecentWrite);
      return auction ? send(res, 200, auction) : send(res, 404, { error: 'not found' });
    }

    send(res, 404, { error: 'not found' });
  } catch (err) {
    console.error(err);
    send(res, 500, { error: (err as Error).message });
  }
});

server.listen(3000, () => console.log('listening on http://localhost:3000'));
