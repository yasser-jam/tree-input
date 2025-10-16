"use client"

import type React from "react";
import { useState, useRef } from "react";
import { ChevronRight, ChevronDown, Plus, Trash2, GripVertical } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TreeNode, TreeInputConfig } from "@/components/base/tree-input/types";
import { cn } from "@/lib/utils";
import { ContextMenu } from "@/components/base/tree-input/context-menu";

interface TreeNodeComponentProps {
  node: TreeNode
  onEdit: (id: string, value: string) => void
  onDelete: (id: string) => void
  onAddChild: (parentId: string) => void
  onToggleExpand: (id: string) => void
  onDuplicate?: (id: string) => void
  isNewNode?: boolean
  enableDragDrop?: boolean
  config?: TreeInputConfig
  disabled?: boolean
}

/**
 * Recursive tree node component with drag-and-drop and context menu support
 * Handles individual node rendering, editing, and interactions
 */
export function TreeNodeComponent({
  node,
  onEdit,
  onDelete,
  onAddChild,
  onToggleExpand,
  onDuplicate,
  isNewNode = false,
  enableDragDrop = false,
  config = {},
  disabled = false
}: TreeNodeComponentProps) {
  // Destructure configuration with defaults
  const { enableContextMenu = false, maxLevels, showDragHandle = true } = config

  // Component state
  const [isEditing, setIsEditing] = useState(isNewNode)
  const [value, setValue] = useState(node.value)
  const [isHovered, setIsHovered] = useState(false)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const hasChildren = node.children && node.children.length > 0
  const canAddChild = maxLevels === undefined || node.level < maxLevels - 1

  // Drag and drop setup using @dnd-kit
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: node.id,
    disabled: !enableDragDrop,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  // make node isExpanded true by default
  node.isExpanded = true

  // Handle save operation
  const handleSave = () => {
    if (value?.trim()) {
      onEdit(node.id, value?.trim())
      setIsEditing(false)
    } else if (isNewNode) {
      // Delete empty new nodes
      onDelete(node.id)
    }
  }

  // Keyboard shortcuts for editing
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSave()
    } else if (e.key === "Escape") {
      if (isNewNode) {
        onDelete(node.id)
      } else {
        setValue(node.value)
        setIsEditing(false)
      }
    }
  }

  // Right-click context menu handler
  const handleContextMenu = (e: React.MouseEvent) => {
    if (!enableContextMenu) return

    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ x: e.clientX, y: e.clientY })
  }

  return (
    <div className="group" ref={setNodeRef} style={style}>
      <div
        className={cn(
          "flex items-center gap-3 py-2 px-3 rounded-lg bg-gray-50 transition-all duration-200 mb-2 hover:shadow-xs hover:bg-primary/5 cursor-pointer",
          isDragging && "shadow-lg ring-2 ring-primary/20",
          disabled && "opacity-50 cursor-not-allowed pointer-events-none"
        )}
        style={{ marginLeft: `${node.level * 24 + 12}px` }}
        onMouseEnter={() => !disabled && setIsHovered(true)}
        onMouseLeave={() => !disabled && setIsHovered(false)}
        onContextMenu={handleContextMenu}
      >
        {/* Expand/Collapse Button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onToggleExpand(node.id)}
          className={cn(
            "flex items-center justify-center w-5 h-5 rounded shrink-0",
            !hasChildren && "invisible",
          )}
          aria-label={node.isExpanded ? "Collapse" : "Expand"}
        >
          {hasChildren &&
            (node.isExpanded ? (
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            ))}
        </Button>

        {/* Drag Handle - only visible when drag-drop is enabled */}
        {enableDragDrop && showDragHandle && (
          <div
            {...attributes}
            {...listeners}
            className={cn(
              "flex items-center justify-center w-5 h-5 cursor-grab active:cursor-grabbing shrink-0",
              "opacity-0 group-hover:opacity-100 transition-opacity",
              isDragging && "cursor-grabbing opacity-100",
            )}
          >
            <GripVertical className="w-4 h-4 text-muted-foreground" />
          </div>
        )}

        {/* Value Input/Display */}
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <Input
              ref={inputRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onBlur={handleSave}
              onKeyDown={handleKeyDown}
              variant="filter"
              className="h-6"
              placeholder="Enter Value..."
            />
          ) : (
            <div onClick={() => setIsEditing(true)}>
              {node.value || <span className="text-muted-foreground italic">Untitled</span>}
            </div>
          )}
        </div>


        {/* Action Buttons - visible on hover */}
        <div
          className={cn(
            "flex items-center gap-1 transition-opacity shrink-0",
            isHovered ? "opacity-100" : "opacity-0"
          )}
        >
          {canAddChild && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 hover:bg-primary/10 hover:text-primary"
              onClick={() => onAddChild(node.id)}
              aria-label="Add child"
              title="Add child node"
            >
              <Plus className="w-4 h-4" />
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => onDelete(node.id)}
            aria-label="Delete"
            title="Delete node"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onEdit={() => setIsEditing(true)}
          onDelete={() => onDelete(node.id)}
          onAddChild={() => canAddChild && onAddChild(node.id)}
          onDuplicate={onDuplicate ? () => onDuplicate(node.id) : undefined}
          onClose={() => setContextMenu(null)}
        />
      )}

      {/* Render Children Recursively */}
      {hasChildren && node.isExpanded && (
        <div className="relative mt-1">
          {/* Simple visual connection line */}
          <div className="absolute left-6 top-0 bottom-0 w-px bg-border/30" />
          {node.children!.map((child: any) => (
            <TreeNodeComponent
              key={child.id}
              node={child as TreeNode}
              onEdit={onEdit}
              onDelete={onDelete}
              onAddChild={onAddChild}
              onToggleExpand={onToggleExpand}
              onDuplicate={onDuplicate}
              enableDragDrop={enableDragDrop}
              config={config}
              disabled={disabled}
            />
          ))}
        </div>
      )}
    </div>
  )
}
