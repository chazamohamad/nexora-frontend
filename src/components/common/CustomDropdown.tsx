import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// ==========================================
// TYPES
// ==========================================

export interface DropdownOption {
  value: string;
  label: string;
}

interface CustomDropdownProps {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

// ==========================================
// CUSTOM DROPDOWN
// ==========================================

function CustomDropdown({
  value,
  options,
  onChange,
  placeholder = "Select an option",
  disabled = false,
  className = "",
  ariaLabel = "Select an option",
}: CustomDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);

  const [position, setPosition] = useState<MenuPosition | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((option) => option.value === value);

  // ==========================================
  // CALCULATE DROPDOWN POSITION
  // ==========================================

  const updatePosition = () => {
    if (!triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();

    const gap = 6;

    const menuHeight = Math.min(240, options.length * 40 + 14);

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    const openAbove = spaceBelow < menuHeight + gap && spaceAbove > spaceBelow;

    const maxHeight = Math.min(
      menuHeight,
      Math.max(0, (openAbove ? spaceAbove : spaceBelow) - gap - 8),
    );

    setPosition({
      top: openAbove ? rect.top - maxHeight - gap : rect.bottom + gap,

      left: rect.left,
      width: rect.width,
      maxHeight,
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
        !menuRef.current?.contains(target)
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
  // SELECT OPTION
  // ==========================================

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Dropdown Button */}

      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
        onKeyDown={(event) => {
          if (
            event.key === "ArrowDown" ||
            event.key === "Enter" ||
            event.key === " "
          ) {
            event.preventDefault();

            if (!isOpen) {
              setIsOpen(true);
            }
          }
        }}
        className={`flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 text-sm text-text-primary shadow-sm outline-none transition-all hover:border-primary-action focus:border-primary-action focus:ring-2 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-50 ${
          isOpen ? "border-primary-action ring-2 ring-primary/10" : ""
        } ${className}`}
      >
        <span className="truncate">{selectedOption?.label || placeholder}</span>

        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className={`h-4 w-4 shrink-0 text-text-muted transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        >
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>

      {/* Dropdown Menu */}

      {isOpen &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel}
            className="fixed z-[100] overflow-y-auto rounded-xl border border-border bg-surface p-1.5 shadow-xl ring-1 ring-primary/5"
            style={{
              top: position.top,
              left: position.left,
              width: position.width,
              maxHeight: position.maxHeight,
            }}
          >
            {options.map((option) => {
              const isSelected = option.value === value;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(option.value)}
                  className={`flex min-h-10 w-full items-center rounded-lg px-2 py-2 text-left text-sm transition-colors ${
                    isSelected
                      ? "bg-soft-mint font-semibold text-primary"
                      : "text-text-secondary hover:bg-surface-alt hover:text-text-primary"
                  }`}
                >
                  <span className="flex-1 whitespace-nowrap">
                    {option.label}
                  </span>

                  {isSelected && (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="ml-2 h-4 w-4 shrink-0 text-primary"
                    >
                      <path d="m5 12 4 4L19 6" />
                    </svg>
                  )}
                </button>
              );
            })}

            {options.length === 0 && (
              <p className="px-3 py-4 text-center text-xs text-text-muted">
                No options available
              </p>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}

export default CustomDropdown;
