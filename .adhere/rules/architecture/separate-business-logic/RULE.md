---
description: Business logic should depend only on domain data and transport-agnostic services, and should not depend on web, HTTP, or UI primitives such as Request, Response, cookies, HTTP status codes, or browser state.
include: {"names": ["*.ts", "*.tsx"]}
exclude: {"names": ["*.stories.ts", "*.stories.tsx", "*.config.ts", "*.run.ts", "*.d.ts"]}
reads: ["workspacePackages"]
---

Business logic should pass the CLI litmus test: if the same code were invoked from a CLI or background worker instead of a web app, it should run without untangling HTTP requests, response builders, headers, cookies, HTTP status checks, or browser and UI state. A domain or service module that imports web-only or UI packages, or accepts web or UI types to make domain decisions, fails this test.

Code counts as business logic once it decides domain or operational policy—such as authorization or ownership rules, workflow dispatch, freeze or read-only checks, retry policy, or multi-step persistence orchestration—even when it sits inside an API handler, worker, or UI file. Thin transport adapters, deployment wiring, and UI components that decide no policy of their own—only decoding input, delegating to a domain operation, and mapping or rendering typed domain results and errors—are exempt.

## Should

```ts
export const planWorkflowStart = (asked: WorkflowStartToPlan) =>
  Effect.gen(function* () {
    const workflow = workflowById(asked.workflow);
    if (workflow === undefined)
      return yield* WorkflowUnknown.make({ workflow: asked.workflow });
    if (workflow.availability === "unavailable")
      return yield* WorkflowUnavailable.make({
        workflow: workflow.id,
        reason:
          workflow.unavailableReason ??
          "This workflow cannot be started here yet.",
      });
    const refused = invalid(workflow.id);
    const decoded = yield* Schema.decodeUnknownEffect(ReviewWorkflowInput)(
      asked.input,
    ).pipe(Effect.mapError(refused));
    const inputJson = yield* Schema.encodeEffect(
      Schema.fromJsonString(ReviewWorkflowInput),
    )(decoded).pipe(Effect.mapError(refused));
    return yield* planReview(workflow, decoded, inputJson);
  });
```

## Should not

```ts
export const startWorkflow = (
  asked: WorkflowStartRequest,
  context: CallBody & { readonly request: Request },
  withDatabase: WithSessionDatabase = withSessionDatabase,
) =>
  Effect.gen(function* () {
    if (!context.json)
      return yield* refused(
        "UNSUPPORTED_MEDIA_TYPE",
        "Body must be application/json",
      );
    const actor = yield* workflowStartActorFor(context.request);
    yield* refuseFrozenStart(actor.userId);
    const planned = yield* planWorkflowStart({
      workflow: asked.workflow,
      input: asked.input,
      idempotencyKey: ownedKey,
    });
    return yield* withDatabase((database) =>
      startJob(database, {
        job_id: jobId,
        workflow_id: planned.workflow.id,
        lead_agent_id: planned.workflow.lead,
        conversation_id: planned.conversationId,
        input_json: planned.inputJson,
        started_by: actor.startedBy,
        team_id: actor.teamId,
        idempotency_key: asked.idempotencyKey,
        created_at: createdAt,
      }),
    );
  });
```
