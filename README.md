# StreamIt — Client-Side HTML5 Video Player

[![License: MIT](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)

**StreamIt** is a lightweight, client-side HTML5 web video player featuring a theater-style watch stage, local file & direct URL playback, client-side MP4 container demuxing (`MP4Box.js`), multi-track audio switching, and WebVTT/SRT subtitle synchronization.

> **Note:** This public repository contains the standalone **before-login client-side frontend** only. Server-side media management, authentication, and transcoding services are maintained separately.

---

## Features

- **Direct URL & Local File Playback** — Stream direct video URLs (`MP4`, `WebM`, `HLS`) or open local video files (`MP4`, `MKV`, `WebM`, `MOV`, `AVI`) via `URL.createObjectURL`.
- **Theater Watch Stage** — Full-viewport custom player UI with keyboard shortcuts (`Space`, `Left/Right`, `M`, `F`, `Esc`), playback speed control, aspect-ratio fit/fill toggle, and double-tap seek ripples.
- **Client-Side Audio Track Inspection** — Uses `MP4Box.js` and browser `HTMLMediaElement.audioTracks` to detect and switch embedded audio tracks.
- **Subtitle Engine & Sync Calibration** — Load local `.srt` or `.vtt` subtitle files (with automatic SRT-to-WebVTT conversion), customize text size and color, and adjust sync offset (`±0.5s` / `±5s`).

---

## Quick Start

Because this is a pure static frontend (HTML, CSS, vanilla JS), you can serve it with any static file server:

```bash
npx serve .
```

Then open `http://localhost:3000` in your browser.

---

## Folder Structure

```text
streamit-public/
├── assets/
│   └── images/          # Favicons & Open Graph images
├── css/
│   └── style.css        # Studio Obsidian UI & theater stage styles
├── js/
│   ├── mp4box.all.js    # Client-side ISO BMFF / MP4 demuxer
│   └── player.js        # Standalone client-side player engine
├── index.html           # Main player & visitor landing page
├── login.html           # Sign-in UI (requires private backend)
├── manifest.json        # Web app manifest
├── robots.txt
├── sitemap.xml
├── _headers             # Security & caching headers for static hosts
└── LICENSE              # MIT License
```

---

## License

This public frontend is licensed under the [MIT License](LICENSE).
