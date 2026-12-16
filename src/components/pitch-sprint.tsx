import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Expand,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { PITCH_PROMPTS } from "@/lib/prompts";
import {
  formatTime,
  getCrossedAlert,
  getProgress,
  normalizeDuration,
  type AlertKind,
} from "@/lib/timer";
import { cn } from "@/lib/utils";

const DURATION_OPTIONS = [60, 120, 180, 300];

const ALERT_COPY: Record<AlertKind, { title: string; body: string }> = {
  halfway: {
    title: "Halfway there",
    body: "Land the core idea and make the hook stick.",
  },
  "ten-seconds": {
    title: "Ten seconds",
    body: "Bring it home with one clear final line.",
  },
  finished: {
    title: "Time! Great pitch.",
    body: "Take a breath, then draw a prompt for the next round.",
  },
};

function BrandMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 64 64" fill="none">
      <rect width="64" height="64" rx="17" fill="var(--primary)" />
      <circle cx="32" cy="34" r="18" stroke="var(--signal)" strokeWidth="5" />
      <path
        d="M32 34V23M32 34L40 39M25 9H39"
        stroke="var(--signal)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const dialogFieldClass =
  "h-12 w-full rounded-xl border border-input bg-background px-3 font-mono text-lg text-foreground outline-hidden transition focus-visible:ring-3 focus-visible:ring-ring";

