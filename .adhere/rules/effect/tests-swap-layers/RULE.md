---
description: A test of an Effect service must call the service through its own layer, with the layers behind it replaced, never call a bare function and provide the services behind it one by one with `Effect.provideService`, or patch a module or a global.
threshold: 0.7
tests: only
include: {"names": ["*.ts", "*.tsx", "*.mts", "*.cts"], "content": ["from\\s+[\"'](?:effect|@effect)[\"'/]"]}
---

A test that goes through the service's layer checks what a caller gets, wiring
included, and keeps passing when the code inside is laid out differently. A
test that provides a function's dependencies one by one, or patches a module,
knows how the code is built and breaks with it.

A test of a pure function needs no layer, and one of the outermost server or
client can replace the network under it. Those are out of scope.

## Must

```ts
const layerAnswering = (quotes: ReadonlyArray<Quote>) =>
  Rates.layer.pipe(
    Layer.provide(Layer.succeed(RatesClient, { latest: () => Effect.succeed(quotes) })),
  );

it.effect("converts at the listed rate", () =>
  Effect.gen(function* () {
    const rates = yield* Rates;
    const converted = yield* rates.convert(Money.usd(10), "EUR");
    assert.deepStrictEqual(converted, Money.eur(9));
  }).pipe(Effect.provide(layerAnswering([{ currency: "EUR", rate: 0.9 }]))),
);
```

## Never

```ts
const convertWith = (quotes: unknown) =>
  convert(Money.usd(10), "EUR").pipe(
    Effect.provideService(HttpClient.HttpClient, answering(quotes)),
    Effect.provideService(Cache, { remember: ({ load }) => load }),
  );

test("converts at the listed rate", async () => {
  const converted = await Effect.runPromise(convertWith(QUOTES));
  expect(converted).toEqual(Money.eur(9));
});
```
