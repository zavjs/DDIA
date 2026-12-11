import pg from 'pg';

// Writes go here. There is only one leader.
export const leader = new pg.Pool({
  connectionString: 'postgres://app:app@localhost:5432/auctions',
  connectionTimeoutMillis: 2000,
});

// Reads go here. In production you would have several followers.
export const follower = new pg.Pool({
  connectionString: 'postgres://app:app@localhost:5433/auctions',
  connectionTimeoutMillis: 2000,
});

// Without these, a database that goes away crashes the whole process.
leader.on('error', (err) => console.error('leader pool:', err.message));
follower.on('error', (err) => console.error('follower pool:', err.message));
