# Astro Starter Kit: Basics

## Upcoming events from Google Sheets

The Events section reads the sheet at build time and renders the next three future events. Add one header row with these columns:

| Date | Event | Venue | Location | Time | Tickets |
| --- | --- | --- | --- | --- | --- |
| 2026-12-10 | Example comedy night | Example venue | London | 19:30 | https://example.com/tickets |

`Date` and `Event` are required. `Venue`, `Location`, `Time`, and `Tickets` are optional. Use `YYYY-MM-DD` or UK `DD/MM/YYYY` dates. Set the sheet range to include the header and all event rows. `A:F` reads those columns from the spreadsheet's first tab; if you name the tab, use its exact name, such as `'Gig Dates'!A:F`.

For local builds, copy `.env.example` to `.env` and fill in the sheet ID and API key. For GitHub Pages, add `GOOGLE_SHEETS_API_KEY` as a repository Actions secret, and add `GOOGLE_SHEETS_SPREADSHEET_ID`, `GOOGLE_SHEETS_EVENT_RANGE`, and `GOOGLE_SHEETS_URL_RANGE` as repository Actions variables. The spreadsheet must be readable without signing in for an API-key-only request; share it as Viewer with “Anyone with the link”. The key is used only during the build and is not included in browser code. Because this is a static site, sheet changes appear after the next site build/deploy.

The Videos section also reads from Google Sheets at build time. Add a tab named `YT_URLS` with the headers `URL`, `Title`, and `Tag`; the default range is `'YT_URLS'!A:C`. Set `GOOGLE_SHEETS_URL_RANGE` if your columns or tab name differ. The creator line is omitted because the videos are all yours. The carousel highlights three videos and expands to show the rest.

The sheet readers are in `src/lib/events.ts`; the home page calls `getNextEvents(3)` and `getYouTubeVideos()`.

```sh
npm create astro@latest -- --template basics
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
│   └── favicon.svg
├── src
│   ├── assets
│   │   └── astro.svg
│   ├── components
│   │   └── Welcome.astro
│   ├── layouts
│   │   └── Layout.astro
│   └── pages
│       └── index.astro
└── package.json
```

To learn more about the folder structure of an Astro project, refer to [our guide on project structure](https://docs.astro.build/en/basics/project-structure/).

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
