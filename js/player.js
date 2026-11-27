/**
 * StreamIt — Standalone Client-Side HTML5 Video Player
 *
 * Pure browser-side playback for direct URLs and local files:
 *  - Native <video> playback + URL.createObjectURL for local files
 *  - Client-side MP4Box container inspection for embedded audio track labels
 *  - WebVTT & SRT subtitle parser with live sync offset & styling controls
 *  - Full-viewport Theater Watch Stage with keyboard shortcuts & scrubber
 */

const videoPlayer = document.getElementById("videoPlayer");
const videoUrlInput = document.getElementById("videoUrlInput");
const loadButton = document.getElementById("loadButton");
const statusOverlay = document.getElementById("statusOverlay");
const audioSection = document.getElementById("audioSection");
const audioTrackList = document.getElementById("audioTrackList");
const audioTrackCount = document.getElementById("audioTrackCount");
const audioBrowserNotice = document.getElementById("audioBrowserNotice");
const localVideoFile = document.getElementById("localVideoFile");
const clearUrlBtn = document.getElementById("clearUrlBtn");
const videoTitleBar = document.getElementById("videoTitleBar");
const videoTitleEl = document.getElementById("videoTitle");
const videoTitleBadges = document.getElementById("videoTitleBadges");

let currentVideoUrl = "";
let currentFileName = "";
let currentLocalBlobUrl = null;
let loadedSubtitles = [];
let activeSubtitleIndex = -1;
let subtitleOffsetSeconds = 0;
let subtitleTextSize = "md";
let subtitleColor = "#ffffff";
let detectedAudioTracks = [];

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
let currentSpeedIndex = 2;

const LANG_NAMES = {
  eng: "English", en: "English",
  hin: "Hindi", hi: "Hindi",
  spa: "Spanish", es: "Spanish",
  fre: "French", fra: "French", fr: "French",
  ger: "German", deu: "German", de: "German",
  jpn: "Japanese", ja: "Japanese",
  kor: "Korean", ko: "Korean",
  zho: "Chinese", chi: "Chinese", zh: "Chinese",
  und: "Default",
};

function formatLang(code) {
  if (!code) return "Audio";
  const key = code.toLowerCase().trim();
  return LANG_NAMES[key] || key.toUpperCase();
}

