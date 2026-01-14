# Gemini Chat Export

A Tampermonkey Userscript to export your chat history from Google Gemini for Business (`business.gemini.google`) to a Markdown file.

## Features

- **Full History Export**: Extracts both User and Gemini messages.
- **Preserves Formatting**: Keeps the original Markdown (bolding, headers, lists, code blocks, tables).
- **Shadow DOM Traversal**: Intelligently finds content hidden inside Gemini's Web Components.
- **Auto-Naming**: Uses the chat title for the filename (e.g., `Chat_Title_2026-01-14.md`).

## Installation

1. Install the **Tampermonkey** extension for your browser (Chrome, Edge, Firefox, Safari).
2. Create a new script in Tampermonkey.
3. Copy the contents of `gemini_export.user.js` into the script editor.
4. Save the script (Ctrl+S / Cmd+S).

## Usage

1. Open a chat in [Gemini Business](https://business.gemini.google/).
2. Wait for the page to load. A blue button **"Export MD (v1.1)"** will appear in the top-right corner.
3. Scroll deeply to ensure all messages are loaded (Gemini lazy-loads older history).
4. Click the **Export** button.
5. A `.md` file will automatically download.

## Troubleshooting

- **Button not appearing?** Refresh the page. The script waits 3 seconds after load to inject the button.
- **Empty export?** Ensure you are on the `business.gemini.google` domain. The script is currently matched to that specific domain.
- **Missing formatting?** The script attempts to read the raw Markdown property. If Gemini updates their internal code, this might break. Please verify the exported file.
