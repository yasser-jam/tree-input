export type HierarchicalOption = {
  id: string
  field_id?: string
  parent_id: string | null
  value: string
  level: number
  order_index?: number
  is_active: boolean
  metadata?: Record<string, any>
  created_at?: string
  children?: HierarchicalOption[]
  isLeaf?: boolean
}

export interface TreeNode extends HierarchicalOption {
  isExpanded: boolean
}

export interface TreeInputConfig {
  enableContextMenu?: boolean
  maxLevels?: number
  showDragHandle?: boolean
  allowRootDeletion?: boolean
}
