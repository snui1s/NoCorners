# Jobs and workers

OCR, AI calls, virus scans and third-party calls never run inside an HTTP request.

```
API  -> writes the row (status=uploaded) -> enqueue job id
worker -> takes the job -> moves the row through its states -> done or failed
```

## Rules

- The worker is a separate process using the same code and image as the API (`python -m <package>.worker`).
- Delivery is at least once. Every step first checks the record's current state and does nothing if the work is already done, so a repeat is harmless.
- The queue must not lose a job a worker was holding: on worker start, return unacknowledged jobs to the queue.
- Retry with a delay, a fixed attempt count, then give up into a dead-letter state with a failure reason. Never retry forever.
- A state machine with named states (`Uploaded -> Processing -> Ready | Failed`) lives in one place. Do not add a boolean per step.
- Poll or wait with a timeout. A stuck job is detected and reported, not left silent.
- Handle SIGTERM: finish or return the current job, then exit.
- Anything crossing the queue boundary is an id, not a copy of the data.

## Example from a real project

The worker module documents its flow at the top, and states the property that makes retries safe:

```
Jobs are delivered at least once, so every step checks the document's state first and is safe to repeat.
```

Test the worker with fakes for every external system (scanner, vendor client, AI provider). A fake provider ships next to the real one and is used by tests and local dev.

Judgement-only; nothing lints this. Review it in code review.

## Checklist

Check the lines this change touches, and report them as [scope-and-done](../../no-shortcuts/references/scope-and-done.md#report-the-checklists) says. A line you could not check is "not checked", never a pass.

- [ ] Nothing slow or flaky runs inside an HTTP request.
- [ ] Running a step twice is harmless: it checks the record's state first.
- [ ] A job held by a worker that died goes back to the queue.
- [ ] Retries wait, stop after a fixed count, and end in a dead-letter state with a reason.
- [ ] States are named and live in one place; no boolean per step.
- [ ] Every wait has a timeout, and a stuck job is reported.
- [ ] The worker handles SIGTERM.
- [ ] The queue carries ids, not copies of data.
- [ ] The worker is tested with fakes, the repeat delivery included.
