'use client'
import { useRef } from 'react'
import { Plus } from 'lucide-react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy
} from '@dnd-kit/sortable'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TreeNodeComponent } from '@/components/base/tree-input/tree-node'
import { useTreeManager } from '@/components/base/tree-input/use-tree-manager'
import type {
  HierarchicalOption,
  TreeInputConfig
} from '@/components/base/tree-input/types'

interface TreeInputProps {
  hierarchicalOptions: HierarchicalOption[]
  onChange?: (tree: HierarchicalOption[]) => void
  maxHeight?: string
  className?: string
  enableDragDrop?: boolean
  config?: TreeInputConfig
  disabled?: boolean
}

/**
 * Main TreeInput component - manages the hierarchical tree structure
 * Supports drag-and-drop, context menus, and unlimited nesting
 *
 * @param hierarchicalOptions - Initial tree data
 * @param onChange - Callback fired when tree structure changes
 * @param maxHeight - Maximum height for scrollable area
 * @param className - Additional CSS classes
 * @param enableDragDrop - Enable drag and drop functionality (default: false)
 * @param config - Configuration options for tree behavior
 */
export function TreeInput({
  hierarchicalOptions,
  onChange,
  maxHeight = '600px',
  className,
  enableDragDrop = false,
  config = {},
  disabled = false
}: TreeInputProps) {
  // Destructure configuration with defaults
  const { maxLevels } = config

  const newNodeIdRef = useRef<string | null>(null)

  // Initialize tree manager with headless logic
  const {
    tree,
    addNode,
    editNode,
    deleteNode,
    moveNode,
    toggleExpand,
    duplicateNode,
    getFlattenedTree,
    handleDragEnd,
    handleAddRoot,
    handleAddChild
  } = useTreeManager(hierarchicalOptions, onChange)

  // Setup drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 20 // Require 8px movement before drag starts
      }
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  )

  // Wrapper for handleAddRoot to track new nodes
  const handleAddRootWrapper = () => {
    const newId = handleAddRoot(maxLevels)
    if (newId) {
      newNodeIdRef.current = newId
    }
  }

  // Wrapper for handleAddChild to track new nodes
  const handleAddChildWrapper = (parentId: string) => {
    const newId = handleAddChild(parentId)
    newNodeIdRef.current = newId
  }

  // Get all node IDs for sortable context
  const nodeIds = getFlattenedTree().map(node => node.id)

  return (
    <Card className={className}>
      {/* Header Section */}
      <div className="p-4 border-b border-border flex items-center justify-between bg-card/50">
        <div>
          <h3 className="text-lg font-semibold">Hierarchical Options</h3>
          <p className="text-sm text-muted-foreground">
            Manage your tree structure
            {maxLevels && ` (max ${maxLevels} levels)`}
          </p>
        </div>
        <Button
          type="button"
          onClick={handleAddRootWrapper}
          size="sm"
          className="gap-2 shadow-sm"
          disabled={disabled}
        >
          <Plus className="w-4 h-4" />
          Add Root
        </Button>
      </div>

      {/* Tree Content Area */}
      <div className={`max-h-[${maxHeight}] p-2`}>
        {tree.length === 0 ? (
          // Empty state
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Plus className="w-8 h-8 text-muted-foreground" />
            </div>
            <h4 className="text-sm font-medium mb-1">No options yet</h4>
            <p className="text-sm text-muted-foreground mb-4">
              Get started by adding your first root option
            </p>
            <Button
              type="button"
              onClick={handleAddRootWrapper}
              variant="outline"
              size="sm"
              disabled={disabled}
            >
              Add Root Option
            </Button>
          </div>
        ) : enableDragDrop ? (
          // Drag and drop enabled tree
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={nodeIds}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2">
                {tree.map(node => (
                  <TreeNodeComponent
                    key={node.id}
                    node={node}
                    onEdit={editNode}
                    onDelete={deleteNode}
                    onAddChild={handleAddChildWrapper}
                    onToggleExpand={toggleExpand}
                    onDuplicate={duplicateNode}
                    isNewNode={node.id === newNodeIdRef.current}
                    enableDragDrop={enableDragDrop}
                    config={config}
                    disabled={disabled}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        ) : (
          // Standard tree without drag and drop
          <div className="space-y-2">
            {tree.map(node => (
              <TreeNodeComponent
                key={node.id}
                node={node}
                onEdit={editNode}
                onDelete={deleteNode}
                onAddChild={handleAddChildWrapper}
                onToggleExpand={toggleExpand}
                onDuplicate={duplicateNode}
                isNewNode={node.id === newNodeIdRef.current}
                enableDragDrop={enableDragDrop}
                config={config}
                disabled={disabled}
              />
            ))}
          </div>
        )}
      </div>
    </Card>
  )
}
