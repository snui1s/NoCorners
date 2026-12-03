---
description: Install the NoCorners guardrails (lint, type checks, hooks, CI) into the current project
---

Use the `setup-guardrails` skill to install the guardrails into the current project. Follow the skill's steps in order: detect the layout, run the installer, merge the Python and frontend configuration, create `.claude/guardrails.json`, merge the hooks into `.claude/settings.json`, and record a baseline if the project already has violations. Show me the merged settings before writing them, and do not commit or push.

$ARGUMENTS
