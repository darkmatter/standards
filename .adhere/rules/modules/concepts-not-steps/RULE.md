---
description: A module should define one concept, a type and operations that take and return that type or other modules' types so that any flow can compose them, and should not hold one step of a particular flow, taking an object that holds that flow's state or hands work between its steps, or calling the flow's next step.
threshold: 0.8
include: {"names": ["*.ts"]}
---

A concept module, such as an image module, holds a type and what can be done
with it: build an image, tag it, push it. Each operation takes and returns its
own type, other modules' types, or plain values, so one operation's result can
feed another and any flow can put them together. A step is a slice of one call
trace, such as the image part of deploying a bot. It takes what the step before
it built and produces the next step's input, so it works only in that one
place. A second flow that needs an image has to copy the step or reach into the
first flow's files.

The rule judges what a file holds, not its name or its directory. A file at
`bot/deploy/image.ts` that defines the image concept follows it, and a file
named `Image.ts` that holds one step of a deploy breaks it.

A file holds a step when its exports do any of these:

- Take an object that holds one flow's state or hands work from one of its
  steps to the next, such as `DeployContext` or `PipelineState`. An options or
  input type that any flow could build, such as `ImageOptions`, is not one,
  even when only one flow builds it today.
- Return that context with fields added, or a payload made for the next
  step, such as a `PushStepInput`, wherever that type is defined. A result
  that any flow can reuse, such as the `Image` that `Image.tag` returns, is
  not a sign of a step, even when a flow passes it straight to another
  operation.
- Call the step that comes after them, so the flow runs through a chain of
  files and no one file shows it.
- Import the context or handoff type that the calling flow passes between
  its steps, such as `import type { DeployContext } from "../deploy"`.
  Importing any other type from that flow's file, such as one an operation
  returns, is not a sign of a step.

These do not break the rule:

- A workflow that composes concept modules into one complete operation, such
  as a `deployBot` that calls `Image.build`, `Image.push`, and
  `Deployment.create`. Its body is a flow, but the whole flow, not a slice of
  another one.
- An entry point, such as a route handler, a CLI command, or a file that runs
  itself as a program.
- A parameter whose type is another module's concept rather than a flow's
  context, such as `Deployment.create(bot: Bot.Bot, image: ImageRef)`: a
  deployment is of a bot.
- A private helper that a function in the same file calls.

## Should

```ts
// bot/image.ts: a type and the operations on it, usable from any flow.
export interface Image {
  readonly digest: Digest;
  readonly tags: ReadonlyArray<Tag>;
}

export const build = (source: Source) =>
  Effect.gen(function* () {
    const builder = yield* Builder;
    return yield* builder.build(source);
  });

export const tag = (image: Image, version: Tag): Image => ({
  ...image,
  tags: [...image.tags, version],
});

export const push = (image: Image, registry: Registry) =>
  Effect.gen(function* () {
    const client = yield* RegistryClient;
    return yield* client.push(image, registry);
  });

// bot/deploy.ts: one complete operation that composes the modules.
export const deployBot = (bot: Bot.Bot, registry: Registry) =>
  Effect.gen(function* () {
    const image = yield* Image.build(bot.source);
    const ref = yield* Image.push(Image.tag(image, bot.version), registry);
    return yield* Deployment.create(bot, ref);
  });
```

## Should not

```ts
// bot/deploy/image.ts: the image part of deploying a bot.
import type { DeployContext } from "../deploy";
import { pushImageStep } from "./push";

export const buildImageStep = (ctx: DeployContext) =>
  Effect.gen(function* () {
    const builder = yield* Builder;
    const image = yield* builder.build(ctx.bot.source);
    return yield* pushImageStep({ ...ctx, image, tag: ctx.bot.version });
  });
```
