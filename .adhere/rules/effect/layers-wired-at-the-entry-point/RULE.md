---
description: What stands behind each service must be said once, as one `Layer` where the program starts, never by building a `Context` by hand, adding implementations to it one at a time, or providing services separately inside handlers.
include: {"names": ["*.ts", "*.mts", "*.cts"], "content": ["from\\s+[\"'](?:effect|@effect)[\"'/]"]}
---

One `Layer` at the entry point is the list of what is behind each service. It
is the one place to read, and the one place to change when a database or a
cache is replaced. A `Context` put together by hand says the same thing in
pieces, and each handler that provides its own piece can get it wrong.

These do not break the rule:

- A service's module that exports its own `layer`, with the services it needs
  left as requirements.
- A layer that provides a detail no caller would replace, such as the web
  platform's own digest or a binding that only this layer uses.
- An adapter that captures the running fiber's context, with
  `Effect.context`, to run effects from a library's callback.
- A test, or a value that exists only inside one request, such as the request
  itself or the signed-in user.

## Must

```ts
const Live = Billing.layer.pipe(
  Layer.provide([
    InvoiceStore.layer.pipe(Layer.provide(Database.layer)),
    Mailer.layer,
  ]),
);

export default Worker.make(Effect.provide(BillingServer.make, Live));
```

## Never

```ts
export default Worker.make(
  Effect.gen(function* () {
    const storage = Context.make(SqlClient, yield* database).pipe(
      Context.add(Cache, yield* cache),
    );
    const services = Context.add(storage, Mailer, yield* mailer);
    return {
      fetch: (request: Request) =>
        serveBilling(request).pipe(
          Effect.provideService(Version, { id: VERSION }),
          Effect.provide(services),
        ),
    };
  }),
);
```
