"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type QuizTimerState =
  | { kind: "disabled" }
  | { kind: "running"; secondsRemaining: number }
  | { kind: "expired" };

type UseQuizTimerInput = {
  durationMinutes: number | null;
  startedAt: string | null;
  availableUntil?: string | null;
  running: boolean;
  onExpire: () => void;
};

const getDeadline = (startedAt: string | null, durationMinutes: number | null) => {
  if (!startedAt || durationMinutes === null || durationMinutes <= 0) {
    return null;
  }

  const startedAtMilliseconds = Date.parse(startedAt);
  if (!Number.isFinite(startedAtMilliseconds)) return null;

  return startedAtMilliseconds + durationMinutes * 60 * 1000;
};

export const getQuizTimerState = ({
  deadline,
  now,
  running,
}: {
  deadline: number | null;
  now: number;
  running: boolean;
}): QuizTimerState => {
  if (!running || deadline === null) return { kind: "disabled" };

  const secondsRemaining = Math.max(0, Math.ceil((deadline - now) / 1000));
  return secondsRemaining === 0
    ? { kind: "expired" }
    : { kind: "running", secondsRemaining };
};

export const formatQuizTime = (secondsRemaining: number) => {
  const minutes = Math.floor(secondsRemaining / 60);
  const seconds = secondsRemaining % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

export default function useQuizTimer({
  durationMinutes,
  startedAt,
  availableUntil,
  running,
  onExpire,
}: UseQuizTimerInput) {
  const [now, setNow] = useState(() => Date.now());
  const expiredTimerKey = useRef<string | null>(null);
  const deadline = useMemo(() => {
    const timedDeadline = getDeadline(startedAt, durationMinutes);
    const closingTime = availableUntil ? Date.parse(availableUntil) : NaN;
    if (!Number.isFinite(closingTime)) return timedDeadline;
    return timedDeadline === null ? closingTime : Math.min(timedDeadline, closingTime);
  }, [availableUntil, durationMinutes, startedAt]);
  const startedAtMilliseconds = startedAt === null ? null : Date.parse(startedAt);
  const timerNow =
    startedAtMilliseconds !== null && Number.isFinite(startedAtMilliseconds)
      ? Math.max(now, startedAtMilliseconds)
      : now;
  const timerState = getQuizTimerState({ deadline, now: timerNow, running });

  useEffect(() => {
    if (!running || deadline === null) return;

    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [deadline, running]);

  useEffect(() => {
    if (timerState.kind !== "expired" || deadline === null) return;

    const timerKey = `${startedAt}:${deadline}`;
    if (expiredTimerKey.current === timerKey) return;

    expiredTimerKey.current = timerKey;
    onExpire();
  }, [deadline, onExpire, startedAt, timerState.kind]);

  return timerState;
}
