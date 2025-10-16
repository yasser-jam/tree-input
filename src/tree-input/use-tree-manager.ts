"use client"

import { useState, useCallback } from "react"
import type { DragEndEvent } from "@dnd-kit/core"
import type { HierarchicalOption, TreeNode } from "@/components/base/tree-input/types"

export interface UseTreeManagerReturn {
  tree: TreeNode[]
  addNode: (parentId?: string) => string
  editNode: (id: string, newLabel: string) => void
  deleteNode: (id: string) => void
  moveNode: (id: string, newParentId: string | null) => void
  toggleExpand: (id: string) => void
  duplicateNode: (id: string) => void
  getFlattenedTree: () => TreeNode[]
  handleDragEnd: (event: DragEndEvent) => void
  handleAddRoot: (maxLevels?: number) => string | void
  handleAddChild: (parentId: string) => string
}

/**
 * Generate a unique ID for new nodes
 */
function generateId(): string {
  return Math.random().toString(36).substring(2, 15)
}

/**
 * Calculate the level of a node based on its parent
 */
function calculateLevel(tree: TreeNode[], parentId: string | null): number {
  if (!parentId) return 0

  const findLevel = (nodes: TreeNode[], id: string, currentLevel: number): number => {
    for (const node of nodes) {
      if (node.id === id) return currentLevel
      if (node.children) {
        const found = findLevel(node.children as TreeNode[], id, currentLevel + 1)
        if (found !== -1) return found
      }
    }
    return -1
  }

  return findLevel(tree, parentId, 0) + 1
}

/**
 * Find a node by ID in the tree
 */
function findNodeById(tree: TreeNode[], id: string): TreeNode | null {
  for (const node of tree) {
    if (node.id === id) return node
    if (node.children) {
      const found = findNodeById(node.children as TreeNode[], id)
      if (found) return found
    }
  }
  return null
}

/**
 * Remove a node by ID from the tree
 */
function removeNodeById(tree: TreeNode[], id: string): TreeNode[] {
  return tree
    .filter((node) => node.id !== id)
    .map((node) => ({
      ...node,
      children: node.children ? removeNodeById(node.children as TreeNode[], id) : undefined,
    }))
}

/**
 * Add a new node to the tree at the specified parent
 */
function addNodeToTree(tree: TreeNode[], parentId: string | null, newNode: TreeNode): TreeNode[] {
  if (!parentId) {
    return [...tree, newNode]
  }

  return tree.map((node) => {
    if (node.id === parentId) {
      return {
        ...node,
        children: [...(node.children as TreeNode[] || []), newNode],
      }
    }
    if (node.children) {
      return {
        ...node,
        children: addNodeToTree(node.children as TreeNode[], parentId, newNode),
      }
    }
    return node
  })
}

/**
 * Update a node in the tree with partial updates
 */
function updateNodeInTree(tree: TreeNode[], id: string, updates: Partial<TreeNode>): TreeNode[] {
  return tree.map((node) => {
    if (node.id === id) {
      return { ...node, ...updates }
    }
    if (node.children) {
      return {
        ...node,
        children: updateNodeInTree(node.children as TreeNode[], id, updates),
      }
    }
    return node
  })
}

/**
 * Flatten the tree structure into a single-level array
 * Respects the expanded state of nodes
 */
function flattenTree(tree: TreeNode[], level = 0): TreeNode[] {
  return tree.reduce<TreeNode[]>((acc, node) => {
    const flatNode = { ...node, level }
    acc.push(flatNode)
    if (node.children && node.isExpanded) {
      acc.push(...flattenTree(node.children as TreeNode[], level + 1))
    }
    return acc
  }, [])
}

/**
 * Deep clone a node and all its children with new IDs
 */
function cloneNodeWithNewIds(node: TreeNode): TreeNode {
  return {
    ...node,
    id: generateId(),
    children: node.children ? (node.children as TreeNode[]).map(cloneNodeWithNewIds) : undefined,
  }
}

/**
 * Headless tree manager hook
 * Provides all CRUD operations and tree manipulation logic
 *
 * @param initialOptions - Initial hierarchical options
 * @param onChange - Callback fired when tree changes
 * @returns Tree state and manipulation functions
 */
