import { useEffect, useState } from 'react';

export interface LiveClockState {
  now: Date;
  dateLabel: string;
  shortDate: string;
  timeLabel: string;
  timezone: string;
  fullLabel: string;
}

function formatClock(now: Date): LiveClockState {
  const dateLabel = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(now);

  const shortDate = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(now);

  const timeLabel = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now);

  const tzPart = new Intl.DateTimeFormat(undefined, {
    timeZoneName: 'short',
  })
    .formatToParts(now)
    .find((p) => p.type === 'timeZoneName')?.value;

  const timezone = tzPart || 'Local';

  return {
    now,
    dateLabel,
    shortDate,
    timeLabel,
    timezone,
    fullLabel: `${dateLabel} · ${timeLabel} ${timezone}`,
  };
}

export function useLiveClock(intervalMs = 1000): LiveClockState {
  const [clock, setClock] = useState<LiveClockState>(() => formatClock(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatClock(new Date()));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return clock;
}

export function getRollingMonths(count = 5, baseDate = new Date()): string[] {
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short' });
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - i, 1);
    months.push(fmt.format(d));
  }
  return months;
}

export function getRollingDays(count = 6, baseDate = new Date()): string[] {
  const fmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    if (i === 0) {
      days.push('Today');
    } else {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() - i);
      days.push(fmt.format(d));
    }
  }
  return days;
}

export function getRollingWeekdays(baseDate = new Date()): string[] {
  const fmt = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() - i);
    days.push(fmt.format(d));
  }
  return days;
}

export function formatRelativeTime(isoOrDate: string | Date | null, now = new Date()): string {
  if (!isoOrDate) return 'Waiting for sync';
  const target = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(target.getTime())) return String(isoOrDate);
  const diffSec = Math.max(0, Math.floor((now.getTime() - target.getTime()) / 1000));
  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(target);
}
