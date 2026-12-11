# DDIA labs

Hands-on labs for *Designing Data-Intensive Applications*.

Each lab is a small, runnable system that reproduces one problem from the book. The code in
each lab is the **solved** state; its `SOLUTION.md` records what I changed and why, and its
`README.md` holds the original exercise.

## Requirements

- Node 22.18+ (runs `.ts` files natively, no build step) — see `.nvmrc`
- Docker (labs that need databases bring their own `docker-compose.yml`)

## Setup

```bash
npm install
```

One install at the root covers every lab (npm workspaces).

## Labs

| # | Lab | Topic | Run | Test |
|---|-----|-------|-----|------|
| 7 | [Replication](labs/07-replication) | Leader/follower, replication lag, read-your-own-writes | `npm run 7-replication` | `npm run 7-replication:check` |

## Conventions

- Labs are isolated: own folder, own dependencies, own containers. Nothing shared at runtime,
  so labs never fight over ports or state.
- Root scripts are named `<n>-<lab>` and `<n>-<lab>:<task>` and delegate to the lab's own
  `package.json`.
- Each lab folder:
  - `README.md` — the exercise as given
  - `SOLUTION.md` — what I did, why, numbers observed, answers to the questions
  - `src/`, `scripts/`, `db/` — the code, in solved state

## Adding a lab

1. `mkdir labs/<nn>-<name>` with its own `package.json` (name `lab-<nn>-<name>`).
2. Add `<n>-<name>` scripts to the root `package.json` and a row to the table above.
3. `npm install` at the root.
