// How far behind is the follower, in milliseconds?
// Heartbeat trick (used in real systems too): write a number on the leader,
// then poll the follower until it shows that number. Ctrl+C to stop.
import { leader, follower } from '../src/db.ts';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

while (true) {
  try {
    const started = performance.now();
    const { rows } = await leader.query('UPDATE heartbeat SET n = n + 1 WHERE id = 1 RETURNING n');
    const n = rows[0].n;
    while (true) {
      const f = await follower.query('SELECT n FROM heartbeat WHERE id = 1');
      if (f.rows[0].n >= n) break;
      if (performance.now() - started > 15_000) throw new Error('follower did not catch up in 15 s');
      await sleep(10);
    }
    console.log(`follower is ${Math.round(performance.now() - started)} ms behind the leader`);
  } catch (err) {
    console.log('error:', (err as Error).message);
  }
  await sleep(1000);
}
