# standards

Shared [adhere](https://github.com/darkmatter/adhere) rules for darkmatter's
repositories. Each rule is a directory in `.adhere/rules/` that holds a
`RULE.md`, or a `RULE.ts`, and a repo that copies it in has Jev judge its
files against it when it runs `adhere lint`.

## Use these rules

List the rules, then copy them into a repo, all of them or one topic or rule:

```sh
adhere list darkmatter/standards
adhere install darkmatter/standards
adhere install darkmatter/standards/style
adhere install darkmatter/standards/style/prefer-small-files
```

The copies land in `.adhere/rules/darkmatter/standards/` and are that repo's own from then
on, to edit or to start other rules from. To take a later version of a rule,
install it again with `--force`, which overwrites local edits.

## Add a rule

Add a directory under `.adhere/rules/<topic>/` with the rule in a `RULE.md`;
its path is the rule's id. See
[Rules as Markdown files](https://github.com/darkmatter/adhere#rules-as-markdown-files)
and the [rule writing tips](https://github.com/darkmatter/adhere#rule-writing-tips).
`adhere validate` checks each rule's wording and asks Jev whether any two
contradict. CI runs it on every push to main and every pull request.

## Setup

`alchemy.run.ts` creates this repository on GitHub, or adopts it when it
exists, and sets the `TYPESAFE_API_KEY` secret CI's `adhere validate` needs.
Install, which init already did, deploy once, then push:

```sh
npm install
TYPESAFE_API_KEY=... npx alchemy deploy
git init && git add -A && git commit -m "Add shared adhere rules"
git remote add origin git@github.com:darkmatter/standards.git && git push -u origin main
```

Deploying again updates the secret, as after rotating the key.

<!-- adhere:rules:start -->

<a id="adhere-contents"></a>

### Contents

- [Rules](#adhere-rules)
  - [`ci`](#adhere-topic-ci)
    - [`ci/use-self-hosted-runners`](#adhere-rule-ci-use-self-hosted-runners)
  - [`design`](#adhere-topic-design)
    - [`design/effect-declared-dependencies`](#adhere-rule-design-effect-declared-dependencies)
    - [`design/no-speculative-edge-cases`](#adhere-rule-design-no-speculative-edge-cases)
  - [`effect`](#adhere-topic-effect)
    - [`effect/errors-told-apart-by-tag`](#adhere-rule-effect-errors-told-apart-by-tag)
    - [`effect/layers-wired-at-the-entry-point`](#adhere-rule-effect-layers-wired-at-the-entry-point)
    - [`effect/modules-named-after-concepts`](#adhere-rule-effect-modules-named-after-concepts)
    - [`effect/operations-belong-to-services`](#adhere-rule-effect-operations-belong-to-services)
    - [`effect/pure-steps-at-module-scope`](#adhere-rule-effect-pure-steps-at-module-scope)
    - [`effect/repeat-with-a-schedule`](#adhere-rule-effect-repeat-with-a-schedule)
    - [`effect/tests-swap-layers`](#adhere-rule-effect-tests-swap-layers)
    - [`effect/transport-behind-a-client`](#adhere-rule-effect-transport-behind-a-client)
  - [`modules`](#adhere-topic-modules)
    - [`modules/concepts-not-steps`](#adhere-rule-modules-concepts-not-steps)
    - [`modules/namespace-imports`](#adhere-rule-modules-namespace-imports)
  - [`sops`](#adhere-topic-sops)
    - [`sops/label-age-recipients`](#adhere-rule-sops-label-age-recipients)
    - [`sops/no-redundant-creation-rules`](#adhere-rule-sops-no-redundant-creation-rules)
  - [`style`](#adhere-topic-style)
    - [`style/name-domain-actions`](#adhere-rule-style-name-domain-actions)
    - [`style/one-idea-per-line`](#adhere-rule-style-one-idea-per-line)
    - [`style/prefer-small-files`](#adhere-rule-style-prefer-small-files)
- [Lint settings](#adhere-lint-settings)
- [Custom lint plugins](#adhere-custom-lint-plugins)

<a id="adhere-rules"></a>

### Rules

<a id="adhere-topic-ci"></a>

#### ci

<a id="adhere-rule-ci-use-self-hosted-runners"></a>

<details>
<summary><strong>A workflow job in a private repository must run on a self-hosted runner label (linux, macos, arc, arc-dind, kvm, or arc-kvm), never on a GitHub-hosted runner such as ubuntu-latest. Jobs in public repositories may use any runner. In a private repository, a job that publishes to npm through npm trusted publishing may name a GitHub-hosted label that no self-hosted runner available to the repository carries, such as ubuntu-24.04, with a comment beside runs-on saying why.</strong> <code>ci/use-self-hosted-runners</code></summary>

The organization runs its own runners, labeled `linux`, `macos`, `arc`,
`arc-dind`, `kvm`, and `arc-kvm`. A job's `runs-on` names one of them, alone or
with `self-hosted`, as in `runs-on: [self-hosted, macos]`. GitHub-hosted labels
include `ubuntu-*`, `windows-*`, and `macos-*` with a version or `-latest`. The
bare `macos` label is self-hosted, but `macos-latest` or `macos-14` is
GitHub-hosted. The rule covers workflow YAML anywhere: in `.github/workflows/`,
in strings that generate a workflow, and in docs that show one. A `runs-on`
that comes from a matrix or expression breaks the rule if any value it can take
is a GitHub-hosted label.

The rule applies to workflows that run in a private repository. A workflow
that runs in a public repository may use any runner, GitHub-hosted ones
included: standard GitHub-hosted runners cost nothing in public repositories
(https://docs.github.com/en/billing/concepts/product-billing/github-actions).
A workflow file stored in one repository but run in another, such as a
monorepo folder exported to its own repository, follows the visibility of the
repository it runs in. In any repository, `runs-on: ubuntu-latest` may still
land on darkmatter's self-hosted `arc-ubuntu` pool, which carries that label
for every repository; a job that must run on GitHub's own machines names a
versioned label such as `ubuntu-24.04`.

In a private repository, one kind of job may still use a GitHub-hosted
runner: a job that publishes to npm through npm trusted publishing, with a
comment beside `runs-on` that says why.
Such a job signs in to npm with its OIDC token (`id-token: write`, granted on
the job or on the workflow) instead of a stored npm token. npm accepts trusted
publishing only from GitHub-hosted runners
(https://docs.npmjs.com/trusted-publishers). The job names a GitHub-hosted
label that no self-hosted runner available to the repository carries, such as
`ubuntu-24.04`. It cannot use `ubuntu-latest` when a self-hosted runner also
carries that label, as darkmatter's `arc-ubuntu` pool does: the job then runs
on that runner, where trusted publishing fails. The exception looks like this:

```yaml
jobs:
  publish:
    # npm trusted publishing works only on GitHub-hosted runners. Not
    # ubuntu-latest: darkmatter's self-hosted arc-ubuntu pool carries it too.
    runs-on: ubuntu-24.04
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/checkout@v7
      # No --provenance: npm refuses provenance from private repositories.
      - run: npm publish
```

<a id="adhere-heading-ci-use-self-hosted-runners-must"></a>

##### Must

```yaml
jobs:
  release:
    runs-on: arc
    steps:
      - uses: actions/checkout@v7
```

<a id="adhere-heading-ci-use-self-hosted-runners-never"></a>

##### Never

In a private repository:

```yaml
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
```

Source: [`ci/use-self-hosted-runners`](./.adhere/rules/ci/use-self-hosted-runners/RULE.md).

</details>

**[↑ Back to contents](#adhere-contents)**

<a id="adhere-topic-design"></a>

#### design

<a id="adhere-rule-design-effect-declared-dependencies"></a>

<details>
<summary><strong>Effect code must obtain each dependency from its context, as a yielded service, <code>Config</code>, or platform service, and must never read it from <code>process</code>, <code>globalThis</code>, or module scope, take a service or <code>Context</code> as a parameter, or create a service class inside a function.</strong> <code>design/effect-declared-dependencies</code></summary>

A dependency that comes from the context appears in the Effect's requirements type. A layer can then replace it in tests or at the entry point. A dependency read from `process` or module scope, or passed in by hand, is hidden from that type, and nothing can substitute it.

Effect code here is a generator passed to `Effect.gen` or `Effect.fn`, a layer, or a function that returns an Effect. It also includes any module-scope value or helper that such code in the same file reads.

This rule covers these cases:

- Reading `process.env` instead of `Config`. Reading `process.cwd()`, `process.platform`, `process.stderr.columns`, or `globalThis` instead of using a platform service such as `Path` or `Terminal`. Each of these breaks the rule inside a service, layer, or workflow, including as a fallback such as `options.root ?? process.cwd()`. It also breaks the rule in a module-scope value or helper that Effect code in the file reads, such as `const columns = () => process.stderr.columns ?? 80`.
- A function that takes a service implementation (`SourceWalker["Service"]`, `FileSystem.FileSystem`) or a `Context.Context<...>` as a parameter and provides or calls it. It should yield the service instead and keep it in its requirements.
- A function that defines and returns a service class, such as `const make = (args) => class Service extends Context.Service<...>()(...)`. A service is declared once, at module scope.

These do not break the rule:

- A function that takes plain values, such as a path, and returns a layer for a service declared at module scope, such as `(base?: string) => Layer.effect(AuditCache)(...)`.
- Constants, schemas, and pure functions imported or declared at module scope. These are not dependencies.
- A plain function that returns a value or a Promise rather than an Effect, when no Effect code in its file calls it, such as `post(name, url, headers, body, signal, fetch = globalThis.fetch)`. A file that imports only `Schema` from `effect` may hold no Effect code at all.
- The program's entry point, where the layers are assembled. A file that passes its main Effect to `BunRuntime.runMain` is one, whether it is the CLI or a script. It may read the process anywhere in that file. That includes module scope, such as `` const platform = `${process.platform}-${process.arch}` ``, and a layer built there, such as one checking `process.stderr.isTTY`. Its functions still must not take a service or a `Context` as a parameter.

<a id="adhere-heading-design-effect-declared-dependencies-must"></a>

##### Must

```ts
export const JevLive = Layer.effect(Jev)(
  Effect.gen(function* () {
    const config = yield* AdhereConfig;
    const credentials = yield* Credentials;
    const fetch = yield* FetchHttpClient.Fetch;
    const limiter = yield* RateLimiter.RateLimiter;

    const provider: Provider = config.provider ?? jev({ model: config.model, fetch });
  }),
);
```

<a id="adhere-heading-design-effect-declared-dependencies-never"></a>

##### Never

```ts
Effect.gen(function* () {
  const walker = yield* SourceWalker;
  const files = yield* walker.files;
  const root = options.root ?? process.cwd();
});
```

Source: [`design/effect-declared-dependencies`](./.adhere/rules/design/effect-declared-dependencies/RULE.md).

</details>

<a id="adhere-rule-design-no-speculative-edge-cases"></a>

<details>
<summary><strong>Code should handle only the cases its real inputs produce, and should not handle edge cases those inputs do not produce, such as unused corners of a format or a recheck of what the program's own code already guarantees.</strong> <code>design/no-speculative-edge-cases</code></summary>

Every branch for a case that does not happen is code someone has to read, test,
and keep working, and it hides which cases matter. Leaving the case out costs
less than carrying it. The rule holds for every line in the file, old or new:
speculative handling already in the code is a finding too.

Speculative handling looks like parsing every form a spec allows when the
inputs use one, such as tilde fences, indented headings, or closing `#` runs in
Markdown whose format the project defines, or `\u{...}` and `\x..` escapes in
an import's module name. It also looks like a fallback for a value that cannot
occur, such as a code point above 0x10FFFF, or validating again what the
program's own launcher or caller already chose.

A case the program does meet is not an edge case, however rare it looks: the
platforms it runs on (Windows names the home directory `USERPROFILE`), the file
system it walks (a directory can be a symbolic link), or a dependency that can
return less than it was given. Handling those is a requirement.

<a id="adhere-heading-design-no-speculative-edge-cases-should"></a>

##### Should

```ts
export const adhereConfigDirectory = (path: Path.Path) =>
  Config.NonEmptyString("XDG_CONFIG_HOME").pipe(
    Config.orElse(() =>
      Config.NonEmptyString("HOME").pipe(
        Config.orElse(() => Config.NonEmptyString("USERPROFILE")),
        Config.map((home) => path.join(home, ".config")),
      ),
    ),
    Config.map((configHome) => path.join(configHome, "adhere")),
  );
```

<a id="adhere-heading-design-no-speculative-edge-cases-should-not"></a>

##### Should not

```ts
const specifierOf = (token: Token): string => {
  const body = token.text.slice(1, -1);
  return body.replace(
    /\\(u\{[\da-fA-F]{1,6}\}|u[\da-fA-F]{4}|x[\da-fA-F]{2}|[\s\S])/g,
    (_, escaped: string) => {
      if (/^(?:u\{|u[\da-fA-F]{4}$|x[\da-fA-F]{2}$)/.test(escaped)) {
        const point = Number.parseInt(
          escaped.startsWith("u{") ? escaped.slice(2, -1) : escaped.slice(1),
          16,
        );
        return point <= 0x10ffff ? String.fromCodePoint(point) : `\\${escaped}`;
      }
      return ESCAPES[escaped] ?? escaped;
    },
  );
};
```

Source: [`design/no-speculative-edge-cases`](./.adhere/rules/design/no-speculative-edge-cases/RULE.md).

</details>

**[↑ Back to contents](#adhere-contents)**

<a id="adhere-topic-effect"></a>

#### effect

<a id="adhere-rule-effect-errors-told-apart-by-tag"></a>

<details>
<summary><strong>Code that acts on which typed error it got must tell them apart by <code>_tag</code>, with <code>Effect.catchTag</code>, <code>Match</code>, or a record keyed by tag, never by a chain of <code>instanceof</code> checks or by the text of a message.</strong> <code>effect/errors-told-apart-by-tag</code></summary>

The compiler knows every tag an effect can fail with. A record keyed by tag, or
`Effect.catchTags`, is checked against that list, so an error that was renamed
or added shows up as a type error. A chain of `instanceof` checks is not, and
falls through to its last branch without a word.

An error that carries no tag, such as one that a library throws, is out of
scope, and so is a check that turns an unknown `cause` into a typed error.

<a id="adhere-heading-effect-errors-told-apart-by-tag-must"></a>

##### Must

```ts
const STATUS: { readonly [Tag in BillingError["_tag"]]: number } = {
  InvoiceNotFound: 404,
  InvoiceSettled: 409,
  StoreUnavailable: 503,
};

const toResponse = (error: BillingError) =>
  HttpServerResponse.text(error.message, { status: STATUS[error._tag] });
```

<a id="adhere-heading-effect-errors-told-apart-by-tag-never"></a>

##### Never

```ts
const toResponse = (error: BillingError) => {
  if (error instanceof InvoiceNotFound) return HttpServerResponse.text(error.message, { status: 404 });
  if (error instanceof InvoiceSettled) return HttpServerResponse.text(error.message, { status: 409 });
  return HttpServerResponse.text("unavailable", { status: 503 });
};
```

Source: [`effect/errors-told-apart-by-tag`](./.adhere/rules/effect/errors-told-apart-by-tag/RULE.md).

</details>

<a id="adhere-rule-effect-layers-wired-at-the-entry-point"></a>

<details>
<summary><strong>What stands behind each service must be said once, as one <code>Layer</code> where the program starts, never by building a <code>Context</code> by hand, adding implementations to it one at a time, or providing services separately inside handlers.</strong> <code>effect/layers-wired-at-the-entry-point</code></summary>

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

<a id="adhere-heading-effect-layers-wired-at-the-entry-point-must"></a>

##### Must

```ts
const Live = Billing.layer.pipe(
  Layer.provide([
    InvoiceStore.layer.pipe(Layer.provide(Database.layer)),
    Mailer.layer,
  ]),
);

export default Worker.make(Effect.provide(BillingServer.make, Live));
```

<a id="adhere-heading-effect-layers-wired-at-the-entry-point-never"></a>

##### Never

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

Source: [`effect/layers-wired-at-the-entry-point`](./.adhere/rules/effect/layers-wired-at-the-entry-point/RULE.md).

</details>

<a id="adhere-rule-effect-modules-named-after-concepts"></a>

<details>
<summary><strong>TypeScript rule</strong> <code>effect/modules-named-after-concepts</code></summary>

This rule is TypeScript, so the guide does not read or run it: [`effect/modules-named-after-concepts`](./.adhere/rules/effect/modules-named-after-concepts/RULE.ts).

</details>

<a id="adhere-rule-effect-operations-belong-to-services"></a>

<details>
<summary><strong>An operation on a database, a cache, a queue, or an external API must be a method of a <code>Context.Service</code> whose layer takes the clients it needs once, never an exported function that yields the client again on every call.</strong> <code>effect/operations-belong-to-services</code></summary>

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

<a id="adhere-heading-effect-operations-belong-to-services-must"></a>

##### Must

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

<a id="adhere-heading-effect-operations-belong-to-services-never"></a>

##### Never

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

Source: [`effect/operations-belong-to-services`](./.adhere/rules/effect/operations-belong-to-services/RULE.md).

</details>

<a id="adhere-rule-effect-pure-steps-at-module-scope"></a>

<details>
<summary><strong>A step of a service that uses none of its dependencies, such as checking that an answer is complete or converting it to another shape, must be a named function at module scope, never be written out inside a closure of the constructor.</strong> <code>effect/pure-steps-at-module-scope</code></summary>

A constructor holds the closures that use what the service took. A check or a
conversion uses none of it, nor of the service's settings, so it can stand on
its own, with a name that says what it does and a test of its own. One short
expression, such as a cache key or a single field, is no step.

<a id="adhere-heading-effect-pure-steps-at-module-scope-must"></a>

##### Must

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

<a id="adhere-heading-effect-pure-steps-at-module-scope-never"></a>

##### Never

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

Source: [`effect/pure-steps-at-module-scope`](./.adhere/rules/effect/pure-steps-at-module-scope/RULE.md).

</details>

<a id="adhere-rule-effect-repeat-with-a-schedule"></a>

<details>
<summary><strong>Effect code that polls, waits between tries, or tries again must give a <code>Schedule</code> to <code>Effect.repeat</code> or <code>Effect.retry</code>, never write a loop that sleeps, counts its tries, or compares the clock with a deadline.</strong> <code>effect/repeat-with-a-schedule</code></summary>

A schedule says how often and for how long in one value. A loop spreads the
same thing over a deadline, a condition, a sleep, and a variable that is
assigned again, and each of them can be wrong on its own.

A loop over items, such as pages of an API, is not about time, and is out of
scope. So is code that uses no Effect.

<a id="adhere-heading-effect-repeat-with-a-schedule-must"></a>

##### Must

```ts
const settled = (job: JobId, wait: Duration.Input) =>
  jobs.status(job).pipe(
    Effect.repeat({
      while: ({ isRunning }) => isRunning,
      schedule: Schedule.spaced("1 second").pipe(Schedule.upTo({ duration: wait })),
    }),
  );
```

<a id="adhere-heading-effect-repeat-with-a-schedule-never"></a>

##### Never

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

Source: [`effect/repeat-with-a-schedule`](./.adhere/rules/effect/repeat-with-a-schedule/RULE.md).

</details>

<a id="adhere-rule-effect-tests-swap-layers"></a>

<details>
<summary><strong>A test of an Effect service must call the service through its own layer, with the layers behind it replaced, never call a bare function and provide the services behind it one by one with <code>Effect.provideService</code>, or patch a module or a global.</strong> <code>effect/tests-swap-layers</code></summary>

A test that goes through the service's layer checks what a caller gets, wiring
included, and keeps passing when the code inside is laid out differently. A
test that provides a function's dependencies one by one, or patches a module,
knows how the code is built and breaks with it.

A test of a pure function needs no layer, and one of the outermost server or
client can replace the network under it. Those are out of scope.

<a id="adhere-heading-effect-tests-swap-layers-must"></a>

##### Must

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

<a id="adhere-heading-effect-tests-swap-layers-never"></a>

##### Never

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

Source: [`effect/tests-swap-layers`](./.adhere/rules/effect/tests-swap-layers/RULE.md).

</details>

<a id="adhere-rule-effect-transport-behind-a-client"></a>

<details>
<summary><strong>A service that answers questions of the domain must reach an external HTTP API or SDK through a client of its own, a separate service or module, never hold the transport itself, which is how a request is sent and decoded, its timeout, its retries and backoff, and the mapping of its errors.</strong> <code>effect/transport-behind-a-client</code></summary>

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

<a id="adhere-heading-effect-transport-behind-a-client-must"></a>

##### Must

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

<a id="adhere-heading-effect-transport-behind-a-client-never"></a>

##### Never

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

Source: [`effect/transport-behind-a-client`](./.adhere/rules/effect/transport-behind-a-client/RULE.md).

</details>

**[↑ Back to contents](#adhere-contents)**

<a id="adhere-topic-modules"></a>

#### modules

<a id="adhere-rule-modules-concepts-not-steps"></a>

<details>
<summary><strong>A module should define one concept, a type and operations that take and return that type or other modules' types so that any flow can compose them, and should not hold one step of a particular flow, taking an object that holds that flow's state or hands work between its steps, or calling the flow's next step.</strong> <code>modules/concepts-not-steps</code></summary>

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

<a id="adhere-heading-modules-concepts-not-steps-should"></a>

##### Should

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

<a id="adhere-heading-modules-concepts-not-steps-should-not"></a>

##### Should not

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

Source: [`modules/concepts-not-steps`](./.adhere/rules/modules/concepts-not-steps/RULE.md).

</details>

<a id="adhere-rule-modules-namespace-imports"></a>

<details>
<summary><strong>TypeScript rule</strong> <code>modules/namespace-imports</code></summary>

This rule is TypeScript, so the guide does not read or run it: [`modules/namespace-imports`](./.adhere/rules/modules/namespace-imports/RULE.ts).

</details>

**[↑ Back to contents](#adhere-contents)**

<a id="adhere-topic-sops"></a>

#### sops

<a id="adhere-rule-sops-label-age-recipients"></a>

<details>
<summary><strong>TypeScript rule</strong> <code>sops/label-age-recipients</code></summary>

This rule is TypeScript, so the guide does not read or run it: [`sops/label-age-recipients`](./.adhere/rules/sops/label-age-recipients/RULE.ts).

</details>

<a id="adhere-rule-sops-no-redundant-creation-rules"></a>

<details>
<summary><strong>TypeScript rule</strong> <code>sops/no-redundant-creation-rules</code></summary>

This rule is TypeScript, so the guide does not read or run it: [`sops/no-redundant-creation-rules`](./.adhere/rules/sops/no-redundant-creation-rules/RULE.ts).

</details>

**[↑ Back to contents](#adhere-contents)**

<a id="adhere-topic-style"></a>

#### style

<a id="adhere-rule-style-name-domain-actions"></a>

<details>
<summary><strong>A function must be named after the domain action it performs, never after a generic verb like handle.</strong> <code>style/name-domain-actions</code></summary>

<a id="adhere-heading-style-name-domain-actions-must"></a>

##### Must

```ts
export const loadCustomerProfile = (customerId: CustomerId) =>
  Effect.gen(function* () {
    return yield* CustomerStore.find(customerId);
  });
```

<a id="adhere-heading-style-name-domain-actions-never"></a>

##### Never

The code under Never shows what a violation looks like. It is optional, and a
rule can have it without the code under Must.

```ts
export const handle = (id: string) =>
  Effect.gen(function* () {
    return yield* CustomerStore.find(id);
  });
```

Source: [`style/name-domain-actions`](./.adhere/rules/style/name-domain-actions/RULE.md).

</details>

<a id="adhere-rule-style-one-idea-per-line"></a>

<details>
<summary><strong>A condition that combines several distinct checks should be named by a predicate function or constant that states the idea, and should not be written inline where its result is used.</strong> <code>style/one-idea-per-line</code></summary>

People read code top to bottom more easily than left to right. A condition
that chains several different checks with `&&` or `||` makes the reader hold
every check in mind at once to work out what it means. A name such as
`isBuiltin(name)` or `isNotFound(e)` says the idea in one word. Move the
checks into a predicate function or a named `const`, and use the name in the
condition.

What counts as distinct checks: tests of different properties or methods, or
different kinds of test, combined in one expression. For example, a type-guard
chain like `e && typeof e === "object" && "code" in e && e.code === "ENOENT"`,
or `startsWith` calls mixed with an `includes` lookup. Splitting such a
condition across several lines does not fix it. It still needs a name.

An inline use is anywhere the result is consumed directly: an `if`, an
early-return guard, a ternary, or an anonymous callback passed to `find`,
`filter`, `some`, or `every` whose body chains several distinct checks. Name
the callback too, as in `.find(isFileDescription)`.

These cases already follow the rule:

- The compound expression is the whole body of a named predicate or the
  initializer of a named `const`. There the expression defines the name and
  is not an inline use.
- The same check is repeated across sibling values, such as
  `!accessKeyId || !secretAccessKey || !sessionToken || !expiration`. That
  reads as one idea: one of the values is missing.
- The condition is a single call, comparison, or negation, such as
  `if (!(await pathExists(src)))`.

<a id="adhere-heading-style-one-idea-per-line-should"></a>

##### Should

```ts
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const strings = (value: unknown): Record<string, string> =>
  isRecord(value)
    ? Object.fromEntries(
        Object.entries(value).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      )
    : {};
```

<a id="adhere-heading-style-one-idea-per-line-should-not"></a>

##### Should not

```ts
if (name.startsWith("node:") || name.startsWith("bun:") || builtinModules.includes(name)) {
  return "builtin";
}
```

Source: [`style/one-idea-per-line`](./.adhere/rules/style/one-idea-per-line/RULE.md).

</details>

<a id="adhere-rule-style-prefer-small-files"></a>

<details>
<summary><strong>A file should be small and focused, with one primary responsibility, and should not mix unrelated concerns.</strong> <code>style/prefer-small-files</code></summary>

A guideline, so its description and its headings say should and should not. A
rule that must hold says must and never instead, as name-domain-actions does.
Use this rule as a template for repository-specific conventions.

<a id="adhere-heading-style-prefer-small-files-should"></a>

##### Should

```ts
export const parsePort = (value: string) =>
  Port.make(Number.parseInt(value, 10));
```

<a id="adhere-heading-style-prefer-small-files-should-not"></a>

##### Should not

```ts
export const parsePort = (value: string) => Port.make(Number.parseInt(value, 10));
export const sendWelcomeEmail = (to: Email) => Mailer.send(to, welcomeTemplate);
export const renderInvoice = (invoice: Invoice) => Html.table(invoice.lines);
```

Source: [`style/prefer-small-files`](./.adhere/rules/style/prefer-small-files/RULE.md).

</details>

**[↑ Back to contents](#adhere-contents)**

<a id="adhere-lint-settings"></a>

### Lint settings

- None.

<a id="adhere-custom-lint-plugins"></a>

### Custom lint plugins

- None.

**[↑ Back to contents](#adhere-contents)**
<!-- adhere:rules:end -->

## Shared CI checks

[Story coverage](actions/story-coverage/README.md) provides a reusable action for
new React component exports and existing story coverage. Consumers pin a reviewed
commit and opt in through their CI configuration before making the check required.
