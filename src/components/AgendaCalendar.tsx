"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
} from "lucide-react";
import type { AgendaEvent } from "@/data/extras";

interface AgendaCalendarProps {
  agendas: AgendaEvent[];
}

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const DAY_HEADERS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function buildGoogleCalendarUrl(ev: AgendaEvent): string {
  const dateCompact = ev.date.replace(/-/g, "");
  const startCompact = `${dateCompact}T${ev.startTime.replace(":", "")}00`;
  const endCompact = `${dateCompact}T${ev.endTime.replace(":", "")}00`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `[HMSI USB YPKP] ${ev.title}`,
    dates: `${startCompact}/${endCompact}`,
    details: `${ev.description}\n\nPenyelenggara: HMSI USB YPKP Bandung (${ev.bidang === "SEMUA" ? "Seluruh Bidang" : `Bidang ${ev.bidang}`})`,
    location: ev.location,
    ctz: "Asia/Jakarta",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function AgendaCalendar({ agendas }: AgendaCalendarProps) {
  const initialDate = useMemo(() => {
    const firstUpcoming = agendas[0]?.date;
    if (firstUpcoming) {
      const [y, m] = firstUpcoming.split("-").map(Number);
      if (y && m) return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [agendas]);

  const [viewYear, setViewYear] = useState(initialDate.year);
  const [viewMonth, setViewMonth] = useState(initialDate.month);
  const [selectedEvent, setSelectedEvent] = useState<AgendaEvent | null>(
    agendas[0] ?? null
  );

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();

  const eventsByDate = useMemo(() => {
    const map = new Map<string, AgendaEvent[]>();
    for (const ev of agendas) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [agendas]);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const monthEvents = useMemo(
    () =>
      agendas
        .filter((e) => e.date.startsWith(monthPrefix))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [agendas, monthPrefix]
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="liquid-glass-strong rounded-3xl p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-violet-700">
            <CalendarIcon className="h-3.5 w-3.5" />
            Kalender Agenda HMSI
          </span>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Bulan sebelumnya"
            className="liquid-glass-subtle flex h-9 w-9 items-center justify-center rounded-full text-slate-700 hover:text-violet-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Bulan berikutnya"
            className="liquid-glass-subtle flex h-9 w-9 items-center justify-center rounded-full text-slate-700 hover:text-violet-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Calendar Grid */}
        <div className="lg:col-span-7">
          <div className="grid grid-cols-7 gap-1 text-center font-mono text-[10px] font-bold uppercase text-slate-500 mb-2">
            {DAY_HEADERS.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`empty-${i}`} className="h-12 sm:h-14 rounded-xl" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dateKey = `${monthPrefix}-${String(day).padStart(2, "0")}`;
              const dayEvents = eventsByDate.get(dateKey) ?? [];
              const hasEvent = dayEvents.length > 0;
              const isSelected = selectedEvent?.date === dateKey;

              return (
                <button
                  key={dateKey}
                  type="button"
                  disabled={!hasEvent}
                  onClick={() => {
                    if (dayEvents[0]) setSelectedEvent(dayEvents[0]);
                  }}
                  className={`flex h-12 sm:h-14 flex-col items-center justify-center rounded-xl border text-xs font-semibold transition-all ${
                    isSelected
                      ? "btn-purple-glass shadow-sm"
                      : hasEvent
                      ? "liquid-glass-tinted text-violet-900 hover:border-violet-400 cursor-pointer"
                      : "border-transparent bg-white/40 text-slate-500 cursor-default"
                  }`}
                >
                  <span>{day}</span>
                  {hasEvent && (
                    <span className="mt-1 flex gap-0.5">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected ? "bg-white" : "bg-violet-600"
                          }`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Event + Monthly List */}
        <div className="space-y-4 lg:col-span-5">
          {selectedEvent ? (
            <div className="liquid-glass-tinted rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold">
                <span className="rounded-full bg-violet-600/15 px-2.5 py-0.5 text-violet-800">
                  {selectedEvent.type}
                </span>
                <span className="text-violet-700">
                  {selectedEvent.bidang === "SEMUA"
                    ? "Seluruh Bidang"
                    : `Bidang ${selectedEvent.bidang}`}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {selectedEvent.title}
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                {selectedEvent.description}
              </p>
              <div className="space-y-1.5 text-xs text-slate-700">
                <p className="flex items-center gap-2">
                  <CalendarIcon className="h-3.5 w-3.5 text-violet-600 shrink-0" />
                  <span>{selectedEvent.date}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-violet-600 shrink-0" />
                  <span>
                    {selectedEvent.startTime} – {selectedEvent.endTime} WIB
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-violet-600 shrink-0" />
                  <span>{selectedEvent.location}</span>
                </p>
              </div>
              <a
                href={buildGoogleCalendarUrl(selectedEvent)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-purple-glass mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Tambahkan ke Google Calendar
              </a>
            </div>
          ) : (
            <div className="liquid-glass-subtle rounded-2xl p-5 text-center text-xs text-slate-500">
              Pilih tanggal bertanda titik ungu untuk melihat detail agenda.
            </div>
          )}

          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Daftar Agenda Bulan Ini ({monthEvents.length})
            </p>
            <div className="mt-2 space-y-2 max-h-56 overflow-y-auto pr-1">
              {monthEvents.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  Belum ada agenda terjadwal di bulan {MONTH_NAMES[viewMonth]}.
                </p>
              ) : (
                monthEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSelectedEvent(ev)}
                    className={`w-full rounded-xl p-3 text-left text-xs transition-colors ${
                      selectedEvent?.id === ev.id
                        ? "liquid-glass-tinted font-semibold"
                        : "liquid-glass-subtle hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 truncate">
                        {ev.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-violet-700">
                        {ev.date.slice(8)} {MONTH_NAMES[viewMonth].slice(0, 3)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                      {ev.startTime} WIB · {ev.location}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
