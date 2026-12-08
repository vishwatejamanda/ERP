'use client';
import {FormEvent, useState} from 'react';

type Event = {id:string; owner?:string; kind?:string; title:string; start:string; end:string; status:string};
type CalendarProps = {
  events: Event[];
  today: string;
  leaveTypes?: string[];
  busy?: boolean;
  canDelete?: (event: Event) => boolean;
  onCreate?: (input: Record<string, unknown>) => Promise<boolean>;
  onDelete?: (id: string) => Promise<boolean>;
};

const fmt = (d: Date) => d.toISOString().slice(0, 10);
const tabs = ['Leave', 'Calendar', 'Holiday', 'WFH', 'Regularization'] as const;
type TabKind = (typeof tabs)[number];

export default function Calendar({events, today, leaveTypes = [], busy = false, canDelete, onCreate, onDelete}: CalendarProps) {
  const [focus, setFocus] = useState(today);
  const [view, mode] = useState('Month');
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKind>('Leave');
  const [halfDay, setHalfDay] = useState(false);
  const [endDate, setEndDate] = useState('');
  const [formError, setFormError] = useState('');

  const date = new Date(focus + 'T12:00:00Z');
  const first = new Date(date);
  if (view !== 'Week') first.setUTCDate(1);
  const start = new Date(first);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));

  function move(n: number) {
    if (view === 'Week') date.setUTCDate(date.getUTCDate() + 7 * n);
    else {
      date.setUTCDate(1);
      date.setUTCMonth(date.getUTCMonth() + n);
    }
    setFocus(fmt(date));
  }

  function pickDay(day: string) {
    setSelected(day);
    setEndDate(day);
    setHalfDay(false);
    setFormError('');
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!onCreate || !selected) return;
    setFormError('');
    const form = e.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    let file = '';
    if (fields.file instanceof File && fields.file.size) {
      if (fields.file.size > 250000) {
        setFormError('Choose a PDF smaller than 250 KB.');
        return;
      }
      file = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(fields.file as File);
      });
    }
    const effectiveEnd = halfDay || tab === 'Regularization' ? selected : String(fields.end || selected);
    const ok = await onCreate({
      ...fields,
      action: 'create',
      kind: tab === 'Holiday' ? 'Calendar' : tab,
      status: tab === 'Holiday' ? 'Holiday' : '',
      start: selected,
      end: effectiveEnd,
      half: tab === 'Leave' ? halfDay : false,
      amount: 0,
      file,
    });
    if (ok) {
      form.reset();
      setHalfDay(false);
      setEndDate(selected);
    }
  }

  const inMonth = events
    .filter(e => e.start <= focus.slice(0, 7) + '-31' && (e.end || e.start) >= focus.slice(0, 7) + '-01')
    .sort((a, b) => a.start.localeCompare(b.start));

  const dayEvents = selected ? events.filter(e => e.start <= selected && (e.end || e.start) >= selected) : [];

  return (
    <section className="card calendar-card">
      <div className="tools">
        <div className="calendar-nav">
          <button type="button" onClick={() => move(-1)} aria-label="Previous period">←</button>
          <h2>{date.toLocaleDateString('en-IN', {month: 'long', year: 'numeric', timeZone: 'UTC'})}</h2>
          <button type="button" onClick={() => move(1)} aria-label="Next period">→</button>
          <button type="button" onClick={() => setFocus(today)}>Today</button>
        </div>
        <div className="calendar-actions">
          <select aria-label="Calendar view" value={view} onChange={e => mode(e.target.value)}>
            {['Month', 'Week', 'Agenda'].map(v => <option key={v}>{v}</option>)}
          </select>
          {onCreate && (
            <button type="button" className="primary" onClick={() => pickDay(selected || today)}>
              + Apply leave / event
            </button>
          )}
        </div>
      </div>

      <p className="legend">
        <span>🟢 Approved</span>
        <span>🟠 Pending</span>
        <span>🔵 Holiday</span>
        <span>🟣 Meeting / Personal</span>
        {onCreate && <span className="legend-hint">Click any date to apply for leave, half day, or add an event</span>}
      </p>

      {view === 'Agenda' ? (
        <ul className="agenda-list">
          {inMonth.map(e => (
            <li key={e.id}>
              <strong>{e.start}</strong>
              <span>{e.title}</span>
              <span className={'pill ' + e.status}>{e.status}</span>
            </li>
          ))}
          {!inMonth.length && <li>No events this month.</li>}
        </ul>
      ) : (
        <div className="calendar-scroll">
          <div className="calendar">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <b key={d}>{d}</b>)}
            {Array.from({length: view === 'Week' ? 7 : 42}, (_, i) => {
              const d = new Date(start);
              d.setUTCDate(d.getUTCDate() + i);
              const day = fmt(d);
              const isSelected = selected === day;
              const isCurrent = day === today;
              const isOtherMonth = view === 'Month' && day.slice(0, 7) !== focus.slice(0, 7);
              const cellEvents = events.filter(e => e.start <= day && (e.end || e.start) >= day);
              const isHoliday = cellEvents.some(e => e.status === 'Holiday');
              const isWeekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
              return (
                <div
                  key={day}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`Select ${day}`}
                  onClick={() => pickDay(day)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      pickDay(day);
                    }
                  }}
                  className={[
                    isCurrent ? 'current' : '',
                    isHoliday ? 'holiday-day' : '',
                    isWeekend ? 'weekend-day' : '',
                    isSelected ? 'selected-day' : '',
                    isOtherMonth ? 'other-month' : '',
                    'clickable-day',
                  ].filter(Boolean).join(' ')}
                >
                  <time dateTime={day}>{d.getUTCDate()}</time>
                  {cellEvents.map(e => <small className={'event ' + e.status} key={e.id}>{e.title}</small>)}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selected && (
        <div className="date-action-panel" role="region" aria-label={`Actions for ${selected}`}>
          <div className="date-panel-head">
            <div>
              <small className="panel-kicker">SELECTED DATE</small>
              <h3>
                {new Date(selected + 'T12:00:00Z').toLocaleDateString('en-IN', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
              </h3>
            </div>
            <button type="button" onClick={() => setSelected(null)} aria-label="Close date panel">×</button>
          </div>

          {dayEvents.length > 0 && (
            <div className="day-events-strip">
              {dayEvents.map(e => (
                <span key={e.id} className={'event ' + e.status}>
                  {e.title} ({e.status})
                  {onDelete && (!canDelete || canDelete(e)) && (
                    <button
                      type="button"
                      className="event-remove"
                      disabled={busy}
                      aria-label={`Remove ${e.title}`}
                      onClick={() => void onDelete(e.id)}
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}

          {onCreate && (
            <>
              <div className="pill-tabs" role="tablist" aria-label="Request type">
                {tabs.map(t => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={tab === t}
                    onClick={() => {
                      setTab(t);
                      setFormError('');
                      if (t !== 'Leave') setHalfDay(false);
                    }}
                  >
                    {t === 'Leave' ? 'Apply for Leave' : t === 'Calendar' ? 'Add Event' : t === 'Holiday' ? 'Mark Holiday' : t}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} key={selected + tab} className="date-action-form">
                {tab === 'Leave' && (
                  <>
                    <div className="form-row">
                      <label>
                        Leave type
                        <select name="title" defaultValue={leaveTypes[0] || 'Casual'}>
                          {(leaveTypes.length ? leaveTypes : ['Casual', 'Sick', 'Earned']).map(t => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      </label>
                      <label className="halfday-toggle">
                        <span>Duration</span>
                        <button
                          type="button"
                          aria-pressed={halfDay}
                          className={halfDay ? 'toggle-pill active' : 'toggle-pill'}
                          onClick={() => {
                            const next = !halfDay;
                            setHalfDay(next);
                            if (next) setEndDate(selected);
                          }}
                        >
                          {halfDay ? '✓ Half day (0.5 day)' : 'Full day(s) — click for Half day'}
                        </button>
                      </label>
                    </div>
                    {!halfDay && (
                      <div className="form-row">
                        <label>
                          Start date
                          <input type="date" value={selected} readOnly />
                        </label>
                        <label>
                          End date
                          <input
                            type="date"
                            name="end"
                            min={selected}
                            value={endDate}
                            onChange={e => setEndDate(e.target.value)}
                            required
                          />
                        </label>
                      </div>
                    )}
                    <label>
                      Reason for leave
                      <textarea name="note" maxLength={1200} required placeholder="Add a short reason for your manager" />
                    </label>
                    <label>
                      Supporting PDF (optional)
                      <input name="file" type="file" accept="application/pdf" />
                    </label>
                  </>
                )}

                {tab === 'Calendar' && (
                  <>
                    <label>
                      Event title
                      <input name="title" maxLength={150} required placeholder="Team sync, sprint review, etc." />
                    </label>
                    <div className="form-row">
                      <label>
                        Start date
                        <input type="date" value={selected} readOnly />
                      </label>
                      <label>
                        End date
                        <input type="date" name="end" min={selected} defaultValue={selected} required />
                      </label>
                    </div>
                    <label>
                      Details
                      <textarea name="note" maxLength={1200} placeholder="Optional meeting link or agenda" />
                    </label>
                  </>
                )}

                {tab === 'Holiday' && (
                  <>
                    <label>
                      Holiday name
                      <input name="title" maxLength={150} required placeholder="e.g. Christmas Day, Regional Holiday" />
                    </label>
                    <div className="form-row">
                      <label>
                        Start date
                        <input type="date" value={selected} readOnly />
                      </label>
                      <label>
                        End date
                        <input type="date" name="end" min={selected} defaultValue={selected} required />
                      </label>
                    </div>
                    <label>
                      Notes (optional)
                      <textarea name="note" maxLength={1200} placeholder="Optional holiday details" />
                    </label>
                  </>
                )}

                {tab === 'WFH' && (
                  <>
                    <label>
                      WFH title
                      <input name="title" maxLength={150} defaultValue="Work from home" required />
                    </label>
                    <div className="form-row">
                      <label>
                        Start date
                        <input type="date" value={selected} readOnly />
                      </label>
                      <label>
                        End date
                        <input type="date" name="end" min={selected} defaultValue={selected} required />
                      </label>
                    </div>
                    <label>
                      Details
                      <textarea name="note" maxLength={1200} placeholder="Optional note for your manager" />
                    </label>
                  </>
                )}

                {tab === 'Regularization' && (
                  <>
                    <label>
                      Regularization reason
                      <select name="title" defaultValue="Missing attendance">
                        <option>Missing attendance</option>
                      </select>
                    </label>
                    <label>
                      Details
                      <textarea name="note" maxLength={1200} required placeholder="Specify shift timings or reason" />
                    </label>
                  </>
                )}

                {formError && <p className="form-error" role="alert">{formError}</p>}
                <div className="form-actions">
                  <button disabled={busy} className="primary">
                    {tab === 'Leave'
                      ? halfDay
                        ? 'Apply half-day leave'
                        : 'Apply for leave'
                      : tab === 'Calendar'
                        ? 'Save calendar event'
                        : tab === 'Holiday'
                          ? 'Mark holiday on calendar'
                          : `Submit ${tab}`}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      )}
    </section>
  );
}
