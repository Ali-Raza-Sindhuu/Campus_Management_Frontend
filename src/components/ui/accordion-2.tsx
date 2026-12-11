"use client"

import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { ChevronDown } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"

export interface DropdownItem {
  id: string | number
  label: string
  icon?: ReactNode
}

export interface BasicDropdownProps {
  label: string
  items: DropdownItem[]
  value?: string | number | null
  disabled?: boolean
  onChange?: (item: DropdownItem) => void
  className?: string
  buttonClassName?: string
  buttonAriaLabel?: string
  title?: string
}

export default function BasicDropdown({
  label,
  items,
  value,
  disabled = false,
  onChange,
  className = "",
  buttonClassName = "",
  buttonAriaLabel,
  title,
}: BasicDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<DropdownItem | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const buttonId = useId()

  useEffect(() => {
    if (value === undefined || value === null) {
      setSelectedItem(null)
      return
    }
    setSelectedItem(items.find((item) => item.id === value) ?? null)
  }, [items, value])

  const handleItemSelect = (item: DropdownItem) => {
    setSelectedItem(item)
    setIsOpen(false)
    onChange?.(item)
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  useEffect(() => {
    if (disabled) setIsOpen(false)
  }, [disabled])

  return (
    <div ref={dropdownRef} className={`relative inline-block ${className}`}>
      <button
        id={buttonId}
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((open) => !open)}
        aria-label={buttonAriaLabel}
        title={title}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-background px-4 py-2 text-[15px] text-foreground shadow-xs transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60 ${buttonClassName}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selectedItem?.icon && <span className="shrink-0">{selectedItem.icon}</span>}
          <span className="block truncate">
            {selectedItem ? selectedItem.label : label}
          </span>
        </span>
        <motion.div
          className="shrink-0 text-muted-foreground"
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="h-4 w-4" />
        </motion.div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="absolute left-0 z-50 mt-1 max-h-64 w-full min-w-44 overflow-y-auto origin-top rounded-lg border border-border bg-background text-foreground shadow-lg"
            initial={{ opacity: 0, y: -10, scaleY: 0.95 }}
            animate={{ opacity: 1, y: 0, scaleY: 1 }}
            exit={{ opacity: 0, y: -8, scaleY: 0.95, transition: { duration: 0.15 } }}
            transition={{ type: "spring", bounce: 0.15, duration: 0.3 }}
            role="menu"
            aria-orientation="vertical"
            aria-labelledby={buttonId}
          >
            <ul className="py-1">
              {items.map((item) => {
                const selected = selectedItem?.id === item.id
                return (
                  <motion.li
                    key={item.id}
                    role="none"
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -6 }}
                    transition={{ type: "spring", stiffness: 320, damping: 26 }}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleItemSelect(item)}
                      className={[
                        "flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-[15px] transition-colors",
                        "focus:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        selected
                          ? "bg-primary/10 text-primary"
                          : "text-foreground hover:bg-secondary"
                      ].join(" ")}
                    >
                      {item.icon && <span className="shrink-0">{item.icon}</span>}
                      <span className="truncate">{item.label}</span>

                      {selected && (
                        <motion.span
                          className="ml-auto text-primary"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", stiffness: 300, damping: 20 }}
                          aria-hidden
                        >
                          <svg
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        </motion.span>
                      )}
                    </button>
                  </motion.li>
                )
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export { BasicDropdown as UniversalDropdown }
