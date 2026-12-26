---
description: A service that answers questions of the domain must reach an external HTTP API or SDK through a client of its own, a separate service or module, never hold the transport itself, which is how a request is sent and decoded, its timeout, its retries and backoff, and the mapping of its errors.
include: {"names": ["*.ts", "*.tsx", "*.mts", "*.cts"], "content": ["from\\s+[\"'](?:effect|@effect)[\"'/]"]}
---

A reader who wants to know which exchange rate the service picks should not
have to read past a retry schedule to find out. The client is one module that
knows the address, how a request is sent, how long to wait, when to try again,
and what an unanswered request is called. The service asks it a question and
decides what the answer means.

A file breaks the rule when it does both: it sends requests with a timeout, a
retry or an error mapping, and it also decides something about the domain,
such as which market is open, whether an answer is complete, or what to keep in
a cache.

These do not break the rule:

- The client itself: a module whose operations each send one request and give
  back its decoded answer. Timeouts, retries, and error mapping belong there.
- A store over a client that is already a service, such as `SqlClient` or a
  key-value namespace, that turns its errors into one of its own.
- A script, a smoke check, or a deploy step that calls an address to see whether
  it answers. It is no service.
- A retry of the domain's own, such as looking again for a record that was
  written a moment ago.

## Must

```ts
// RatesClient.ts: how the API is asked.
const make = Effect.gen(function* () {
  const http = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);

  const latest = Effect.fn("RatesClient.latest")(
    (base: Currency) =>
      http.get(`${API_URL}/latest/${base}`).pipe(
        Effect.flatMap(HttpClientResponse.schemaBodyJson(Quotes)),
      ),
    Effect.timeout("10 seconds"),
    Effect.retry({ times: 2, schedule: Schedule.exponential("1 second") }),
    Effect.mapError((cause) => new RatesUnavailable({ cause })),
  );

  return RatesClient.of({ latest });
});

// Rates.ts: what the answer means.
const make = Effect.gen(function* () {
  const client = yield* RatesClient;

  const convert = Effect.fn("Rates.convert")(function* (amount: Money, to: Currency) {
    const quotes = yield* client.latest(amount.currency);
    const rate = yield* rateFor(quotes, to);
    return Money.scale(amount, rate, to);
  });

  return Rates.of({ convert });
});
```

## Never

```ts
// Rates.ts: how the API is asked and what the answer means, in one place.
const make = Effect.gen(function* () {
  const http = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);

  const ask = <A, I>(path: string, answer: Schema.Codec<A, I>) =>
    http.get(`${API_URL}${path}`).pipe(
      Effect.flatMap(HttpClientResponse.schemaBodyJson(answer)),
      Effect.timeout("10 seconds"),
      Effect.retry({ times: 2, schedule: Schedule.exponential("1 second") }),
      Effect.mapError((cause) => new RatesUnavailable({ cause })),
    );

  const convert = Effect.fn("Rates.convert")(function* (amount: Money, to: Currency) {
    const quotes = yield* ask(`/latest/${amount.currency}`, Quotes);
    const quote = quotes.find((listed) => listed.currency === to && !listed.isSuspended);
    if (quote === undefined) return yield* new UnknownCurrency({ currency: to });
    return Money.scale(amount, quote.rate, to);
  });

  return Rates.of({ convert });
});
```
