# Prishtha

[Open Prishtha](https://prishtha-three.vercel.app) for a full-window, offline writing space. Type a title or start in the body. Each mode remembers its last draft. Open the folder to switch drafts, import a Markdown or plain text file, or delete a draft.

## Writing

- The top-right toolbar shrinks, expands and hides. Restore it with the eye or Ctrl/Cmd + Shift + H.
- Scroll down to hide the toolbar and keep the title pinned. Scroll all the way to the top to restore the toolbar, or use the eye to show it mid-draft. Manually hiding it keeps it hidden even at the top.
- In Markdown and rich text, type / at the start of a line or after a space. Filter by name, shortcut or Bengali keyword (for example /h2, /table, /উদ্ধৃতি). Use the arrow keys with Enter or Tab, click a choice, or dismiss with Escape. The selected sample is ready to overwrite.
- Markdown shows formatting as you write. Move out of a table to see the grid, then click a cell to edit its source. The Markdown file retains the original markup.
- Use the eye to preview Markdown tables, tasks, links and headings. Remote Markdown images are represented by alt text to avoid background requests. Rich text uses Lexical with a formatting menu and slash commands.
- Settings include fullscreen, 12 color palettes, five illustrated backgrounds, a plain white preset, type size, fonts and typing sounds.
- Export source as Markdown, text or rich HTML. Download PDF creates A4 pages locally using browser-rendered images. Choose Print / Save as PDF for selectable text.
- Open the app online once. Wait for “Ready to write offline” in settings before disconnecting. Reopen the same address in the same browser profile. External embeds and Gemini require connectivity. Close all app tabs to activate a cached update.

## Privacy and storage

Drafts use localStorage on the current origin. They are not synced between browsers or domains. Clearing site data deletes them. Download regular backups. Older plain and Lexical files from the same origin are imported on first use without overwriting their original keys.

The Gemini assistant prioritizes a personal [Google AI Studio key](https://aistudio.google.com/apikey). This key stays in page memory until reload and sends the draft body directly to Google. If the key field is empty, the text goes to the site’s Gemini endpoint and then to Google using the server key. An invalid personal key never triggers a retry on the default key. Review suggestions and save a separate copy. Google quotas and pricing apply.

## Development

Use Node 24 and Bun. Run `bun install --frozen-lockfile`, then `bun run dev`. Run `bun run test`, `bun run lint`, `bun run typecheck` and `bun run build` before publishing. To exercise the offline cache, run `bun run start` after building and use localhost. The build generates public/sw.js from the Next.js output and local assets.

The active workspace lives in src/features/workspace. The Lexical editor and its custom blocks live in src/features/rich-text-editor. Legacy editor prototypes are retained outside the active page.
