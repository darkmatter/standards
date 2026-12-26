---
description: An operation on a database, a cache, a queue, or an external API must be a method of a `Context.Service` whose layer takes the clients it needs once, never an exported function that yields the client again on every call.
include: {"names": ["*.ts", "*.tsx", "*.mts", "*.cts"], "content": ["from\\s+[\"'](?:effect|@effect)[\"'/]"]}
---

An exported function that yields `SqlClient` puts `SqlClient` in the type of
everything that calls it, so every caller, up to the entry point, has to know
that there is a database behind it. A service takes the client once, in its
layer. Its methods need nothing, and a caller sees only the service.

These do not break the rule:

- The constructor of a service, which yields clients as its layer is built.
- A program that yields services of the application, such as `InvoiceStore` or
  `Mailer`, to put them together. The rule is about the clients under those.
- An entry point, a command, a script, or a migration.
- A function that takes the client as an argument. It is a part of the service
  whose layer calls it, kept in a file of its own.
- A pure function, and a function that only builds a value for a client, such
  as a request or a query.

## Must

```ts
export class InvoiceStore extends Context.Service<
  InvoiceStore,
  {
    readonly find: (id: InvoiceId) => Effect.Effect<Invoice, InvoiceNotFound>;
    readonly markPaid: (id: InvoiceId) => Effect.Effect<void, InvoiceNotFound>;
  }
>()("@app/InvoiceStore") {}

const make = Effect.gen(function* () {
  const sql = yield* SqlClient;

  const find = Effect.fn("InvoiceStore.find")(function* (id: InvoiceId) {
    const rows = yield* sql`SELECT * FROM invoices WHERE id = ${id}`;
    return yield* decodeInvoice(id, rows);
  });

  const markPaid = Effect.fn("InvoiceStore.markPaid")(function* (id: InvoiceId) {
    yield* find(id);
    yield* sql`UPDATE invoices SET paid = 1 WHERE id = ${id}`;
  });

  return InvoiceStore.of({ find, markPaid });
});

export const layer = Layer.effect(InvoiceStore, make);
```

## Never

```ts
export const findInvoice = Effect.fn("findInvoice")(function* (id: InvoiceId) {
  const sql = yield* SqlClient;
  const rows = yield* sql`SELECT * FROM invoices WHERE id = ${id}`;
  return yield* decodeInvoice(id, rows);
});

export const markPaid = Effect.fn("markPaid")(function* (id: InvoiceId) {
  const sql = yield* SqlClient;
  yield* findInvoice(id);
  yield* sql`UPDATE invoices SET paid = 1 WHERE id = ${id}`;
});
```
