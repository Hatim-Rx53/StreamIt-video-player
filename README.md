<div align="center">
  <img src="assets/images/og-image.webp" alt="StreamIt Client-Side HTML5 Video Player" width="100%" />

  <h1>StreamIt — Client-Side HTML5 Video Player</h1>

  <p>
    A lightweight, zero-dependency-runtime HTML5 web video player featuring a theater-style watch stage, local file &amp; direct URL playback, client-side MP4 container demuxing, multi-track audio inspection, and WebVTT/SRT subtitle synchronization.
  </p>

  <p>
    <a href="https://streamit.qzz.io/"><img src="https://img.shields.io/badge/Live_Demo-streamit.qzz.io-8b5cf6?style=flat-square" alt="Live Demo" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License: MIT" /></a>
    <img src="https://img.shields.io/badge/Stack-HTML5%20%7C%20CSS3%20%7C%20Vanilla%20JS-0f172a?style=flat-square" alt="Stack: HTML5, CSS3, Vanilla JS" />
  </p>
</div>

> **Note:** This public repository contains the standalone **before-login client-side frontend** only. Server-side media management, authentication, and transcoding services are maintained separately.

---

## Features

- **Direct URL & Local File Playback** — Stream direct video URLs (`MP4`, `WebM`, `HLS`) or open local video files (`MP4`, `MKV`, `WebM`, `MOV`, `AVI`) directly in your browser via `URL.createObjectURL` with zero uploads.
- **Theater Watch Stage** — Full-viewport custom player UI with playback speed control (`0.5x`–`2x`), aspect-ratio fit/fill toggle, double-tap seek ripples, and toast notifications.
- **Client-Side Audio Track Inspection** — Uses `MP4Box.js` and browser `HTMLMediaElement.audioTracks` to inspect and switch embedded audio tracks.
- **Subtitle Engine & Sync Calibration** — Load local `.srt` or `.vtt` subtitle files (with automatic SRT-to-WebVTT conversion) or fetch CORS-enabled subtitle URLs, customize text size and color, and fine-tune sync offset (`±0.5s` / `±5s`).

---

## Preview

<table>
  <tr>
    <td align="center"><strong>Main Player Landing Page</strong></td>
    <td align="center"><strong>Sign-In UI (Static Preview)</strong></td>
  </tr>
  <tr>
    <td><img src="assets/images/preview-player.png" alt="StreamIt Main Player Landing Page" width="100%" /></td>
    <td><img src="assets/images/preview-login.png" alt="StreamIt Sign-In UI Static Preview" width="100%" /></td>
  </tr>
</table>

---

## Keyboard Shortcuts

Available when the Theater Watch Stage is open:

| Key | Action |
| --- | --- |
| `Space` | Play / Pause |
| `←` (`ArrowLeft`) | Seek backward 10 seconds |
| `→` (`ArrowRight`) | Seek forward 10 seconds |
| `M` | Mute / Unmute |
| `F` | Toggle Fullscreen |
| `Esc` | Exit Theater Watch Stage |
| `Enter` *(URL input)* | Load video URL |

---

## Quick Start

Because this is a pure static frontend (HTML, CSS, vanilla JS), you can serve it with any static file server:

```bash
npx serve .
```

Or with Python:

```bash
python -m http.server 3000
```

Then open `http://localhost:3000` in your browser.

---

## Browser Compatibility & Notes

- **Codecs & Containers:** Playback depends on your browser's native `<video>` codec support (e.g., H.264/AAC MP4 and VP9/Opus WebM are widely supported; MKV/HEVC support varies by browser and OS).
- **CORS:** Remote video URLs and remote `.srt`/`.vtt` subtitle URLs must allow cross-origin requests (`Access-Control-Allow-Origin`) when loaded directly by the browser.
- **Audio Track Switching:** Programmatic switching via `HTMLMediaElement.audioTracks` requires browser support (e.g., Safari or Chromium with Experimental Web Platform features enabled); `MP4Box.js` still inspects and displays track metadata for local MP4 files.

---

## Folder Structure

```text
streamit-public/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   └── PULL_REQUEST_TEMPLATE.md
├── assets/
│   └── images/            # Favicons, Open Graph banners, & README previews
├── css/
│   └── style.css          # Studio Obsidian UI & theater stage styles
├── js/
│   ├── mp4box.all.js      # Client-side ISO BMFF / MP4 demuxer
│   └── player.js          # Standalone client-side player engine
├── index.html             # Main player & visitor landing page
├── login.html             # Sign-in UI (static preview; requires private backend)
├── manifest.json          # Web app manifest
├── robots.txt
├── sitemap.xml
├── _headers               # Security & caching headers for static hosts
└── LICENSE                # MIT License
```

---

## Contributing

Contributions, bug reports, and UI/player improvements are welcome! Please open an issue using the templates in `.github/ISSUE_TEMPLATE/` or submit a pull request.

## License

This public frontend is licensed under the [MIT License](LICENSE).