export function useTreeManager(
  initialOptions: HierarchicalOption[],
  onChange?: (tree: HierarchicalOption[]) => void,
): UseTreeManagerReturn {
  const [tree, setTree] = useState<TreeNode[]>(initialOptions.map(option => ({
    ...option,
    isExpanded: true,
  })))

  // Notify parent component of changes
  const notifyChange = useCallback(
    (newTree: TreeNode[]) => {
      if (onChange) {
        onChange(newTree)
      }
    },
    [onChange],
  )

  /**
   * Add a new node to the tree
   */
  const addNode = useCallback(
    (parentId?: string) => {
      const newId = generateId()
      const level = calculateLevel(tree, parentId || null)
      const newNode: TreeNode = {
        id: newId,
        parent_id: parentId || null,
        value: "Unknown",
        level,
        is_active: true,
        isExpanded: true,
      }

      const newTree = addNodeToTree(tree, parentId || null, newNode)
      setTree(newTree)
      notifyChange(newTree)
      return newId
    },
    [tree, notifyChange],
  )

  /**
   * Edit a node's label and value (both are the same)
   */
  const editNode = useCallback(
    (id: string, newLabel: string) => {
      const newTree = updateNodeInTree(tree, id, {
        value: newLabel,
      })
      setTree(newTree)
      notifyChange(newTree)
    },
    [tree, notifyChange],
  )

  /**
   * Delete a node and all its children
   */
  const deleteNode = useCallback(
    (id: string) => {
      const newTree = removeNodeById(tree, id)
      setTree(newTree)
      notifyChange(newTree)
    },
    [tree, notifyChange],
  )

  /**
   * Move a node to a new parent (for drag and drop)
   * Prevents circular references
   */
  const moveNode = useCallback(
    (id: string, newParentId: string | null) => {
      const node = findNodeById(tree, id)
      if (!node) return

      // Check for circular references
      const isDescendant = (parentId: string, childId: string): boolean => {
        const parent = findNodeById(tree, parentId)
        if (!parent) return false
        if (parent.id === childId) return true
        if (parent.children) {
          return parent.children.some((child: any) => isDescendant(child.id, childId))
        }
        return false
      }

      if (newParentId && isDescendant(id, newParentId)) {
        console.warn("Cannot move node to its own descendant")
        return
      }

      // Remove from current position
      let newTree = removeNodeById(tree, id)

      // Update level and parent_id
      const level = calculateLevel(newTree, newParentId || null)
      const updatedNode = { ...node, parent_id: newParentId || null, level }

      // Add to new position
      newTree = addNodeToTree(newTree, newParentId || null, updatedNode as TreeNode)

      setTree(newTree)
      notifyChange(newTree)
    },
    [tree, notifyChange],
  )

  /**
   * Toggle expand/collapse state of a node
   */
  const toggleExpand = useCallback(
    (id: string) => {
      const newTree = updateNodeInTree(tree, id, {
        isExpanded: !findNodeById(tree, id)?.isExpanded,
      })
      setTree(newTree)
    },
    [tree],
  )

  /**
   * Duplicate a node and all its children
   */
  const duplicateNode = useCallback(
    (id: string) => {
      const node = findNodeById(tree, id)
      if (!node) return

      const clonedNode = cloneNodeWithNewIds(node)
      const duplicateValue = `${node.value} (copy)`
      clonedNode.value = duplicateValue

      const newTree = addNodeToTree(tree, node.parent_id, clonedNode)
      setTree(newTree)
      notifyChange(newTree)
    },
    [tree, notifyChange],
  )

  /**
   * Get a flattened view of the tree
   */
  const getFlattenedTree = useCallback(() => {
    return flattenTree(tree)
  }, [tree])

  /**
   * Handle drag end event for drag and drop functionality
   */
  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event

      if (!over || active.id === over.id) return

      // Move the dragged node to the new parent
      moveNode(active.id as string, over.id as string)
    },
    [moveNode],
  )

  /**
   * Add root node handler with level validation
   */
  const handleAddRoot = useCallback(
    (maxLevels?: number) => {
      if (maxLevels !== undefined && tree.length > 0) {
        // Check if we're at max levels
        const flatTree = getFlattenedTree()
        const maxCurrentLevel = Math.max(...flatTree.map((n) => n.level))
        if (maxCurrentLevel >= maxLevels - 1) {
          console.warn(`Maximum level depth of ${maxLevels} reached`)
          return
        }
      }

      return addNode()
    },
    [tree, getFlattenedTree, addNode],
  )

  /**
   * Add child node handler
   */
  const handleAddChild = useCallback(
    (parentId: string) => {
      return addNode(parentId)
    },
    [addNode],
  )

  return {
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
    handleAddChild,
  }
}