function showToast(message, type = "info") {
  const container = document.getElementById("streamitToastContainer");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = `streamit-toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("fade-out");
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

function setStatus(msg, isError = false) {
  if (!statusOverlay) return;
  statusOverlay.textContent = msg;
  statusOverlay.style.color = isError ? "#f87171" : "#f8fafc";
  statusOverlay.style.display = msg ? "block" : "none";
}

function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) return "00:00";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

// ─── URL & Local File Loading ───────────────────────────────────────────────

function extractFilename(urlOrName) {
  try {
    const clean = urlOrName.split("?")[0].split("#")[0];
    return decodeURIComponent(clean.substring(clean.lastIndexOf("/") + 1)) || "Video Stream";
  } catch {
    return "Video Stream";
  }
}

function loadVideoSource(srcUrl, displayTitle, isLocal = false) {
  currentVideoUrl = srcUrl;
  currentFileName = displayTitle || extractFilename(srcUrl);

  const stageWrap = document.getElementById("videoStageWrap");
  if (stageWrap) stageWrap.style.display = "block";
  if (videoTitleBar) videoTitleBar.style.display = "flex";
  if (videoTitleEl) videoTitleEl.textContent = currentFileName;
  if (videoTitleBadges) {
    videoTitleBadges.innerHTML = `<span class="title-badge">${isLocal ? "LOCAL FILE" : "DIRECT URL"}</span>`;
  }

  const watchTitle = document.getElementById("watchMovieTitle");
  if (watchTitle) watchTitle.textContent = currentFileName;

  setStatus("Loading video...");
  videoPlayer.src = srcUrl;
  videoPlayer.load();

  if (isLocal && currentLocalBlobUrl && typeof MP4Box !== "undefined") {
    inspectLocalMp4Tracks(currentLocalBlobUrl);
  } else {
    renderAudioTracksFromVideo();
  }

  openWatchStage();
}

function inspectLocalMp4Tracks(blobUrl) {
  fetch(blobUrl)
    .then((r) => r.arrayBuffer())
    .then((buf) => {
      if (typeof MP4Box === "undefined") return;
      const mp4 = MP4Box.createFile();
      mp4.onReady = (info) => {
        const audio = (info.tracks || []).filter((t) => t.type === "audio");
        if (audio.length > 0) {
          detectedAudioTracks = audio.map((t, i) => ({
            index: i,
            label: `${formatLang(t.language)} (${t.codec || "AAC"})`,
          }));
          renderAudioTracksUI();
        }
      };
      buf.fileStart = 0;
      mp4.appendBuffer(buf.slice(0, Math.min(buf.byteLength, 4 * 1024 * 1024)));
      mp4.flush();
    })
    .catch(() => renderAudioTracksFromVideo());
}

function renderAudioTracksFromVideo() {
  const tracks = videoPlayer.audioTracks;
  if (tracks && tracks.length > 0) {
    detectedAudioTracks = Array.from(tracks).map((t, i) => ({
      index: i,
      label: t.label || formatLang(t.language) || `Track ${i + 1}`,
      enabled: t.enabled,
    }));
  } else {
    detectedAudioTracks = [{ index: 0, label: "Default Audio", enabled: true }];
  }
  renderAudioTracksUI();
}

function selectAudioTrack(idx) {
  const tracks = videoPlayer.audioTracks;
  if (tracks && tracks.length > 1) {
    for (let i = 0; i < tracks.length; i++) {
      tracks[i].enabled = i === idx;
    }
    showToast(`Switched audio to ${detectedAudioTracks[idx]?.label || `Track ${idx + 1}`}`, "success");
  } else if (detectedAudioTracks.length > 1 && audioBrowserNotice) {
    audioBrowserNotice.style.display = "flex";
    showToast("Enable experimental web platform features in browser flags to switch tracks.", "info");
  }
  renderAudioTracksUI(idx);
}

function renderAudioTracksUI(activeIdx = 0) {
  const pillsHtml = detectedAudioTracks
    .map(
      (t, i) =>
        `<button type="button" class="track-pill ${i === activeIdx ? "active" : ""}" data-audio-idx="${i}">${t.label}</button>`
    )
    .join("");

  if (audioSection && audioTrackList) {
    audioSection.style.display = detectedAudioTracks.length > 0 ? "block" : "none";
    audioTrackList.innerHTML = pillsHtml;
    if (audioTrackCount) audioTrackCount.textContent = `${detectedAudioTracks.length}`;
  }

  const popupList = document.getElementById("popupAudioList");
  const drawerList = document.getElementById("drawerAudioTrackList");
  const popupHtml = detectedAudioTracks
    .map(
      (t, i) => `
      <button type="button" class="glass-popup-item ${i === activeIdx ? "active" : ""}" data-audio-idx="${i}">
        <span class="item-title">${t.label}</span>
        <svg class="check-glyph" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
      </button>`
    )
    .join("");

  if (popupList) popupList.innerHTML = popupHtml;
  if (drawerList) drawerList.innerHTML = popupHtml;

  document.querySelectorAll("[data-audio-idx]").forEach((btn) => {
    btn.addEventListener("click", () => selectAudioTrack(Number(btn.dataset.audioIdx)));
  });
}

// ─── Subtitles (SRT / WebVTT) ───────────────────────────────────────────────

function srtToVtt(srtText) {
  const normalized = srtText.replace(/\r+/g, "").trim();
  const blocks = normalized.split("\n\n");
  const cues = ["WEBVTT\n"];
  for (const block of blocks) {
    const lines = block.split("\n");
    if (lines.length < 2) continue;
    const timeLineIdx = lines[0].includes("-->") ? 0 : 1;
    if (!lines[timeLineIdx] || !lines[timeLineIdx].includes("-->")) continue;
    const timing = lines[timeLineIdx].replace(/,/g, ".");
    const text = lines.slice(timeLineIdx + 1).join("\n");
    cues.push(`${timing}\n${text}\n`);
  }
  return cues.join("\n");
}

function parseVttCues(vttText) {
  const lines = vttText.replace(/\r+/g, "").split("\n");
  const cues = [];
  let i = 0;
  const toSec = (ts) => {
    const parts = ts.trim().split(":").map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return 0;
  };
  while (i < lines.length) {
    if (lines[i].includes("-->")) {
      const [startStr, endStr] = lines[i].split("-->").map((s) => s.trim().split(" ")[0]);
      const start = toSec(startStr);
      const end = toSec(endStr);
      i++;
      const textLines = [];
      while (i < lines.length && lines[i].trim() !== "") {
        textLines.push(lines[i]);
        i++;
      }
      cues.push({ start, end, text: textLines.join("<br>") });
    } else {
      i++;
    }
  }
  return cues;
}

function addSubtitleTrack(label, rawText) {
  const vtt = rawText.trim().startsWith("WEBVTT") ? rawText : srtToVtt(rawText);
  const cues = parseVttCues(vtt);
  loadedSubtitles.push({ label, cues });
  activeSubtitleIndex = loadedSubtitles.length - 1;
  renderSubtitlesUI();
  showToast(`Loaded subtitle: ${label}`, "success");
}

function renderSubtitlesUI() {
  const offItem = `
    <button type="button" class="glass-popup-item ${activeSubtitleIndex === -1 ? "active" : ""}" data-sub-idx="-1">
      <span class="item-title">Off</span>
      <svg class="check-glyph" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
    </button>`;
  const items = loadedSubtitles
    .map(
      (s, i) => `
      <button type="button" class="glass-popup-item ${activeSubtitleIndex === i ? "active" : ""}" data-sub-idx="${i}">
        <span class="item-title">${s.label}</span>
        <svg class="check-glyph" viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
      </button>`
    )
    .join("");

  const popupList = document.getElementById("popupSubtitleList");
  const drawerList = document.getElementById("drawerSubtitleList");
  if (popupList) popupList.innerHTML = offItem + items;
  if (drawerList) drawerList.innerHTML = offItem + items;

  document.querySelectorAll("[data-sub-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeSubtitleIndex = Number(btn.dataset.subIdx);
      renderSubtitlesUI();
      updateSubtitleOverlay();
    });
  });
}

function updateSubtitleOverlay() {
  const overlay = document.getElementById("customSubtitleOverlay");
  if (!overlay) return;
  if (activeSubtitleIndex < 0 || !loadedSubtitles[activeSubtitleIndex]) {
    overlay.innerHTML = "";
    return;
  }
  const t = videoPlayer.currentTime - subtitleOffsetSeconds;
  const active = loadedSubtitles[activeSubtitleIndex].cues.find((c) => t >= c.start && t <= c.end);
  overlay.innerHTML = active ? `<span class="subtitle-cue">${active.text}</span>` : "";
  overlay.style.color = subtitleColor;
  overlay.style.fontSize = subtitleTextSize === "sm" ? "0.95rem" : subtitleTextSize === "lg" ? "1.45rem" : "1.15rem";
}

// ─── Theater Watch Stage Controls ───────────────────────────────────────────

function openWatchStage() {
  const stage = document.getElementById("hotstarWatchStage");
  const surface = document.getElementById("hotstarVideoSurface");
  if (!stage || !surface) return;
  surface.prepend(videoPlayer);
  stage.style.display = "flex";
  document.body.style.overflow = "hidden";
  videoPlayer.play().catch(() => {});
}

function closeWatchStage() {
  const stage = document.getElementById("hotstarWatchStage");
  const container = document.getElementById("mainPlayerContainer");
  if (!stage || !container) return;
  videoPlayer.pause();
  container.prepend(videoPlayer);
  stage.style.display = "none";
  document.body.style.overflow = "";
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
}

window.downloadVideo = function downloadVideo() {
  if (!currentVideoUrl) return;
  const a = document.createElement("a");
  a.href = currentVideoUrl;
  a.download = currentFileName || "video.mp4";
  a.target = "_blank";
  document.body.appendChild(a);
  a.click();
  a.remove();
};

// ─── Event Wiring ───────────────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
  renderSubtitlesUI();

  // Visitor Hero interactive chips & trigger
  const mockupTrigger = document.getElementById("mockupPlayTrigger");
  if (mockupTrigger && videoUrlInput) {
    mockupTrigger.addEventListener("click", () => {
      videoUrlInput.focus();
      videoUrlInput.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  const howToHeader = document.getElementById("howToHeader");
  const howToBody = document.getElementById("howToBody");
  if (howToHeader && howToBody) {
    howToHeader.addEventListener("click", () => {
      const open = howToBody.style.display === "block";
      howToBody.style.display = open ? "none" : "block";
      howToHeader.setAttribute("aria-expanded", String(!open));
    });
  }

  if (videoUrlInput && clearUrlBtn) {
    videoUrlInput.addEventListener("input", () => {
      clearUrlBtn.style.display = videoUrlInput.value ? "flex" : "none";
    });
    clearUrlBtn.addEventListener("click", () => {
      videoUrlInput.value = "";
      clearUrlBtn.style.display = "none";
      videoUrlInput.focus();
    });
    videoUrlInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") loadButton?.click();
    });
  }

  if (loadButton) {
    loadButton.addEventListener("click", () => {
      const url = videoUrlInput?.value.trim();
      if (!url) {
        showToast("Please enter a direct video URL or choose a local file.", "error");
        return;
      }
      loadVideoSource(url, extractFilename(url), false);
    });
  }

  if (localVideoFile) {
    localVideoFile.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (currentLocalBlobUrl) URL.revokeObjectURL(currentLocalBlobUrl);
      currentLocalBlobUrl = URL.createObjectURL(file);
      loadVideoSource(currentLocalBlobUrl, file.name, true);
    });
  }

  // Video events
  videoPlayer.addEventListener("playing", () => {
    setStatus("");
    const spinner = document.getElementById("hotstarBufferingSpinner");
    if (spinner) spinner.style.display = "none";
    const playIcon = document.getElementById("watchPlayIcon");
    const pauseIcon = document.getElementById("watchPauseIcon");
    if (playIcon) playIcon.style.display = "none";
    if (pauseIcon) pauseIcon.style.display = "block";
  });

  videoPlayer.addEventListener("pause", () => {
    const playIcon = document.getElementById("watchPlayIcon");
    const pauseIcon = document.getElementById("watchPauseIcon");
    if (playIcon) playIcon.style.display = "block";
    if (pauseIcon) pauseIcon.style.display = "none";
  });

  videoPlayer.addEventListener("waiting", () => {
    const spinner = document.getElementById("hotstarBufferingSpinner");
    if (spinner) spinner.style.display = "flex";
  });

  videoPlayer.addEventListener("error", () => {
    setStatus("Unable to play this video source (check URL or CORS headers).", true);
    showToast("Playback failed. Ensure the URL allows browser playback (CORS).", "error");
  });

  videoPlayer.addEventListener("timeupdate", () => {
    const playedBar = document.getElementById("hotstarPlayedBar");
    const thumb = document.getElementById("hotstarThumb");
    const remEl = document.getElementById("hotstarTimeRemaining");
    if (videoPlayer.duration) {
      const pct = (videoPlayer.currentTime / videoPlayer.duration) * 100;
      if (playedBar) playedBar.style.width = `${pct}%`;
      if (thumb) thumb.style.left = `${pct}%`;
      if (remEl) remEl.textContent = `-${formatTime(videoPlayer.duration - videoPlayer.currentTime)}`;
    }
    updateSubtitleOverlay();
  });

  // Watch stage buttons
  document.getElementById("watchBackBtn")?.addEventListener("click", closeWatchStage);
  document.getElementById("watchPlayPauseBtn")?.addEventListener("click", () => {
    if (videoPlayer.paused) videoPlayer.play().catch(() => {});
    else videoPlayer.pause();
  });
  document.getElementById("watchRewind10Btn")?.addEventListener("click", () => {
    videoPlayer.currentTime = Math.max(0, videoPlayer.currentTime - 10);
  });
  document.getElementById("watchForward10Btn")?.addEventListener("click", () => {
    videoPlayer.currentTime = Math.min(videoPlayer.duration || Infinity, videoPlayer.currentTime + 10);
  });

  const volumeSlider = document.getElementById("watchVolumeSlider");
  const muteBtn = document.getElementById("watchMuteBtn");
  if (volumeSlider) {
    volumeSlider.addEventListener("input", () => {
      videoPlayer.volume = Number(volumeSlider.value);
      videoPlayer.muted = videoPlayer.volume === 0;
    });
  }
  if (muteBtn) {
    muteBtn.addEventListener("click", () => {
      videoPlayer.muted = !videoPlayer.muted;
      const hi = document.getElementById("watchVolHighIcon");
      const lo = document.getElementById("watchVolMutedIcon");
      if (hi) hi.style.display = videoPlayer.muted ? "none" : "block";
      if (lo) lo.style.display = videoPlayer.muted ? "block" : "none";
    });
  }

  const speedBtn = document.getElementById("watchSpeedBtn");
  if (speedBtn) {
    speedBtn.addEventListener("click", () => {
      currentSpeedIndex = (currentSpeedIndex + 1) % PLAYBACK_SPEEDS.length;
      const rate = PLAYBACK_SPEEDS[currentSpeedIndex];
      videoPlayer.playbackRate = rate;
      speedBtn.textContent = `${rate}x`;
    });
  }

  const aspectBtn = document.getElementById("watchAspectBtn");
  if (aspectBtn) {
    aspectBtn.addEventListener("click", () => {
      const fill = videoPlayer.style.objectFit === "cover";
      videoPlayer.style.objectFit = fill ? "contain" : "cover";
    });
  }

  const fsBtn = document.getElementById("watchFullscreenBtn");
  const stage = document.getElementById("hotstarWatchStage");
  if (fsBtn && stage) {
    fsBtn.addEventListener("click", () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else stage.requestFullscreen().catch(() => {});
    });
  }

  // Scrubber click
  const scrubber = document.getElementById("hotstarScrubber");
  if (scrubber) {
    scrubber.addEventListener("click", (e) => {
      if (!videoPlayer.duration) return;
      const rect = scrubber.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      videoPlayer.currentTime = ratio * videoPlayer.duration;
    });
  }

  // Popups
  const audioBtn = document.getElementById("watchAudioBtn");
  const audioMenu = document.getElementById("watchAudioMenu");
  const subsBtn = document.getElementById("watchSubsBtn");
  const subsMenu = document.getElementById("watchSubsMenu");

  audioBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (subsMenu) subsMenu.style.display = "none";
    if (audioMenu) audioMenu.style.display = audioMenu.style.display === "block" ? "none" : "block";
  });
  subsBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (audioMenu) audioMenu.style.display = "none";
    if (subsMenu) subsMenu.style.display = subsMenu.style.display === "block" ? "none" : "block";
  });
  document.addEventListener("click", () => {
    if (audioMenu) audioMenu.style.display = "none";
    if (subsMenu) subsMenu.style.display = "none";
  });

  // Subtitle tabs & settings
  document.querySelectorAll(".subs-tab-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll(".subs-tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const target = btn.dataset.subtab;
      const tPanel = document.getElementById("subsPanelTracks");
      const aPanel = document.getElementById("subsPanelAppearance");
      if (tPanel) tPanel.style.display = target === "tracks" ? "block" : "none";
      if (aPanel) aPanel.style.display = target === "appearance" ? "block" : "none";
    });
  });

  document.querySelectorAll("#subSizeControl .sub-seg-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll("#subSizeControl .sub-seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      subtitleTextSize = btn.dataset.size || "md";
      updateSubtitleOverlay();
    });
  });

  document.querySelectorAll("#subColorControl .color-swatch").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      document.querySelectorAll("#subColorControl .color-swatch").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      subtitleColor = btn.dataset.color || "#ffffff";
      updateSubtitleOverlay();
    });
  });

  const syncDisp = document.getElementById("subSyncValue");
  const updateSync = (delta, reset = false) => {
    subtitleOffsetSeconds = reset ? 0 : Math.round((subtitleOffsetSeconds + delta) * 10) / 10;
    if (syncDisp) syncDisp.textContent = `${subtitleOffsetSeconds.toFixed(1)}s`;
    updateSubtitleOverlay();
  };
  document.getElementById("subSyncCoarseMinusBtn")?.addEventListener("click", (e) => { e.stopPropagation(); updateSync(-5); });
  document.getElementById("subSyncMinusBtn")?.addEventListener("click", (e) => { e.stopPropagation(); updateSync(-0.5); });
  document.getElementById("subSyncPlusBtn")?.addEventListener("click", (e) => { e.stopPropagation(); updateSync(0.5); });
  document.getElementById("subSyncCoarsePlusBtn")?.addEventListener("click", (e) => { e.stopPropagation(); updateSync(5); });
  syncDisp?.addEventListener("click", (e) => { e.stopPropagation(); updateSync(0, true); });

  // Local subtitle upload & direct URL load
  const drawerSubFileInput = document.getElementById("drawerSubFileInput");
  document.getElementById("drawerUploadSubBtn")?.addEventListener("click", () => drawerSubFileInput?.click());
  drawerSubFileInput?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    addSubtitleTrack(file.name, await file.text());
  });

  document.getElementById("drawerFetchSubUrlBtn")?.addEventListener("click", async () => {
    const url = document.getElementById("drawerSubUrlInput")?.value.trim();
    if (!url) return;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      addSubtitleTrack(extractFilename(url), await res.text());
    } catch {
      showToast("Could not fetch subtitle URL (check CORS).", "error");
    }
  });

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (stage?.style.display !== "flex") return;
    if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    if (e.key === "Escape") closeWatchStage();
    else if (e.key === " ") { e.preventDefault(); videoPlayer.paused ? videoPlayer.play() : videoPlayer.pause(); }
    else if (e.key === "ArrowLeft") videoPlayer.currentTime = Math.max(0, videoPlayer.currentTime - 10);
    else if (e.key === "ArrowRight") videoPlayer.currentTime = Math.min(videoPlayer.duration || Infinity, videoPlayer.currentTime + 10);
    else if (e.key.toLowerCase() === "m") muteBtn?.click();
    else if (e.key.toLowerCase() === "f") fsBtn?.click();
  });
});
