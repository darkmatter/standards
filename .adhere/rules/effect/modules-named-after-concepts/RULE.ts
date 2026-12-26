import { basename } from "node:path";
import { defineRule } from "@drkmttr/adhere";

/**
 * Jev reads a file's code and not its name, so the hook adds the name. The
 * folder is left out: where a module lives is another rule's question.
 */
export default defineRule({
  description:
    "A module that implements part of an application with Effect must be named after the one thing its exports are about, a service or a type such as `InvoiceStore` or `Invoice`, never after a step it performs or the role it has, such as `ask`, `charge`, `service`, or `worker`. `moduleName` is the name of the file `code` holds.",
  details: `
A reader looks for a thing, such as invoices, and not for the moment it is
used. A file named after a step collects whatever that step touches, so the
errors, the types, and the queries of one thing end up in several files, and
none of them says where the thing is.

A plural or a compound noun, such as \`Invoices\` or \`BillingServer\`, names a
thing. The name may be in any case, as \`invoice-store.ts\` or \`InvoiceStore.ts\`.

These do not break the rule:

- A file that holds one tool, one command, one route, or one component, named
  after it, such as \`send-invoice.ts\`.
- A name that a tool or a convention gives, such as \`index.ts\`, \`main.ts\`,
  \`utils.ts\`, \`constants.ts\`, \`schema.ts\`, or \`alchemy.run.ts\`.
- A script or an entry point that is run by its file name.
`,
  must: `
// moduleName: "InvoiceStore.ts"
export class InvoiceNotFound extends Schema.TaggedError<InvoiceNotFound>()(
  "InvoiceNotFound",
  { id: InvoiceId },
) {}

export class InvoiceStore extends Context.Service<
  InvoiceStore,
  { readonly find: (id: InvoiceId) => Effect.Effect<Invoice, InvoiceNotFound> }
>()("@app/InvoiceStore") {}

export const layer = Layer.effect(InvoiceStore, make);
`,
  never: `
// moduleName: "charge.ts"
export class InvoiceSettled extends Schema.TaggedError<InvoiceSettled>()(
  "InvoiceSettled",
  { id: InvoiceId },
) {}

export class Receipts extends Context.Service<Receipts, ReceiptSender>()(
  "@app/Receipts",
) {}

export const charge = Effect.fn("charge")(function* (request: ChargeRequest) {
  const invoice = yield* findInvoice(request.id);
  yield* sendReceipt(invoice);
  return invoice;
});
`,
  include: {
    names: ["*.ts", "*.tsx", "*.mts", "*.cts"],
    content: ["from\\s+[\"'](?:effect|@effect)[\"'/]"],
  },
  appendState: (_state, file) => ({ moduleName: basename(file.path) }),
});
