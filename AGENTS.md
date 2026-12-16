# AGENTS.md

## Technology Stack

- The project must be implemented using React and TypeScript.
- The project must not depend on a backend.
- Decks, flashcards, study sessions, and settings must be explicitly modeled using TypeScript type or interface declarations.

## Implementation Order

- Set up the React and TypeScript project with Vite and pnpm, then review the data model definitions.
- Implement the required features in the order of Sections 1–9 in PRD.md.
- Verify the required features before starting the bonus features in Sections 10–11 in PRD.md.

## Documentation

- The implementation must follow the requirements defined in `PRD.md`.
- Do not create or modify PRD.md, AGENTS.md, or the TypeScript domain model definitions. Review them and suggest changes in the conversation.
- Include README.md in the repository and keep it up to date whenever changes affect project setup, commands, or documented usage.
- When an agent mistake is identified and corrected, briefly record what went wrong and how it was fixed in docs/report-notes.md for use in the final report.
- Use docs/report-notes.md as input for the final PDF report. Follow the content requirements in Section 6 of docs/assignment.md and keep the report to five pages or fewer.

## Code Quality

- Follow SOLID principles throughout the codebase.
- Each class and component must have a single, well-defined responsibility.
- Keep Leitner box transitions and next review time calculations independent of React components.
- Do not use any. Do not bypass type errors with unjustified type assertions or @ts-ignore.
- Before adding a dependency, explain what it is needed for and obtain the user’s approval. After approval, add the dependency and record its name and purpose in docs/dependencies.md.

## UI Guidelines

- Use a limited color palette defined with CSS custom properties, and use consistent scales for spacing and font sizes.

## Git Conventions

- Follow Conventional Commits and conventional branch naming.
- Branch names must include the change type (e.g., `feat`, `fix`), the associated ticket identifier, and a short description of the work.
- Branch naming format: `<type>/<ticket-id>/<description>`.
- Example: `feat/ticket-01/add-types`.
- Keep each commit focused on one coherent change.
- If a task has no associated ticket, use no-ticket in the ticket ID segment of the branch name.
- Track source code, shared configuration, package.json, and pnpm-lock.yaml in Git. Ignore node_modules/, dist/, logs, and local configuration files such as .env.local.

## Git Workflow

- Never push directly to the `master` branch.
- Create a new branch from `master` for each task.
- Apply changes to the corresponding branch.
- Open a pull request after completing the changes.
- Never merge a pull request without explicit approval from the user.
- Before committing any main application code, ensure that PRD.md and AGENTS.md have already been committed.

## Development Commands

- Install dependencies: `pnpm install`
- Start the local development server: `pnpm dev`
- Check TypeScript types: `pnpm typecheck`
- Build the production output: `pnpm build`
