"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Music2,
} from "lucide-react";
import type { AssignmentType, BannerTheme, SubmissionStatus } from "@/db/schema";
import { BANNER_THEME_STYLES, formatShortDate } from "@/lib/utils";

interface CalendarEvent {
  id: string;
  classId: string;
  className: string;
  bannerTheme: BannerTheme;
  room: string;
  title: string;
  topic: string;
  type: AssignmentType;
  points: number;
  pieceTitle: string | null;
  targetBpm: number | null;
  dueDate: string;
  status: SubmissionStatus;
  grade: number | null;
}

interface CalendarClientProps {
  classes: {
    id: string;
    name: string;
    bannerTheme: BannerTheme;
    room: string;
  }[];
  events: CalendarEvent[];
  initialYear: number;
  initialMonth: number;
  todayKey: string;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toUtcDateKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(
    2,
    "0"
  )}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export function CalendarClient({
  classes,
  events,
  initialYear,
  initialMonth,
  todayKey,
}: CalendarClientProps) {
  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(initialMonth);
  const [classFilter, setClassFilter] = useState<string>("ALL");

  const filteredEvents = useMemo(() => {
    if (classFilter === "ALL") return events;
    return events.filter((e) => e.classId === classFilter);
  }, [events, classFilter]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of filteredEvents) {
      const key = toUtcDateKey(new Date(ev.dueDate));
      const list = map.get(key) ?? [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [filteredEvents]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1));
    const startWeekday = firstOfMonth.getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();

    const cells: { date: Date; inCurrentMonth: boolean }[] = [];

    // Leading days from previous month
    for (let i = startWeekday - 1; i >= 0; i--) {
      cells.push({
        date: new Date(Date.UTC(viewYear, viewMonth, -i)),
        inCurrentMonth: false,
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        date: new Date(Date.UTC(viewYear, viewMonth, day)),
        inCurrentMonth: true,
      });
    }

    // Trailing days to fill full weeks
    while (cells.length % 7 !== 0) {
      const nextIdx = cells.length - (startWeekday + daysInMonth) + 1;
      cells.push({
        date: new Date(Date.UTC(viewYear, viewMonth + 1, nextIdx)),
        inCurrentMonth: false,
      });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(viewYear, viewMonth, 1)));

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(initialYear);
    setViewMonth(initialMonth);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="flex flex-col gap-4 rounded-3xl border border-[#E6DFD3] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#C98A2C]">
            <CalendarIcon className="h-3.5 w-3.5" />
            Conservatory Schedule
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1B1F2A]">
            {monthLabel}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={goToday}
            className="rounded-xl border border-[#E6DFD3] bg-[#FDFBF7] px-3.5 py-2 text-xs font-semibold text-[#1B1F2A] hover:border-[#26418F]"
          >
            Today
          </button>
          <div className="flex items-center rounded-xl border border-[#E6DFD3] bg-white p-0.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="rounded-lg p-1.5 text-[#5B6272] hover:bg-[#F5F0E6] hover:text-[#1B1F2A]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="rounded-lg p-1.5 text-[#5B6272] hover:bg-[#F5F0E6] hover:text-[#1B1F2A]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Class Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setClassFilter("ALL")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            classFilter === "ALL"
              ? "bg-[#26418F] text-white"
              : "border border-[#E6DFD3] bg-white text-[#5B6272]"
          }`}
        >
          All Classes ({events.length})
        </button>
        {classes.map((c) => {
          const palette =
            BANNER_THEME_STYLES[c.bannerTheme] ?? BANNER_THEME_STYLES.indigo;
          const active = classFilter === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setClassFilter(c.id)}
              className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
              style={{
                backgroundColor: active ? palette.bg : "#FFFFFF",
                borderColor: active ? palette.bg : "#E6DFD3",
                color: active ? "#FFFFFF" : "#1B1F2A",
              }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: active ? "#FFFFFF" : palette.bg }}
              />
              {c.name}
            </button>
          );
        })}
      </div>

      {/* Monthly Grid (Desktop & Tablet) */}
      <section className="hidden overflow-hidden rounded-2xl border border-[#E6DFD3] bg-white shadow-xs md:block">
        <div className="grid grid-cols-7 border-b border-[#E6DFD3] bg-[#FAF6EE]">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="px-3 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-[#5B6272]"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-[#EFE9DD]">
          {calendarCells.map(({ date, inCurrentMonth }) => {
            const key = toUtcDateKey(date);
            const dayEvents = eventsByDay.get(key) ?? [];
            const isToday = key === todayKey;

            return (
              <div
                key={key}
                className={`min-h-[122px] p-2.5 ${
                  inCurrentMonth ? "bg-white" : "bg-[#FAF6EE]/55 text-[#9AA0AE]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-semibold tabular-nums ${
                      isToday
                        ? "bg-[#26418F] text-white"
                        : inCurrentMonth
                        ? "text-[#1B1F2A]"
                        : "text-[#9AA0AE]"
                    }`}
                  >
                    {date.getUTCDate()}
                  </span>
                  {dayEvents.length > 0 && (
                    <span className="font-mono text-[10px] text-[#C98A2C]">
                      {dayEvents.length} due
                    </span>
                  )}
                </div>

                <div className="mt-2 space-y-1.5">
                  {dayEvents.map((ev) => {
                    const palette =
                      BANNER_THEME_STYLES[ev.bannerTheme] ??
                      BANNER_THEME_STYLES.indigo;
                    return (
                      <Link
                        key={ev.id}
                        href={`/classes/${ev.classId}/assignments/${ev.id}`}
                        className="block rounded-lg border-l-[3px] px-2 py-1.5 text-[11px] font-semibold leading-snug transition hover:opacity-85"
                        style={{
                          backgroundColor: palette.pillBg,
                          borderLeftColor: palette.bg,
                          color: palette.pillText,
                        }}
                      >
                        <span className="line-clamp-2">{ev.title}</span>
                        {ev.targetBpm && (
                          <span className="mt-0.5 block font-mono text-[10px] opacity-80">
                            ♩={ev.targetBpm} BPM
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Responsive Studio Agenda List (Always visible on mobile, handy summary on desktop) */}
      <section className="rounded-2xl border border-[#E6DFD3] bg-white p-5 shadow-xs">
        <h2 className="font-serif text-xl font-semibold text-[#1B1F2A]">
          Scheduled Assignments & Repertoire Due Dates
        </h2>
        {filteredEvents.length === 0 ? (
          <p className="mt-3 text-sm text-[#5B6272]">
            No due dates scheduled for the selected filter.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#F0EAE0]">
            {filteredEvents.map((ev) => {
              const palette =
                BANNER_THEME_STYLES[ev.bannerTheme] ??
                BANNER_THEME_STYLES.indigo;
              return (
                <li key={ev.id} className="py-3.5 first:pt-0 last:pb-0">
                  <Link
                    href={`/classes/${ev.classId}/assignments/${ev.id}`}
                    className="group flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className="mt-1 h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: palette.bg }}
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#1B1F2A] group-hover:text-[#26418F]">
                          {ev.title}
                        </p>
                        <p className="text-xs text-[#5B6272]">
                          {ev.className}
                          {ev.pieceTitle ? ` · ${ev.pieceTitle}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 pl-6 sm:pl-0">
                      {ev.targetBpm && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#FAF6EE] px-2 py-0.5 font-mono text-xs text-[#8A5B14]">
                          <Music2 className="h-3 w-3" />
                          {ev.targetBpm} BPM
                        </span>
                      )}
                      <span className="rounded-lg border border-[#E6DFD3] bg-[#FDFBF7] px-2.5 py-1 font-mono text-xs font-semibold text-[#1B1F2A]">
                        Due {formatShortDate(ev.dueDate)}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
