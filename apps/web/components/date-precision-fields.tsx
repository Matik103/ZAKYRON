"use client";

import { useMemo, useState } from "react";
import { DATE_PRECISION_LABELS, DATE_PRECISIONS, pastDateLimit, type DatePrecision } from "@/lib/archive/input";

const field = "mt-2 min-h-12 w-full border border-line bg-white px-3 text-ink outline-offset-2";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MIN_YEAR = 1800;

type ApproximateSpan = "year" | "month" | "day";

function spanFromValue(value: string): ApproximateSpan {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return "day";
  if (/^\d{4}-\d{2}$/.test(value)) return "month";
  return "year";
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function isoDay(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function mondayIndex(year: number, month: number) {
  const weekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return weekday === 0 ? 6 : weekday - 1;
}

function DayCalendar({
  value,
  today,
  onChange,
}: {
  value: string;
  today: string;
  onChange: (next: string) => void;
}) {
  const selectedYear = Number((value || today).slice(0, 4));
  const selectedMonth = Number((value || today).slice(5, 7));
  const [viewYear, setViewYear] = useState(selectedYear);
  const [viewMonth, setViewMonth] = useState(selectedMonth);
  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));
  const blanks = mondayIndex(viewYear, viewMonth);
  const count = daysInMonth(viewYear, viewMonth);
  const canGoPrev = viewYear > MIN_YEAR || viewMonth > 1;
  const canGoNext = viewYear < currentYear || (viewYear === currentYear && viewMonth < currentMonth);

  function shift(delta: number) {
    const next = viewMonth + delta;
    if (next < 1) {
      setViewYear((year) => year - 1);
      setViewMonth(12);
      return;
    }
    if (next > 12) {
      setViewYear((year) => year + 1);
      setViewMonth(1);
      return;
    }
    setViewMonth(next);
  }

  return (
    <div className="mt-2 border border-line bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => shift(-1)} disabled={!canGoPrev} className="min-h-11 border border-navy px-3 text-sm text-navy disabled:opacity-40">Previous month</button>
        <label className="sr-only" htmlFor="calendar-month">Month</label>
        <select id="calendar-month" value={viewMonth} onChange={(event) => setViewMonth(Number(event.target.value))} className="min-h-11 border border-line bg-white px-2 text-sm text-ink">
          {MONTHS.map((month, index) => {
            const monthNumber = index + 1;
            const disabled = viewYear === currentYear && monthNumber > currentMonth;
            return <option key={month} value={monthNumber} disabled={disabled}>{month}</option>;
          })}
        </select>
        <label className="sr-only" htmlFor="calendar-year">Year</label>
        <select id="calendar-year" value={viewYear} onChange={(event) => {
          const nextYear = Number(event.target.value);
          setViewYear(nextYear);
          if (nextYear === currentYear && viewMonth > currentMonth) setViewMonth(currentMonth);
        }} className="min-h-11 border border-line bg-white px-2 text-sm text-ink">
          {Array.from({ length: currentYear - MIN_YEAR + 1 }, (_, index) => currentYear - index).map((year) => <option key={year} value={year}>{year}</option>)}
        </select>
        <button type="button" onClick={() => shift(1)} disabled={!canGoNext} className="min-h-11 border border-navy px-3 text-sm text-navy disabled:opacity-40">Next month</button>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs text-slate">
        {WEEKDAYS.map((day) => <span key={day}>{day}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1" role="grid" aria-label="Past dates">
        {Array.from({ length: blanks }, (_, index) => <span key={`blank-${index}`} />)}
        {Array.from({ length: count }, (_, index) => {
          const day = index + 1;
          const iso = isoDay(viewYear, viewMonth, day);
          const disabled = iso < "1800-01-01" || iso > today;
          const selected = value === iso;
          return (
            <button
              key={iso}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              aria-label={iso}
              onClick={() => onChange(iso)}
              className={`min-h-10 text-sm ${selected ? "bg-navy text-ivory" : iso === today ? "border border-gold text-navy" : "text-ink hover:border hover:border-gold"} disabled:text-slate disabled:opacity-40`}
            >
              {day}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-navy">{value ? `Selected date · ${value}` : "Choose a past date from the calendar."}</p>
    </div>
  );
}

function MonthCalendar({
  value,
  today,
  onChange,
}: {
  value: string;
  today: string;
  onChange: (next: string) => void;
}) {
  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));
  const [viewYear, setViewYear] = useState(Number((value || today).slice(0, 4)));
  return (
    <div className="mt-2 border border-line bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => setViewYear((year) => year - 1)} disabled={viewYear <= MIN_YEAR} className="min-h-11 border border-navy px-3 text-sm text-navy disabled:opacity-40">Previous year</button>
        <p className="text-sm text-navy">{viewYear}</p>
        <button type="button" onClick={() => setViewYear((year) => year + 1)} disabled={viewYear >= currentYear} className="min-h-11 border border-navy px-3 text-sm text-navy disabled:opacity-40">Next year</button>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {MONTHS.map((month, index) => {
          const monthNumber = index + 1;
          const iso = `${viewYear}-${pad(monthNumber)}`;
          const disabled = viewYear > currentYear || (viewYear === currentYear && monthNumber > currentMonth);
          const selected = value === iso;
          return (
            <button key={month} type="button" disabled={disabled} aria-pressed={selected} onClick={() => onChange(iso)} className={`min-h-11 border px-2 text-sm ${selected ? "border-navy bg-navy text-ivory" : "border-line text-ink"} disabled:opacity-40`}>
              {month}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-navy">{value ? `Selected month · ${value}` : "Choose a past month."}</p>
    </div>
  );
}

function YearCalendar({
  value,
  today,
  onChange,
}: {
  value: string;
  today: string;
  onChange: (next: string) => void;
}) {
  const currentYear = Number(today.slice(0, 4));
  const selected = Number(value) || currentYear;
  const latestStart = Math.max(MIN_YEAR, currentYear - 15);
  const initialStart = Math.max(MIN_YEAR, latestStart - Math.floor((currentYear - selected) / 16) * 16);
  const [pageStart, setPageStart] = useState(initialStart);
  const years = useMemo(() => Array.from({ length: 16 }, (_, index) => pageStart + index).filter((year) => year >= MIN_YEAR && year <= currentYear), [currentYear, pageStart]);
  return (
    <div className="mt-2 border border-line bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => setPageStart((start) => Math.max(MIN_YEAR, start - 16))} disabled={pageStart <= MIN_YEAR} className="min-h-11 border border-navy px-3 text-sm text-navy disabled:opacity-40">Earlier years</button>
        <p className="text-sm text-navy">{years[0]}–{years[years.length - 1]}</p>
        <button type="button" onClick={() => setPageStart((start) => Math.min(latestStart, start + 16))} disabled={pageStart >= latestStart} className="min-h-11 border border-navy px-3 text-sm text-navy disabled:opacity-40">Later years</button>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {years.map((year) => {
          const iso = String(year);
          const selectedYear = value === iso;
          return (
            <button key={year} type="button" aria-pressed={selectedYear} onClick={() => onChange(iso)} className={`min-h-11 border px-2 text-sm ${selectedYear ? "border-navy bg-navy text-ivory" : "border-line text-ink"}`}>
              {year}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-navy">{value ? `Selected year · ${value}` : "Choose a past year."}</p>
    </div>
  );
}

export function DatePrecisionFields({
  precisionName,
  dateName,
  defaultPrecision = "unknown",
  defaultDate = "",
  label = "Date",
}: {
  precisionName: string;
  dateName: string;
  defaultPrecision?: DatePrecision;
  defaultDate?: string;
  label?: string;
}) {
  const today = pastDateLimit();
  const [precision, setPrecision] = useState<DatePrecision>(defaultPrecision);
  const [approximateSpan, setApproximateSpan] = useState<ApproximateSpan>(spanFromValue(defaultDate));
  const [year, setYear] = useState(defaultDate.slice(0, 4));
  const [month, setMonth] = useState(defaultDate.length >= 7 ? defaultDate.slice(0, 7) : "");
  const [day, setDay] = useState(/^\d{4}-\d{2}-\d{2}$/.test(defaultDate) ? defaultDate : "");

  const submittedDate = precision === "unknown"
    ? ""
    : precision === "year" || (precision === "approximate" && approximateSpan === "year")
      ? year
      : precision === "month" || (precision === "approximate" && approximateSpan === "month")
        ? month
        : day;

  return (
    <fieldset className="space-y-4">
      <legend className="text-sm text-navy">{label}</legend>
      <label className="block text-sm text-navy">
        How precise is this date?
        <select
          name={precisionName}
          value={precision}
          onChange={(event) => setPrecision(event.target.value as DatePrecision)}
          className={field}
        >
          {DATE_PRECISIONS.map((item) => <option key={item} value={item}>{DATE_PRECISION_LABELS[item]}</option>)}
        </select>
      </label>
      <input type="hidden" name={dateName} value={submittedDate} />
      {precision === "unknown" ? (
        <p className="text-sm leading-relaxed text-slate">No calendar date will be stored. Choose a precision above if the day, month, or year is known.</p>
      ) : null}
      {precision === "approximate" ? (
        <label className="block text-sm text-navy">
          What is known about this approximate date?
          <select value={approximateSpan} onChange={(event) => setApproximateSpan(event.target.value as ApproximateSpan)} className={field}>
            <option value="year">About a year</option>
            <option value="month">About a month</option>
            <option value="day">About a day</option>
          </select>
        </label>
      ) : null}
      {precision === "year" || (precision === "approximate" && approximateSpan === "year") ? (
        <div>
          <p className="text-sm text-navy">Year</p>
          <YearCalendar value={year} today={today} onChange={setYear} />
        </div>
      ) : null}
      {precision === "month" || (precision === "approximate" && approximateSpan === "month") ? (
        <div>
          <p className="text-sm text-navy">Month</p>
          <MonthCalendar value={month} today={today} onChange={setMonth} />
        </div>
      ) : null}
      {precision === "day" || (precision === "approximate" && approximateSpan === "day") ? (
        <div>
          <p className="text-sm text-navy">Calendar date</p>
          <DayCalendar value={day} today={today} onChange={setDay} />
        </div>
      ) : null}
      {precision !== "unknown" ? <p className="text-xs leading-relaxed text-slate">Only past dates can be chosen. Future days stay unavailable. A year or month is stored without inventing a claimed day.</p> : null}
    </fieldset>
  );
}
