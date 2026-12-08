# Stage 3: AI log

## Tools

- Claude (claude.ai)

## Conversations

- Claude

## Key requests

### 1. Moving the mockup into a Vite and React project

- Asked: how to turn the stage 1 and 2 mockup into the React app from the stage 3 guide.
- Got: `frontend/index.html`, `main.jsx` and `App.jsx`, with the stage 2 data array moved into the main component
  and the header counter (all items, active items) computed from it.
- Changed or rejected: the first version used placeholder class names and the sample data from the guide; I gave it
  my mockup's `index.html` and my README, and it switched to my class names and my data (ITP, RCA and road tax for
  the Dacia Logan).

### 2. Keeping the stage 1 look

- Asked: to make the React page look like the stage 1 mockup.
- Got: the header with the SVG logo, the add form, the cards colored by status (with days left computed from the
  expiry date) and the footer, with the stage 1 styles reused in `App.css`.
- Changed or rejected: nothing.

### 3. Moving the old files and the README

- Asked: where the stage 1 and 2 files should go, and the README section for the stage.
- Got: `git mv src mockup`, since my old files were in `src/`, not in the root. It also found a `<script>` tag in the
  wrong place in `mockup/index.html`. It drafted the Stage 3 README section.
- Changed or rejected: I kept the guide's exact wording in the README instead of the paraphrased text, and placed the
  Stage 3 section after the Stage 2 table.

## What I learned / what did not work

The `tree` command from the guide does not exist on macOS, so I checked the folder structure in the VS Code
Explorer instead. Before the commit I checked with `git status --short` that `node_modules` and `dist` were not included.