---
description: Effect code that polls, waits between tries, or tries again must give a `Schedule` to `Effect.repeat` or `Effect.retry`, never write a loop that sleeps, counts its tries, or compares the clock with a deadline.
include: {"names": ["*.ts", "*.mts", "*.cts"], "content": ["from\\s+[\"'](?:effect|@effect)[\"'/]"]}
---

A schedule says how often and for how long in one value. A loop spreads the
same thing over a deadline, a condition, a sleep, and a variable that is
assigned again, and each of them can be wrong on its own.

A loop over items, such as pages of an API, is not about time, and is out of
scope. So is code that uses no Effect.

## Must

```ts
const settled = (job: JobId, wait: Duration.Input) =>
  jobs.status(job).pipe(
    Effect.repeat({
      while: ({ isRunning }) => isRunning,
      schedule: Schedule.spaced("1 second").pipe(Schedule.upTo({ duration: wait })),
    }),
  );
```

## Never

```ts
const settled = Effect.fnUntraced(function* (job: JobId, seconds: number) {
  const until = (yield* Clock.currentTimeMillis) + seconds * 1_000;
  let status = yield* jobs.status(job);
  while (status.isRunning && (yield* Clock.currentTimeMillis) < until) {
    yield* Effect.sleep("1 second");
    status = yield* jobs.status(job);
  }
  return status;
});
```
