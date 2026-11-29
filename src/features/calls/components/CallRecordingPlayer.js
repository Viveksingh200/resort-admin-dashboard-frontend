"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icons";
import Button from "@/components/ui/Button";

const WAVEFORM_BARS = [
  32, 58, 44, 82, 66, 38, 92, 62, 48, 76, 86, 42, 68, 94, 54, 72, 40, 80, 58,
  46, 74, 52, 36, 64,
];

const SPEEDS = [1, 1.5, 2];

function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function CallRecordingPlayer({ call, onToggleResolved }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(0);

  const speed = SPEEDS[speedIndex];
  const duration = call?.durationSeconds || 30;

  useEffect(() => {
    if (!isPlaying) return undefined;

    const intervalMs = Math.round(1000 / speed);
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= duration) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, duration, speed]);

  if (!call) {
    return (
      <div className="py-10 text-center text-xs text-[#7c837e]">
        Select a call record to listen to its recording and transcript.
      </div>
    );
  }

  const progressRatio = duration > 0 ? elapsed / duration : 0;
  const activeBars = Math.round(progressRatio * WAVEFORM_BARS.length);
  const isResolved =
    call.callbackStatus === "Resolved" || call.callbackStatus === "Followed up";

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 border-b border-[#f0eee8] pb-3.5">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
              call.type === "Missed"
                ? "bg-[#fcece8] text-[#b9503a]"
                : "bg-[#eaf1ec] text-[#1b4332]"
            }`}
          >
            {call.initials}
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#181e1b]">
              {call.callerName}
            </h3>
            <p className="font-mono text-[11px] text-[#7c837e]">{call.phone}</p>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-medium ${
            call.type === "Missed"
              ? "bg-[#fcece8] text-[#b9503a]"
              : "bg-[#eaf1ec] text-[#1b4332]"
          }`}
        >
          {call.type} · {call.time}
        </span>
      </div>

      <div className="rounded-lg border border-[#143527]/15 bg-[#163829] p-3.5 text-white">
        <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#a7c7b7]">
          <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.08em]">
            <Icon name="mic" className="h-3 w-3" />
            {call.recordingQuality}
          </span>
          <button
            type="button"
            onClick={() => setSpeedIndex((prev) => (prev + 1) % SPEEDS.length)}
            className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10.5px] font-medium text-white hover:bg-white/20"
          >
            {speed}x
          </button>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={isPlaying ? "Pause recording" : "Play recording"}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#163829] transition-transform active:scale-95"
          >
            <Icon
              name={isPlaying ? "pause" : "play"}
              className="h-4 w-4"
            />
          </button>

          <div className="flex flex-1 items-center gap-[3px]">
            {WAVEFORM_BARS.map((height, index) => {
              const played = index < activeBars;
              return (
                <button
                  key={index}
                  type="button"
                  aria-label={`Jump to ${Math.round(
                    (index / WAVEFORM_BARS.length) * duration
                  )} seconds`}
                  onClick={() =>
                    setElapsed(
                      Math.round((index / WAVEFORM_BARS.length) * duration)
                    )
                  }
                  className="flex h-9 flex-1 items-center justify-center focus:outline-none"
                >
                  <span
                    style={{ height: `${height}%` }}
                    className={`w-full rounded-full transition-colors ${
                      played ? "bg-[#88e2b2]" : "bg-white/25 hover:bg-white/45"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between font-mono text-[10.5px] tabular-nums text-[#b7cfc2]">
          <span>{formatDuration(elapsed)}</span>
          <span>{call.durationLabel}</span>
        </div>
      </div>

      <div className="space-y-1.5 rounded-lg border border-[#eceae3] bg-[#faf9f6] p-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#8a908c]">
            Recording Transcript
          </span>
          <span className="rounded-md bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#5a635e] border border-[#eceae3]">
            {call.tag}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-[#4b544f]">
          &ldquo;{call.transcript}&rdquo;
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <a
          href={`tel:${call.phone.replace(/\s+/g, "")}`}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#1b4332] px-3 text-xs font-medium text-white hover:bg-[#143527]"
        >
          <Icon name="phone" className="h-3.5 w-3.5" />
          <span>Call back</span>
        </a>
        <Link
          href="/bookings/new"
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#eceae3] bg-white px-3 text-xs font-medium text-[#181e1b] hover:bg-[#faf9f6]"
        >
          <Icon name="bookings" className="h-3.5 w-3.5" />
          <span>New booking</span>
        </Link>
        <Button
          variant={isResolved ? "secondary" : "outline"}
          size="md"
          onClick={() => onToggleResolved?.(call.id)}
          className="w-full"
        >
          <Icon name="check" className="h-3.5 w-3.5" />
          <span>{isResolved ? "Resolved" : "Mark resolved"}</span>
        </Button>
      </div>
    </div>
  );
}
