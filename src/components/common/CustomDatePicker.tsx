import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

// ==========================================
// TYPES
// ==========================================

interface CustomDatePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

interface CalendarPosition {
  top: number;
  left: number;
  width: number;
}

// ==========================================
// DATE HELPERS
// ==========================================

// Convert YYYY-MM-DD into a local Date
function parseDate(value: string): Date | null {
  if (!value) return null;

  const parts = value.split("-").map(Number);

  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return null;
  }

  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

// Convert local Date into YYYY-MM-DD
function formatISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Display date as MM/DD/YYYY
function formatDisplayDate(value: string): string {
  const date = parseDate(value);

  if (!date) return "";

  return date.toLocaleDateString("en-US", {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  });
}

// Compare two dates without considering time
function isSameDay(first: Date, second: Date): boolean {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

// ==========================================
// CUSTOM DATE PICKER
// ==========================================

function CustomDatePicker({
  value,
  onChange,
  placeholder = "mm/dd/yyyy",
  disabled = false,
}: CustomDatePickerProps) {
  const today = new Date();

  const selectedDate = parseDate(value);

  const [isOpen, setIsOpen] = useState(false);

  const [displayedMonth, setDisplayedMonth] = useState(() =>
    selectedDate
      ? new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
      : new Date(today.getFullYear(), today.getMonth(), 1),
  );

  const [position, setPosition] = useState<CalendarPosition | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  // ==========================================
  // GENERATE CALENDAR DAYS
  // ==========================================

  const calendarDays = useMemo(() => {
    const year = displayedMonth.getFullYear();
    const month = displayedMonth.getMonth();

    const firstDay = new Date(year, month, 1);

    // Start from Sunday
    const startDate = new Date(year, month, 1 - firstDay.getDay());

    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(startDate);

      date.setDate(startDate.getDate() + index);

      return date;
    });
  }, [displayedMonth]);

  // ==========================================
  // SYNC MONTH WITH SELECTED DATE
  // ==========================================

  useEffect(() => {
    const date = parseDate(value);

    if (date) {
      setDisplayedMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    }
  }, [value]);

  // ==========================================
  // CALENDAR POSITION
  // ==========================================

  const updatePosition = () => {
    if (!triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();

    const width = Math.min(320, window.innerWidth - 24);

    const estimatedHeight = Math.min(390, window.innerHeight - 24);

    const spaceBelow = window.innerHeight - rect.bottom;

    const spaceAbove = rect.top;

    const openAbove =
      spaceBelow < estimatedHeight + 8 && spaceAbove > spaceBelow;

    const top = openAbove
      ? Math.max(12, rect.top - estimatedHeight - 8)
      : Math.min(rect.bottom + 8, window.innerHeight - estimatedHeight - 12);

    const left = Math.min(
      Math.max(12, rect.left),
      window.innerWidth - width - 12,
    );

    setPosition({
      top,
      left,
      width,
    });
  };

  useLayoutEffect(() => {
    if (!isOpen) return;

    updatePosition();

    const handleScroll = () => updatePosition();
    const handleResize = () => updatePosition();

    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleResize);
    };
  }, [isOpen]);

  // ==========================================
  // CLOSE WHEN CLICKING OUTSIDE
  // ==========================================

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        !containerRef.current?.contains(target) &&
        !calendarRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);

      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  // ==========================================
  // NAVIGATE MONTHS
  // ==========================================

  const changeMonth = (amount: number) => {
    setDisplayedMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + amount, 1),
    );
  };

  // ==========================================
  // SELECT DATE
  // ==========================================

  const selectDate = (date: Date) => {
    onChange(formatISODate(date));
    setDisplayedMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setIsOpen(false);
  };

  // ==========================================
  // CLEAR DATE
  // ==========================================

  const clearDate = () => {
    onChange("");
    setIsOpen(false);
  };

  // ==========================================
  // SELECT TODAY
  // ==========================================

  const selectToday = () => {
    onChange(formatISODate(today));
    setDisplayedMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setIsOpen(false);
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Date Input Trigger */}

      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label="Choose due date"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        className={`flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 text-sm shadow-sm outline-none transition-all hover:border-primary-action focus:border-primary-action focus:ring-2 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-50 ${
          isOpen ? "border-primary-action ring-2 ring-primary/10" : ""
        }`}
      >
        <span className={value ? "text-text-primary" : "text-text-muted"}>
          {value ? formatDisplayDate(value) : placeholder}
        </span>

        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5 shrink-0 text-text-muted"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      </button>

      {/* Calendar Popup */}

      {isOpen &&
        position &&
        createPortal(
          <div
            ref={calendarRef}
            role="dialog"
            aria-label="Choose due date"
            className="fixed z-[100] overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-xl ring-1 ring-primary/5"
            style={{
              top: position.top,
              left: position.left,
              width: position.width,
              maxHeight: "calc(100vh - 24px)",
            }}
          >
            {/* Calendar Header */}

            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-bold text-text-primary">
                {displayedMonth.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </h3>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  aria-label="Previous month"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary transition hover:bg-soft-mint hover:text-primary"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="h-4 w-4"
                  >
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  aria-label="Next month"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary transition hover:bg-soft-mint hover:text-primary"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="h-4 w-4"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Week Days */}

            <div className="mb-2 grid grid-cols-7">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                <div
                  key={day}
                  className="py-2 text-center text-xs font-semibold text-text-muted"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Dates */}

            <div className="grid grid-cols-7 gap-y-1">
              {calendarDays.map((date) => {
                const isCurrentMonth =
                  date.getMonth() === displayedMonth.getMonth();

                const isSelected =
                  selectedDate !== null && isSameDay(date, selectedDate);

                const isToday = isSameDay(date, today);

                return (
                  <button
                    key={formatISODate(date)}
                    type="button"
                    onClick={() => selectDate(date)}
                    aria-label={date.toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                    aria-pressed={isSelected}
                    className={`mx-auto flex h-9 w-9 items-center justify-center rounded-lg text-xs transition-all ${
                      isSelected
                        ? "bg-button-primary font-bold text-text-inverse shadow-sm"
                        : isToday
                          ? "border border-primary-action font-semibold text-primary"
                          : isCurrentMonth
                            ? "text-text-primary hover:bg-soft-mint hover:text-primary"
                            : "text-text-muted/50 hover:bg-soft-mint hover:text-primary"
                    }`}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            {/* Calendar Footer */}

            <div className="mt-4 flex items-center justify-between border-t border-divider pt-3">
              <button
                type="button"
                onClick={clearDate}
                className="rounded-lg px-3 py-2 text-xs font-medium text-text-secondary transition hover:bg-soft-mint hover:text-primary"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={selectToday}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-primary transition hover:bg-soft-mint"
              >
                Today
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default CustomDatePicker;
