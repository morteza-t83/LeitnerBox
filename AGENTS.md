# AGENTS.md

## Technology Stack

- The project must be implemented using React and TypeScript.
- The project must not depend on a backend.

## Documentation

- The implementation must follow the requirements defined in `PRD.md`.

## Code Quality

- Follow SOLID principles throughout the codebase.
- Each class and component must have a single, well-defined responsibility.

## Git Conventions

- Follow Conventional Commits and conventional branch naming.
- Branch names must include the change type (e.g., `feat`, `fix`), the associated ticket identifier, and a short description of the work.
- Branch naming format: `<type>/<ticket-id>/<description>`.
- Example: `feat/ticket-01/add-types`.

## Git Workflow

- Never push directly to the `master` branch.
- Create a new branch from `master` for each task.
- Apply changes to the corresponding branch.
- Open a pull request after completing the changes.
- Never merge a pull request without explicit approval from the user.