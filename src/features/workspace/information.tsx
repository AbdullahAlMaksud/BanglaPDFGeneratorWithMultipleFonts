import { TextSelect, Share2, Sparkles, PanelsTopLeft } from "lucide-react";

export function About() {
  return (
    <div className="info-copy">
      <div className="about-brand">
        <span className="brand" />
        Prishtha
      </div>
      <p>
        A quiet place to write in Markdown, rich text or plain text. Once the offline cache is
        ready, you can write, reopen drafts and download PDFs without a connection.
      </p>
      <strong>
        <PanelsTopLeft />
        Writing
      </strong>
      <p>
        Use + for a new draft. Each editor remembers its last draft. Type / in Markdown or rich text
        to insert blocks. Choose Writing settings to adjust the title position, colors, background
        and fonts.
      </p>
      <strong>Focus mode</strong>
      <p>
        In Writing settings, start a timer or adjust focus and break lengths. A long break follows
        the fourth round. Drag the grip to move the clock, or minimize it to keep writing.
      </p>
      <strong>
        <TextSelect />
        Selected text
      </strong>
      <p>
        Select a passage to polish it, correct spelling or translate between Bengali and English.
        Alt + F10 focuses the floating menu. Replace the selection or choose Add below to keep the
        original and append the result at the end of the draft.
      </p>
      <strong>
        <Sparkles />
        Entire draft
      </strong>
      <p>
        Gemini in the three-dot menu always uses the entire draft body. You can specify a style for
        translation or polishing. Replace the body or save a separate copy.
      </p>
      <strong>
        <Share2 />
        Sharing
      </strong>
      <p>
        Share document creates a read-only snapshot. With Short URL, send the access key separately.
        One-click links include the key. Edit a copy creates a separate draft in the reader’s
        browser. To share a later version, create a new link. Keep a downloaded copy of important
        work.
      </p>
    </div>
  );
}
export function PrivacyPolicy() {
  return (
    <div className="info-copy">
      <strong>Drafts on this device</strong>
      <p>
        Prishtha saves drafts and preferences in this browser. They are specific to this site
        address and browser profile. Clearing site data can permanently remove them. The offline
        cache holds application files. A running or paused focus timer is saved in this tab for
        reloads. PDF export runs on your device.
      </p>
      <strong>Gemini</strong>
      <p>
        Choosing a tool opens a preview form. Generating sends the selected passage or the entire
        draft body, plus any style prompt, to Google Gemini. The document title is excluded. A
        personal API key takes priority and stays in memory until reload. With it, requests go
        directly to Google. Otherwise they pass through our Vercel server using the site key.
      </p>
      <strong>Sharing and retention</strong>
      <p>
        Only an explicit upload sends a snapshot. The browser encrypts the title and document,
        including rich content, before our server saves the encrypted file to the public
        shared-documents branch on GitHub in daily folders (Dhaka time). File sizes and commit times
        are public. Git history may retain the snapshot indefinitely. Removing your local draft does
        not revoke a link.
      </p>
      <p>
        Short URLs contain a six-character code. The reader needs a separate access key, which is
        checked locally. One-click links contain the key after #. A link-only copy also contains the
        document there. Anyone with the link and its key can read, save and forward it. Links may
        remain in browser history, clipboard managers and messaging apps. Avoid sharing confidential
        data.
      </p>
      <strong>Other services</strong>
      <p>
        Vercel hosts this site. Opening an uploaded snapshot requests the encrypted file from
        GitHub. External embeds may contact their providers. These services may receive connection
        details such as your IP address.
      </p>
    </div>
  );
}
