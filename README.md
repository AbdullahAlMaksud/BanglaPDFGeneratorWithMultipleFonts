# Prishtha

[Open Prishtha](https://prishtha.abdullahalmaksud.com) to write in Markdown, plain text or rich text. Start with a title or type directly in the document. Each mode remembers its last local draft.

## Getting around

The feather marks the top left of the editor. The title and controls stay in place while the document scrolls. Hover over a header or formatting icon, or focus it with Tab, to see its label in a shadcn/ui tooltip.

| Action | How to get there |
| --- | --- |
| Start a draft | Select **+** at the top right. |
| Open the main menu | Select **…** or press **Ctrl/⌘ + Shift + H**. |
| Switch drafts, import a text or Markdown file, or delete a draft | Open **… → My drafts** or press **Ctrl/⌘ + S**. |
| Change editor mode | Choose **Markdown**, **Plain text** or **Rich text** under **Editor mode** in the main menu. |
| Align the title with the text or place it beside the feather | Open **… → Writing settings → Title position**. |
| Resize the writing area | Open **… → Writing settings → Writing area width** and choose **Narrow**, **Default** or **Wide**. |

Drafts are stored separately for each domain. If you wrote on [the Vercel domain](https://prishtha-three.vercel.app), reopen that address in the same browser profile to find those drafts.

## Writing

- Narrow limits the writing column to 560 px. Default keeps the original 752 px limit. Wide uses the available space with small side margins. The setting applies to all three editors, the formatting toolbar and preview, and stays in this browser. **Align with text** keeps the title on the same left margin. Shared readers and PDF exports keep their own layout.
- Markdown and rich text each have a formatting toolbar. Use the chevron to collapse or expand it. The app remembers each mode separately.
- In Markdown and rich text, type / at the start of a line or after a space. Filter by name, shortcut or Bengali keyword (for example /h2, /table, /উদ্ধৃতি). Use the arrow keys with Enter or Tab, click a choice, or dismiss with Escape. The selected sample is ready to overwrite.
- Markdown shows formatting as you write. Move out of a table to see the grid, then click a cell to edit its source. The Markdown file retains the original markup.
- Use Preview to view Markdown tables, tasks, links and headings. Remote Markdown images are represented by alt text to avoid background requests. Rich text uses Lexical with a formatting toolbar and slash commands.
- In Writing settings, expand Focus mode to change the writing, short break and long break durations. The default is 25, 5 and 10 minutes. Start begins a repeating four-round cycle. Move the timer using its grip, minimize, pause, reset or skip a phase. The minimized timer fills from left to right as each interval elapses. The timer survives reloads in this tab. End stops the session.
- Writing settings offers 13 color palettes and five illustrated backgrounds. Select **AMOLED** for pure black or **Plain white** for white paper. Both clear the illustration. You can add one again under **Vector background**. The feather and icon hover colors follow the active palette.
- Adjust font, type size and typing sounds or enter fullscreen from the same settings panel.
- Export source as Markdown, text or rich HTML. Download PDF creates A4 pages locally using browser-rendered images. Choose Print / Save as PDF for selectable text.
- Open the app online once. Wait for “Ready to write offline” in settings before disconnecting. Reopen the same address in the same browser profile. External embeds and Gemini require connectivity. Close all app tabs to activate a cached update.

## Privacy and storage

Drafts use localStorage on the current origin. They are not synced between browsers or domains. Clearing site data deletes them. Download regular backups. Older plain and Lexical files from the same origin are imported on first use without overwriting their original keys.

The Gemini assistant can fix spelling, polish writing or translate between English and Bengali. For translation and polishing, enter an optional style prompt in either language (up to 1,200 characters). Select text to open a floating menu for spelling, polishing or translation. Alt + F10 focuses the selection menu. Only the selected text is sent when using this menu. Gemini in the three-dot menu always processes the entire draft body, even with a selection. Code blocks and inline code in rich text are skipped. Review the result and choose Replace selection, Replace entire text, Add below or Save as new draft. Add below appends only the suggested text to the end of the current document and keeps all original content. A separate draft keeps the surrounding text. Long passages can take several requests. Nothing is applied until every part is ready. The title and API key stay out of the prompt.

The Gemini assistant prioritizes a personal [Google AI Studio key](https://aistudio.google.com/apikey). This key stays in page memory until reload and sends the chosen text and any style prompt directly to Google. If the key field is empty, the text goes to the site’s Gemini endpoint and then to Google using the server key. An invalid personal key never triggers a retry on the default key. Review suggestions and save a separate copy. Google quotas and pricing apply.

## Shared links

Open Share document from the three-dot menu to create a read-only snapshot. Shared links open a full-window reader with Edit a copy at the top right. The link icon copies the complete one-click link without another upload. The logo returns to the local editor. When GitHub uploads are enabled, the browser encrypts the title and document with a fresh AES-GCM key. Only the encrypted file goes to the public shared-documents branch. Anyone with the complete URL, including its fragment, can read and forward the snapshot. The snapshot is independent of later edits and may persist indefinitely in Git history. There is no link revocation control. Readers can choose Edit a copy to work on a new draft in their browser. Edits never overwrite the snapshot or an existing draft. Rich-text embeds appear as labels in the reader and local copies.

New shares use one link. Legacy six-character paths still open with their original keys. After unlocking one, the copy button provides the complete one-click link. A new GitHub share uses a compact #r fragment with the upload day and the complete 256-bit key. The browser derives a one-way lookup token from that key. The server hashes the token to name the file. Old #read= links remain valid. Compact versions of earlier links include the original random file ID. Link-only copies carry the entire encrypted file and remain longer.

For deployment, set PRISHTHA_GITHUB_TOKEN on the server only. Use a fine-grained token scoped to this repository with Contents read and write, then redeploy. The share endpoint creates a new random .bin file under `documents/YYYY-MM-DD/` (Asia/Dhaka) on the existing shared-documents branch. Earlier links to files under `documents/` still open. It never accepts a user-defined path or branch. The per-instance rate limit provides basic burst protection. Use platform rate limits for sustained public traffic. The upload limit is 512 KiB. Without a server token, short documents can use link-only copies up to 5,600 encrypted bytes with no upload.

## Development

Use Node 24 and Bun. Run `bun install --frozen-lockfile`, then `bun run dev`. Run `bun run test`, `bun run lint`, `bun run typecheck` and `bun run build` before publishing. To exercise the offline cache, run `bun run start` after building and use localhost. The build generates public/sw.js from the Next.js output and local assets.

The active workspace lives in src/features/workspace. The Lexical editor and its custom blocks live in src/features/rich-text-editor. Legacy editor prototypes are retained outside the active page.
