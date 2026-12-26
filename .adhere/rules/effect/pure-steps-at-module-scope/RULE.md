---
description: A step of a service that uses none of its dependencies, such as checking that an answer is complete or converting it to another shape, must be a named function at module scope, never be written out inside a closure of the constructor.
threshold: 0.7
include: {"names": ["*.ts", "*.tsx", "*.mts", "*.cts"], "content": ["\\bLayer\\.effect\\b"]}
---

A constructor holds the closures that use what the service took. A check or a
conversion uses none of it, nor of the service's settings, so it can stand on
its own, with a name that says what it does and a test of its own. One short
expression, such as a cache key or a single field, is no step.

## Must

```ts
const isComplete = (days: ReadonlyArray<Reading>, month: Month) =>
  days.length === Month.length(month) && days.every(isInOrder);

const toReport = (days: ReadonlyArray<Reading>, month: Month): Report => ({
  month,
  mean: Number.mean(days.map(({ celsius }) => celsius)),
});

const make = Effect.gen(function* () {
  const archive = yield* WeatherArchive;
  const reports = yield* ReportCache;

  const summarize = Effect.fnUntraced(function* (month: Month) {
    const days = yield* archive.readings(month);
    if (!isComplete(days, month)) return yield* new MissingReadings({ month });
    return toReport(days, month);
  });

  const monthly = Effect.fn("Weather.monthly")((month: Month) =>
    reports.remember(month, summarize(month)),
  );

  return Weather.of({ monthly });
});
```

## Never

```ts
const make = Effect.gen(function* () {
  const archive = yield* WeatherArchive;
  const reports = yield* ReportCache;

  const summarize = Effect.fnUntraced(function* (month: Month) {
    const days = yield* archive.readings({ type: "month", month, unit: "celsius" });
    const isComplete =
      days.length === Month.length(month) &&
      days.every((day, index) => day.date === Month.day(month, index));
    if (!isComplete) return yield* new MissingReadings({ month });
    const total = days.reduce((sum, { celsius }) => sum + celsius, 0);
    return { month, mean: total / days.length };
  });

  const monthly = Effect.fn("Weather.monthly")((month: Month) =>
    reports.remember(month, summarize(month)),
  );

  return Weather.of({ monthly });
});
```
