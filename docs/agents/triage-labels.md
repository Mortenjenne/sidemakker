# Triage labels

The labels say what an issue needs **before** someone can build it. After that, the board shows how far it is.

| Label in mattpocock/skills | Label here        | Meaning                                                  | Column on the board |
| -------------------------- | ----------------- | -------------------------------------------------------- | ------------------- |
| `needs-triage`             | `needs-triage`    | Someone must look at it and decide what it is            | Backlog             |
| `needs-info`               | `needs-info`      | Waits for an answer                                      | Backlog             |
| `ready-for-agent`          | `ready-for-agent` | Fully described. An agent can build it alone             | Backlog or Ready    |
| `ready-for-human`          | `ready-for-human` | Needs a person: a judgement, an account or the classroom | Backlog or Ready    |
| `wontfix`                  | `wontfix`         | Decided against, and closed                              | None                |

The kind is `bug` or `enhancement`.

- **`ready-for-agent` is not a start signal.** The user starts tickets. Ready on the board holds those that come next, in order.
- **The issues GitHub opens by itself,** `red-night` and `too-slow`, need no triage.
- The labels for the parts of the app, and `security review`, are used as before: [QUALITY.md](../QUALITY.md#labels-size-and-milestone).
