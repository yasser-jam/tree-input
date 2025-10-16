"use client"

import { useEffect, useRef } from "react"
import { Edit, Trash2, Plus, Copy } from "lucide-react"
import { cn } from "../lib/utils.ts"

/**
 * Context menu component for right-click interactions on tree nodes
 * Provides quick access to common node operations
 */
interface ContextMenuProps {
  x: number
  y: number
  onEdit: () => void
  onDelete: () => void
  onAddChild: () => void
  onDuplicate?: () => void
  onClose: () => void
}

export function ContextMenu({ x, y, onEdit, onDelete, onAddChild, onDuplicate, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleEscape)

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [onClose])

  const menuItems = [
    { icon: Edit, label: "Edit", onClick: onEdit, className: "" },
    { icon: Plus, label: "Add Child", onClick: onAddChild, className: "" },
    ...(onDuplicate ? [{ icon: Copy, label: "Duplicate", onClick: onDuplicate, className: "" }] : []),
    { icon: Trash2, label: "Delete", onClick: onDelete, className: "text-destructive hover:text-destructive" },
  ]

  return (
    <div
      ref={menuRef}
      className="fixed z-50 min-w-[180px] rounded-lg border border-border bg-popover p-1 shadow-lg animate-in fade-in-0 zoom-in-95"
      style={{ left: x, top: y }}
    >
      {menuItems.map((item, index) => (
        <button
          key={index}
          onClick={() => {
            item.onClick()
            onClose()
          }}
          className={cn(
            "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
            "hover:bg-accent focus:bg-accent focus:outline-none",
            item.className,
          )}
        >
          <item.icon className="h-4 w-4" />
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  )
}
