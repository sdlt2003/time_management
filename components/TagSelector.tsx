import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react'
import { Plus, X } from 'lucide-react'

interface Tag {
  id: string
  name: string
  color: string
}

interface TagSelectorProps {
  availableTags: Tag[]
  selectedTagIds: string[]
  onSelectionChange: (tagIds: string[]) => void
  className?: string
  isEditing?: boolean
}

const TagSelector = forwardRef<
  { closeDropdown: () => void },
  TagSelectorProps
>(
  (
    {
      availableTags,
      selectedTagIds,
      onSelectionChange,
      className = '',
      isEditing = false
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)

    useImperativeHandle(ref, () => ({
      closeDropdown: () => setIsOpen(false)
    }))

    useEffect(() => {
      if (!isOpen) return

      const handleClickOutside = (event: MouseEvent) => {
        if (
          dropdownRef.current &&
          !dropdownRef.current.contains(event.target as Node)
        ) {
          setIsOpen(false)
        }
      }

      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }, [isOpen])

    const handleTagToggle = (tagId: string) => {
      const newSelection = selectedTagIds.includes(tagId)
        ? selectedTagIds.filter((id) => id !== tagId)
        : [...selectedTagIds, tagId]
      onSelectionChange(newSelection)
    }

    const handleRemoveTag = (tagId: string, e: React.MouseEvent) => {
      e.stopPropagation()
      onSelectionChange(selectedTagIds.filter((id) => id !== tagId))
    }

    const selectedTags = availableTags
      ? availableTags.filter((tag) => selectedTagIds.includes(tag.id))
      : []
    const unselectedTags = availableTags
      ? availableTags.filter((tag) => !selectedTagIds.includes(tag.id))
      : []

    return (
      <div className={`relative ${className}`} ref={dropdownRef}>
        {/* Selected Tags Display */}
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {selectedTags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium text-white"
              style={{ backgroundColor: tag.color }}
            >
              {tag.name}
              <button
                onClick={(e) => handleRemoveTag(tag.id, e)}
                className="hover:bg-black/20 rounded-full p-0.5 transition-colors"
              >
                <X size={12} />
              </button>
            </span>
          ))}

          {/* Add Tags Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsOpen(!isOpen)
            }}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors border border-slate-300"
          >
            <Plus size={12} />
            Add Tags
          </button>
        </div>

        {/* Dropdown Menu */}
        {isOpen && (
          <div
            className="absolute bottom-full left-0 z-10 mb-1 w-64 bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {unselectedTags.length > 0 ? (
              unselectedTags.map((tag) => (
                <button
                  type="button"
                  key={tag.id}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleTagToggle(tag.id)
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors flex items-center gap-2"
                >
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: tag.color }}
                  />
                  <span className="text-sm text-slate-700">{tag.name}</span>
                </button>
              ))
            ) : (
              <div className="px-3 py-4 text-center text-sm text-slate-500">
                No more tags available
              </div>
            )}
          </div>
        )}
      </div>
    )
  }
)

TagSelector.displayName = 'TagSelector'

export default TagSelector