export function PitchSprint() {
  const [durationMs, setDurationMs] = useState(60_000);
  const [remainingMs, setRemainingMs] = useState(60_000);
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeAlert, setActiveAlert] = useState<AlertKind | null>(null);
  const [round, setRound] = useState(1);
  const [promptOrder, setPromptOrder] = useState(() => PITCH_PROMPTS.map((prompt) => prompt.id));
  const [promptPosition, setPromptPosition] = useState(0);
  const [customOpen, setCustomOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(1);
  const [customSeconds, setCustomSeconds] = useState(0);

  const remainingRef = useRef(remainingMs);
  const audioContextRef = useRef<AudioContext | null>(null);
  const playAlertRef = useRef<(kind: AlertKind) => void>(() => {});

  const currentPromptId = promptOrder[promptPosition] ?? PITCH_PROMPTS[0]?.id ?? 1;
  const currentPrompt =
    PITCH_PROMPTS.find((prompt) => prompt.id === currentPromptId) ?? PITCH_PROMPTS[0];

  const progress = getProgress(remainingMs, durationMs);
  const isFinished = remainingMs === 0;
  const isUrgent = remainingMs <= 10_000 && remainingMs > 0;
  const isCustomDuration = !DURATION_OPTIONS.includes(durationMs / 1000);

  const prepareAudio = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }
    if (audioContextRef.current.state === "suspended") {
      void audioContextRef.current.resume();
    }
  }, []);

  const playAlert = useCallback(
    (kind: AlertKind) => {
      if (!soundEnabled) return;
      prepareAudio();
      const context = audioContextRef.current;
      if (!context) return;

      const patterns: Record<AlertKind, number[]> = {
        halfway: [523, 659],
        "ten-seconds": [660, 660, 660],
        finished: [523, 659, 784, 1047],
      };
      const notes = patterns[kind];
      const noteLength = kind === "finished" ? 0.16 : 0.11;

      notes.forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = context.currentTime + index * (noteLength + 0.055);
        const end = start + noteLength;

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.16, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(end + 0.02);
      });
    },
    [prepareAudio, soundEnabled],
  );

  useEffect(() => {
    playAlertRef.current = playAlert;
  }, [playAlert]);

  useEffect(() => {
    return () => {
      if (audioContextRef.current) void audioContextRef.current.close();
    };
  }, []);

  useEffect(() => {
    if (!isRunning) return;

    const endAt = Date.now() + remainingRef.current;
    const tick = () => {
      const next = Math.max(0, endAt - Date.now());
      const previous = remainingRef.current;
      const crossedAlert = getCrossedAlert(previous, next, durationMs);

      remainingRef.current = next;
      setRemainingMs(next);

      if (crossedAlert) {
        setActiveAlert(crossedAlert);
        playAlertRef.current(crossedAlert);
      }
      if (next === 0) setIsRunning(false);
    };

    tick();
    const interval = window.setInterval(tick, 100);
    return () => window.clearInterval(interval);
  }, [durationMs, isRunning]);

  const nextPrompt = useCallback(() => {
    setPromptPosition((position) => (position + 1) % PITCH_PROMPTS.length);
  }, []);

  const previousPrompt = useCallback(() => {
    setPromptPosition((position) => (position - 1 + PITCH_PROMPTS.length) % PITCH_PROMPTS.length);
  }, []);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setHasStarted(false);
    remainingRef.current = durationMs;
    setRemainingMs(durationMs);
    setActiveAlert(null);
  }, [durationMs]);

  const handlePrimary = useCallback(() => {
    if (isFinished) {
      setRound((value) => value + 1);
      setHasStarted(false);
      nextPrompt();
      remainingRef.current = durationMs;
      setRemainingMs(durationMs);
      setActiveAlert(null);
      return;
    }

    if (isRunning) {
      setIsRunning(false);
      return;
    }

    if (soundEnabled) prepareAudio();
    setActiveAlert(null);
    setHasStarted(true);
    setIsRunning(true);
  }, [durationMs, isFinished, isRunning, nextPrompt, prepareAudio, soundEnabled]);

  // Keyboard events can arrive before React rebinds effects after a fast state change.
  const primaryActionRef = useRef(handlePrimary);
  primaryActionRef.current = handlePrimary;

  const shufflePrompts = useCallback(() => {
    const shuffled = [...PITCH_PROMPTS];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      const current = shuffled[index];
      const random = shuffled[randomIndex];
      if (current && random) {
        shuffled[index] = random;
        shuffled[randomIndex] = current;
      }
    }
    setPromptOrder(shuffled.map((prompt) => prompt.id));
    setPromptPosition(0);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (customOpen || helpOpen) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        target.closest("button, input, select, textarea, [contenteditable='true']")
      ) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        primaryActionRef.current();
      } else if (event.key.toLowerCase() === "r") {
        resetTimer();
      } else if (event.key.toLowerCase() === "n") {
        nextPrompt();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [customOpen, handlePrimary, helpOpen, nextPrompt, resetTimer]);

  const selectDuration = (seconds: number) => {
    const nextDuration = seconds * 1000;
    setIsRunning(false);
    setHasStarted(false);
    setDurationMs(nextDuration);
    remainingRef.current = nextDuration;
    setRemainingMs(nextDuration);
    setActiveAlert(null);
  };

  const openCustomDuration = () => {
    const totalSeconds = Math.round(durationMs / 1000);
    setCustomMinutes(Math.floor(totalSeconds / 60));
    setCustomSeconds(totalSeconds % 60);
    setCustomOpen(true);
  };

  const applyCustomDuration = () => {
    selectDuration(normalizeDuration(customMinutes, customSeconds));
    setCustomOpen(false);
  };

  const toggleSound = () => {
    if (!soundEnabled) prepareAudio();
    setSoundEnabled((enabled) => !enabled);
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen can be unavailable in an embedded preview; the timer still works.
    }
  };

  const primaryLabel = isFinished
    ? "Next round"
    : isRunning
      ? "Pause timer"
      : hasStarted
        ? "Resume timer"
        : "Start round";

  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-[1480px] items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-12 lg:py-7">
        <div className="flex min-w-0 items-center gap-3">
          <BrandMark className="size-10 shrink-0 sm:size-11" />
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-bold tracking-[-0.04em] sm:text-xl">
              Pitch Sprint
            </p>
            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground sm:text-[10px]">
              Game jam edition
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={soundEnabled}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-3 text-xs font-semibold transition hover:border-primary/40 hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:px-4"
          >
            {soundEnabled ? (
              <Volume2 aria-hidden="true" className="size-4" />
            ) : (
              <VolumeX aria-hidden="true" className="size-4" />
            )}
            <span className="hidden sm:inline">Sound {soundEnabled ? "on" : "off"}</span>
            <span className="sr-only sm:hidden">Turn sound {soundEnabled ? "off" : "on"}</span>
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
          >
            <Keyboard aria-hidden="true" className="size-4" />
            <span className="hidden sm:inline">How to run a round</span>
            <span className="sm:hidden">Guide</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1480px] px-5 pb-8 sm:px-8 lg:px-12 lg:pb-10">
        <section className="mb-8 grid items-end gap-5 pt-5 sm:pt-7 lg:mb-10 lg:grid-cols-[1fr_auto] lg:pt-9">
          <div className="animate-enter">
            <div className="mb-4 flex items-center gap-3 font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
              <span className="h-px w-8 bg-primary" />
              One idea. One timer. Go.
            </div>
            <h1 className="max-w-3xl font-display text-[clamp(2.5rem,5vw,4.75rem)] font-semibold leading-[0.96] tracking-[-0.065em]">
              Big idea.
              <span className="block text-primary">Clear pitch.</span>
            </h1>
          </div>
          <p className="animate-enter max-w-sm text-sm leading-6 text-muted-foreground [animation-delay:100ms] lg:pb-1 lg:text-right">
            Pick a constraint, set the clock, and find the fun before time runs out.
            <span className="mt-2 block font-medium text-foreground">No account. No setup.</span>
          </p>
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.85fr)] xl:gap-6">
          <section
            aria-label="Pitch countdown"
            className="animate-enter relative flex min-h-[590px] flex-col overflow-hidden rounded-[2rem] bg-timer p-5 text-timer-foreground shadow-[var(--shadow-panel)] [animation-delay:140ms] sm:p-7 lg:min-h-[620px] lg:p-8"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-28 -top-32 size-80 rounded-full bg-signal/8 blur-3xl"
            />
            <div className="relative flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="rounded-full border border-timer-foreground/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-timer-muted">
                  Round {String(round).padStart(2, "0")}
                </span>
                <span className="hidden items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-timer-muted sm:flex">
                  <span
                    className={cn(
                      "size-1.5 rounded-full bg-timer-muted",
                      isRunning && "animate-pulse-soft bg-signal",
                    )}
                  />
                  {isRunning ? "Pitch in progress" : isFinished ? "Round complete" : "Ready"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label="Toggle fullscreen"
                title="Toggle fullscreen"
                className="grid size-10 shrink-0 place-items-center rounded-full border border-timer-foreground/15 text-timer-muted transition hover:border-timer-foreground/35 hover:text-timer-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-signal"
              >
                <Expand aria-hidden="true" className="size-4" />
              </button>
            </div>

            <div className="relative flex flex-1 flex-col items-center justify-center py-5">
              <div className="relative grid size-[280px] place-items-center sm:size-[340px]">
                <svg
                  aria-hidden="true"
                  className="absolute inset-0 size-full -rotate-90"
                  viewBox="0 0 360 360"
                >
                  <circle
                    cx="180"
                    cy="180"
                    r="163"
                    fill="none"
                    stroke="var(--timer-track)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="180"
                    cy="180"
                    r="163"
                    fill="none"
                    stroke={isFinished || isUrgent ? "var(--warning)" : "var(--signal)"}
                    strokeWidth="7"
                    strokeLinecap="round"
                    pathLength="100"
                    strokeDasharray="100"
                    strokeDashoffset={100 - progress}
                    className="transition-[stroke-dashoffset] duration-100 ease-linear"
                  />
                  <circle
                    cx="180"
                    cy="180"
                    r="147"
                    fill="none"
                    stroke="var(--timer-track)"
                    strokeWidth="1"
                    strokeDasharray="1 9"
                    className={cn("origin-center", isRunning && "animate-orbit")}
                  />
                </svg>

                <div className="relative z-10 text-center">
                  <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.26em] text-timer-muted">
                    Time remaining
                  </p>
                  <div
                    role="timer"
                    aria-label={`${formatTime(remainingMs)} remaining`}
                    className={cn(
                      "font-display text-[4.5rem] font-semibold leading-none tracking-[-0.075em] tabular-nums sm:text-[6rem]",
                      (isUrgent || isFinished) && "text-warning",
                    )}
                  >
                    {formatTime(remainingMs)}
                  </div>
                  <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.24em] text-timer-muted">
                    Minutes <span className="mx-2 text-timer-foreground/25">/</span> Seconds
                  </p>
                </div>
              </div>

              <div className="mt-3 flex min-h-12 items-center justify-center" aria-live="assertive">
                {activeAlert ? (
                  <div
                    key={activeAlert}
                    className={cn(
                      "animate-alert flex max-w-md items-center gap-3 rounded-full border px-4 py-2.5 text-center sm:text-left",
                      activeAlert === "finished" || activeAlert === "ten-seconds"
                        ? "border-warning/30 bg-warning/10 text-warning"
                        : "border-signal/25 bg-signal/10 text-signal",
                    )}
                  >
                    <span className="hidden size-1.5 shrink-0 rounded-full bg-current sm:block" />
                    <p className="text-xs leading-5">
                      <strong className="mr-1.5 font-semibold">
                        {ALERT_COPY[activeAlert].title}
                      </strong>
                      <span className="text-timer-foreground/70">
                        {ALERT_COPY[activeAlert].body}
                      </span>
                    </p>
                  </div>
                ) : (
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-timer-muted">
                    Halfway and ten-second alerts are on
                  </p>
                )}
              </div>
            </div>

            <div className="relative mt-auto">
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handlePrimary}
                  className={cn(
                    "inline-flex h-14 min-w-48 items-center justify-center gap-2.5 rounded-full px-7 text-sm font-bold transition-transform hover:-translate-y-0.5 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-timer active:translate-y-0",
                    isFinished
                      ? "bg-warning text-warning-foreground"
                      : "bg-signal text-signal-foreground",
                  )}
                >
                  {isRunning ? (
                    <Pause aria-hidden="true" className="size-5 fill-current" />
                  ) : isFinished ? (
                    <ArrowRight aria-hidden="true" className="size-5" />
                  ) : (
                    <Play aria-hidden="true" className="size-5 fill-current" />
                  )}
                  {primaryLabel}
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  aria-label="Reset timer"
                  title="Reset timer (R)"
                  className="grid size-14 place-items-center rounded-full border border-timer-foreground/15 text-timer-muted transition hover:border-timer-foreground/35 hover:text-timer-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-signal"
                >
                  <RotateCcw aria-hidden="true" className="size-5" />
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5 border-t border-timer-foreground/10 pt-5">
                {DURATION_OPTIONS.map((seconds) => {
                  const selected = durationMs === seconds * 1000;
                  return (
                    <button
                      key={seconds}
                      type="button"
                      onClick={() => selectDuration(seconds)}
                      aria-pressed={selected}
                      className={cn(
                        "rounded-full px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.08em] transition focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-signal",
                        selected
                          ? "bg-timer-foreground text-timer"
                          : "text-timer-muted hover:bg-timer-foreground/8 hover:text-timer-foreground",
                      )}
                    >
                      {seconds / 60} min
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={openCustomDuration}
                  aria-pressed={isCustomDuration}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.08em] transition focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-signal",
                    isCustomDuration
                      ? "bg-timer-foreground text-timer"
                      : "text-timer-muted hover:bg-timer-foreground/8 hover:text-timer-foreground",
                  )}
                >
                  <Clock3 aria-hidden="true" className="size-3" />
                  Custom
                </button>
              </div>
            </div>
          </section>

          <section
            aria-label="Pitch prompt deck"
            className="animate-enter flex min-h-[590px] flex-col rounded-[2rem] border border-border bg-card p-5 shadow-[var(--shadow-card)] [animation-delay:220ms] sm:p-7 lg:min-h-[620px] lg:p-8"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Prompt deck
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {String(promptPosition + 1).padStart(2, "0")} / {PITCH_PROMPTS.length}
                </p>
              </div>
              <button
                type="button"
                onClick={shufflePrompts}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-3.5 text-xs font-semibold transition hover:border-primary/40 hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                <Shuffle aria-hidden="true" className="size-3.5" />
                Shuffle
              </button>
            </div>

            <div className="relative mt-7 flex flex-1 flex-col">
              <div
                aria-hidden="true"
                className="absolute inset-x-5 top-5 h-full rounded-[1.6rem] bg-secondary"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-2.5 top-2.5 h-full rounded-[1.6rem] border border-border bg-card"
              />

              {currentPrompt && (
                <article
                  key={`${currentPrompt.id}-${promptPosition}`}
                  className="animate-prompt relative flex flex-1 flex-col overflow-hidden rounded-[1.6rem] border border-primary/15 bg-soft p-6 sm:p-7"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="rounded-full bg-primary px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-primary-foreground">
                      {currentPrompt.category}
                    </span>
                    <span
                      aria-hidden="true"
                      className="font-display text-4xl font-semibold tracking-[-0.06em] text-primary/15"
                    >
                      {String(currentPrompt.id).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="my-auto py-8">
                    <h2 className="font-display text-3xl font-semibold leading-[1.03] tracking-[-0.055em] text-primary sm:text-4xl">
                      {currentPrompt.title}
                    </h2>
                    <p className="mt-5 font-display text-xl font-medium leading-[1.4] tracking-[-0.025em] text-soft-foreground sm:text-[1.35rem]">
                      {currentPrompt.prompt}
                    </p>
                  </div>

                  <div className="border-t border-primary/15 pt-5">
                    <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-primary">
                      Pitch tip
                    </p>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {currentPrompt.tip}
                    </p>
                  </div>
                </article>
              )}
            </div>

            <div className="mt-7 grid grid-cols-[auto_1fr] items-center gap-3">
              <button
                type="button"
                onClick={previousPrompt}
                aria-label="Previous prompt"
                title="Previous prompt"
                className="grid size-12 place-items-center rounded-full border border-border transition hover:border-primary/40 hover:bg-secondary focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                onClick={nextPrompt}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                Next prompt
                <ArrowRight aria-hidden="true" className="size-4" />
              </button>
            </div>
          </section>
        </div>

        <section className="animate-enter mt-5 grid gap-4 rounded-3xl border border-border bg-card px-5 py-5 [animation-delay:300ms] sm:px-6 lg:grid-cols-[1fr_auto] lg:items-center xl:mt-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <p className="w-full font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground sm:w-auto">
              Round alerts
            </p>
            {[
              { label: "Halfway", detail: "Refocus" },
              { label: "10 seconds", detail: "Wrap up" },
              { label: "Time up", detail: "Finish" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2.5">
                <span className="grid size-5 place-items-center rounded-full bg-signal text-signal-foreground">
                  <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                </span>
                <p className="text-xs">
                  <span className="font-semibold">{item.label}</span>
                  <span className="ml-1.5 text-muted-foreground">{item.detail}</span>
                </p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-[11px] text-muted-foreground lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <span>
              <kbd className="shortcut">Space</kbd> start / pause
            </span>
            <span>
              <kbd className="shortcut">R</kbd> reset
            </span>
            <span>
              <kbd className="shortcut">N</kbd> new prompt
            </span>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-[1480px] flex-wrap items-center justify-between gap-2 px-5 pb-7 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground sm:px-8 lg:px-12">
        <span>Made for loud rooms and bright ideas</span>
        <span>{soundEnabled ? "Visual + sound alerts" : "Visual alerts only"}</span>
      </footer>

      <Dialog.Root open={customOpen} onOpenChange={setCustomOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-xs data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:fade-in" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-panel)] outline-hidden data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95 sm:p-8">
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close custom duration"
                className="absolute right-5 top-5 grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </Dialog.Close>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Round settings
            </p>
            <Dialog.Title className="mt-3 font-display text-3xl font-semibold tracking-[-0.05em]">
              Set your own pace.
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              Choose a round from 15 seconds to 30 minutes.
            </Dialog.Description>
            <form
              className="mt-7"
              onSubmit={(event) => {
                event.preventDefault();
                applyCustomDuration();
              }}
            >
              <div className="grid grid-cols-2 gap-4">
                <label className="text-xs font-semibold" htmlFor="custom-minutes">
                  Minutes
                  <input
                    id="custom-minutes"
                    className={cn(dialogFieldClass, "mt-2")}
                    type="number"
                    min="0"
                    max="30"
                    value={customMinutes}
                    onChange={(event) => setCustomMinutes(Number(event.target.value))}
                    autoFocus
                  />
                </label>
                <label className="text-xs font-semibold" htmlFor="custom-seconds">
                  Seconds
                  <input
                    id="custom-seconds"
                    className={cn(dialogFieldClass, "mt-2")}
                    type="number"
                    min="0"
                    max="59"
                    value={customSeconds}
                    onChange={(event) => setCustomSeconds(Number(event.target.value))}
                  />
                </label>
              </div>
              <button
                type="submit"
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-signal text-sm font-bold text-signal-foreground transition hover:bg-signal/90 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                Set round to {formatTime(normalizeDuration(customMinutes, customSeconds) * 1000)}
                <ArrowRight aria-hidden="true" className="size-4" />
              </button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={helpOpen} onOpenChange={setHelpOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-xs data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:fade-in" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-border bg-card p-6 shadow-[var(--shadow-panel)] outline-hidden data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95 sm:p-8">
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close round guide"
                className="absolute right-5 top-5 grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </Dialog.Close>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Facilitator guide
            </p>
            <Dialog.Title className="mt-3 pr-8 font-display text-3xl font-semibold tracking-[-0.05em]">
              Three steps. One great pitch.
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              Pitch Sprint is designed to be visible from across the room and simple enough to run
              with one hand.
            </Dialog.Description>
            <ol className="mt-7 space-y-5">
              {[
                [
                  "Draw a constraint",
                  "Use Next prompt or Shuffle until the room gets an idea worth chasing.",
                ],
                [
                  "Set the round",
                  "Pick one to five minutes, or use Custom for a lightning pitch or a longer session.",
                ],
                [
                  "Start and listen",
                  "Halfway and ten-second cues help the pitcher land their idea. Time-up plays a distinct chime.",
                ],
              ].map(([title, body], index) => (
                <li key={title} className="grid grid-cols-[2rem_1fr] gap-3">
                  <span className="grid size-8 place-items-center rounded-full bg-soft font-mono text-xs font-semibold text-primary">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-7 rounded-2xl bg-secondary p-4">
              <p className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
                Keyboard controls
              </p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-3 text-xs">
                <span>
                  <kbd className="shortcut">Space</kbd> start / pause
                </span>
                <span>
                  <kbd className="shortcut">R</kbd> reset
                </span>
                <span>
                  <kbd className="shortcut">N</kbd> next prompt
                </span>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
              >
                Got it — let’s pitch
              </button>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
