// A user places a bid, then the page reloads right away and shows the auction.
// Does the user see their own bid? Repeats 10 times and counts.
const BASE = 'http://localhost:3000';
const auctionId = 1;
const userId = 'henri';
let missing = 0;

let amount = 0;

function bid(amount: number) {
  return fetch(`${BASE}/auctions/${auctionId}/bids`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-user-id': userId },
    body: JSON.stringify({ amount }),
  });
}

for (let i = 1; i <= 10; i++) {
  amount += 100;
  let placed = await bid(amount);
  if (placed.status === 409) {
    // Too low: the leader told us the real highest bid. Outbid it.
    amount = (await placed.json()).highest_bid + 100;
    placed = await bid(amount);
  }
  if (placed.status !== 201) {
    console.log(`#${i} bid ${amount}: POST failed with ${placed.status}`, await placed.text());
    continue;
  }
  const { bid_id } = await placed.json();

  const after = await (await fetch(`${BASE}/auctions/${auctionId}`, {
    headers: { 'x-user-id': userId },
  })).json();
  const seen = after.latest_bids?.some((b: any) => b.id === bid_id);
  if (!seen) missing++;
  console.log(`#${i} bid ${amount}: ${seen ? 'I see my bid' : 'MY BID IS MISSING'} (page shows highest_bid ${after.highest_bid})`);
}

console.log(`\n${missing} of 10 reads did not show the user's own bid.`);
