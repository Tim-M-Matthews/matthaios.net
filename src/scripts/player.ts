const player = document.querySelector<HTMLElement>("#player");
const stage = document.querySelector<HTMLElement>("#stage");
const statusEl = document.querySelector<HTMLElement>("#status");
const playButton = document.querySelector<HTMLButtonElement>("#play");
const seek = document.querySelector<HTMLInputElement>("#seek");
const elapsedEl = document.querySelector<HTMLElement>("#elapsed");
const durationEl = document.querySelector<HTMLElement>("#duration");
const video = document.querySelector<HTMLVideoElement>("#video");
const audio = document.querySelector<HTMLAudioElement>("#audio");
const clipButtons = [
  ...document.querySelectorAll<HTMLButtonElement>("[data-clip]"),
];

if (
  !player ||
  !stage ||
  !statusEl ||
  !playButton ||
  !seek ||
  !elapsedEl ||
  !durationEl ||
  !video ||
  !audio
) {
  throw new Error("Player markup is missing.");
}

const playerEl = player;
const stageEl = stage;
const messageEl = statusEl;
const playEl = playButton;
const seekEl = seek;
const elapsed = elapsedEl;
const totalTime = durationEl;
const videoEl = video;
const audioEl = audio;

let current: HTMLMediaElement | null = null;
let currentButton: HTMLButtonElement | null = null;
let dragging = false;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${minutes}:${secs.toString().padStart(2, "0")}`;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function setPlaying(isPlaying: boolean): void {
  playEl.textContent = isPlaying ? "Pause" : "Play";
  playEl.setAttribute("aria-pressed", String(isPlaying));
}

function paint(media: HTMLMediaElement): void {
  const length = media.duration;
  elapsed.textContent = formatTime(media.currentTime);
  totalTime.textContent = formatTime(length);

  if (!Number.isFinite(length) || length <= 0) {
    seekEl.value = "0";
    seekEl.disabled = true;
    seekEl.style.setProperty("--progress", "0%");
    return;
  }

  seekEl.disabled = false;
  const ratio = media.currentTime / length;
  if (!dragging) seekEl.value = String(Math.round(ratio * 1000));
  seekEl.style.setProperty("--progress", `${ratio * 100}%`);
}

function showError(): void {
  messageEl.hidden = false;
  messageEl.textContent = "This one couldn't be played.";
  stageEl.hidden = false;
  videoEl.hidden = true;
  setPlaying(false);
}

function clearStatus(): void {
  messageEl.hidden = true;
  messageEl.textContent = "";
}

function stop(media: HTMLMediaElement): void {
  media.pause();
  if (!media.getAttribute("src")) return;
  media.removeAttribute("src");
  media.load();
}

function collapse(): void {
  current?.pause();
  playerEl.hidden = true;
  clipButtons.forEach((button) => button.setAttribute("aria-expanded", "false"));
  currentButton = null;
}

function placePlayer(button: HTMLButtonElement): void {
  const item = button.closest("li");
  if (!item) return;
  item.append(playerEl);
  playerEl.hidden = false;
  item.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
}

async function openClip(button: HTMLButtonElement): Promise<void> {
  const kind = button.dataset.kind;
  const src = button.dataset.src;
  const title = button.dataset.title;
  if ((kind !== "audio" && kind !== "video") || !src || !title) return;

  clipButtons.forEach((item) => item.setAttribute("aria-expanded", "false"));
  button.setAttribute("aria-expanded", "true");
  currentButton = button;

  clearStatus();
  setPlaying(false);
  seekEl.value = "0";
  seekEl.style.setProperty("--progress", "0%");
  elapsed.textContent = "0:00";
  totalTime.textContent = "0:00";

  const media = kind === "video" ? videoEl : audioEl;
  const other = kind === "video" ? audioEl : videoEl;
  current = media;
  stop(other);

  videoEl.hidden = kind !== "video";
  stageEl.hidden = kind !== "video";
  media.setAttribute("aria-label", title);
  media.src = src;
  placePlayer(button);

  try {
    await media.play();
  } catch {
    setPlaying(false);
  }
}

function bind(media: HTMLMediaElement): void {
  const onCurrent = (fn: () => void) => () => {
    if (media === current) fn();
  };

  media.addEventListener("timeupdate", onCurrent(() => paint(media)));
  media.addEventListener("loadedmetadata", onCurrent(() => paint(media)));
  media.addEventListener("durationchange", onCurrent(() => paint(media)));
  media.addEventListener("play", onCurrent(() => setPlaying(true)));
  media.addEventListener("pause", onCurrent(() => setPlaying(false)));
  media.addEventListener("ended", onCurrent(() => setPlaying(false)));
  media.addEventListener("error", onCurrent(showError));
}

bind(videoEl);
bind(audioEl);

clipButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (button === currentButton && !playerEl.hidden) {
      collapse();
      return;
    }
    void openClip(button);
  });
});

playEl.addEventListener("click", () => {
  if (!current) return;
  if (current.paused) {
    void current.play().catch(() => setPlaying(false));
  } else {
    current.pause();
  }
});

seekEl.addEventListener("pointerdown", () => {
  dragging = true;
});

function endDrag(): void {
  dragging = false;
}

seekEl.addEventListener("pointerup", endDrag);
seekEl.addEventListener("pointercancel", endDrag);

seekEl.addEventListener("input", () => {
  if (!current || !Number.isFinite(current.duration) || current.duration <= 0) return;
  const ratio = Number(seekEl.value) / 1000;
  current.currentTime = ratio * current.duration;
  seekEl.style.setProperty("--progress", `${ratio * 100}%`);
  elapsed.textContent = formatTime(current.currentTime);
});
