# Deploy Prishtha

The GitHub repository AbdullahAlMaksud/prishtha is connected to the prishtha project under AlMaksud Labs. The production branch is main. Confirm the Vercel build finishes and check [the public alias](https://prishtha-three.vercel.app).

Use the Next.js preset with the build command `bun run build`. This command also generates the versioned service worker. There is no required server key. Gemini uses a key provided by the person requesting a suggestion.

For a manual deployment, verify the project with `vercel project inspect prishtha --scope al-maksud-labs` and run `vercel deploy --prod --scope al-maksud-labs`.

## Release checks

1. Open the production URL in a fresh browser profile and verify settings show offline readiness.
2. Disconnect the browser, reload, and edit a draft in each mode. Switch modes, reload and verify titles, content and formatting.
3. Check a Bengali Markdown document with a table in preview and PDF. Verify input, scroll, compact mode, hidden mode and restore on a small viewport.
4. Reconnect and check the assistant with a test draft and authorized key. The suggestion must leave the original intact.
