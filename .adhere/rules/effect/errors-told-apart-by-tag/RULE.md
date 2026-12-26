---
description: Code that acts on which typed error it got must tell them apart by `_tag`, with `Effect.catchTag`, `Match`, or a record keyed by tag, never by a chain of `instanceof` checks or by the text of a message.
include: {"names": ["*.ts", "*.tsx", "*.mts", "*.cts"], "content": ["from\\s+[\"'](?:effect|@effect)[\"'/]"]}
---

The compiler knows every tag an effect can fail with. A record keyed by tag, or
`Effect.catchTags`, is checked against that list, so an error that was renamed
or added shows up as a type error. A chain of `instanceof` checks is not, and
falls through to its last branch without a word.

An error that carries no tag, such as one that a library throws, is out of
scope, and so is a check that turns an unknown `cause` into a typed error.

## Must

```ts
const STATUS: { readonly [Tag in BillingError["_tag"]]: number } = {
  InvoiceNotFound: 404,
  InvoiceSettled: 409,
  StoreUnavailable: 503,
};

const toResponse = (error: BillingError) =>
  HttpServerResponse.text(error.message, { status: STATUS[error._tag] });
```

## Never

```ts
const toResponse = (error: BillingError) => {
  if (error instanceof InvoiceNotFound) return HttpServerResponse.text(error.message, { status: 404 });
  if (error instanceof InvoiceSettled) return HttpServerResponse.text(error.message, { status: 409 });
  return HttpServerResponse.text("unavailable", { status: 503 });
};
```
