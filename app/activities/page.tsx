'use client'

import { useState, useEffect, useRef } from 'react'
import { Plus, Edit2, Trash2, ListTodo, Loader2 } from 'lucide-react'
import TagSelector from '@/components/TagSelector'
import GlobalStatsCharts from '@/components/GlobalStatsCharts'
import { DEFAULT_MINUTES } from '@/lib/constants'

type Activity = {
  id: string
  name: string
  description?: string
  color: string
  icon: string | null
  isTimeTracked: boolean
  tags?: Array<{
    tag: {
      id: string
      name: string
      color: string
    }
  }>
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null)
  const [todaysPlan, setTodaysPlan] = useState<any>(null)
  const [expectedMinutes, setExpectedMinutes] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  
  const [showTagModal, setShowTagModal] = useState(false)
  const [tagForm, setTagForm] = useState({ name: '', color: '#3b82f6' })
  const [editingTagId, setEditingTagId] = useState<string | null>(null)
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [availableTags, setAvailableTags] = useState<Array<{id: string, name: string, color: string}>>([])
  
  const [isEditing, setIsEditing] = useState(false)
  const [editFormData, setEditFormData] = useState({ name: '', description: '', color: '#3b82f6', isTimeTracked: true })
  const [editSelectedTagIds, setEditSelectedTagIds] = useState<string[]>([])
  const tagSelectorRef = useRef<{ closeDropdown: () => void }>(null)
  
  const [formData, setFormData] = useState({ name: '', description: '', color: '#3b82f6', isTimeTracked: true })

  useEffect(() => {
    fetchActivities()
    fetchTags()
  }, [])

  const fetchActivities = async () => {
    setIsLoading(true)
    try {
      const res = await fetch('/api/activities')
      if (res.ok) {
        const data = await res.json()
        setActivities(data)
      }
    } finally {
      setIsLoading(false)
    }
  }

  const fetchTags = async () => {
    const res = await fetch('/api/tags')
    if (res.ok) {
      const data = await res.json()
      setAvailableTags(data)
    }
  }

  const selectActivity = async (activity: Activity) => {
    setSelectedActivity(activity)
    // Fetch today's plan for this activity
    const today = new Date().toISOString().split('T')[0] // YYYY-MM-DD
    const res = await fetch(`/api/daily-plans?activityId=${activity.id}&date=${today}`)
    if (res.ok) {
      const plans = await res.json()
      if (plans.length > 0) {
        const plan = plans[0]
        setTodaysPlan(plan)
        setExpectedMinutes(plan.expectedMinutes.toString())
      } else {
        setTodaysPlan(null)
        setExpectedMinutes('')
      }
    }
  }

  const saveExpectedMinutes = async () => {
    if (!todaysPlan) return
    const newMinutes = parseInt(expectedMinutes)
    const minutesToSave = isNaN(newMinutes) || newMinutes < 0 ? DEFAULT_MINUTES : newMinutes
    await fetch(`/api/daily-plans/${todaysPlan.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expectedMinutes: minutesToSave })
    })
    // Update local state
    setTodaysPlan({ ...todaysPlan, expectedMinutes: minutesToSave })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    
    try {
      let res
      if (editingId) {
        res = await fetch(`/api/activities/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...formData, tagIds: selectedTagIds })
        })
      } else {
        res = await fetch('/api/activities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...formData, tagIds: selectedTagIds })
        })
      }

      if (!res.ok) {
        const errorData = await res.json()
        setError(errorData.error || 'An error occurred')
        return
      }

      setFormData({ name: '', description: '', color: '#3b82f6', isTimeTracked: true })
      setSelectedTagIds([])
      setEditingId(null)
      setIsModalOpen(false)
      fetchActivities()
    } catch (err) {
      setError('Network error occurred')
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this activity?')) {
      await fetch(`/api/activities/${id}`, { method: 'DELETE' })
      fetchActivities()
    }
  }

  const handleCreateTag = async () => {
    if (!tagForm.name.trim()) return

    try {
      const response = await fetch('/api/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tagForm)
      })

      if (response.ok) {
        await fetchTags()
        setTagForm({ name: '', color: '#3b82f6' })
        setShowTagModal(false)
      }
    } catch (error) {
      console.error('Error creating tag:', error)
    }
  }

  const handleEditTag = async () => {
    if (!editingTagId || !tagForm.name.trim()) return

    try {
      const response = await fetch(`/api/tags/${editingTagId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tagForm)
      })

      if (response.ok) {
        await fetchTags()
        setTagForm({ name: '', color: '#3b82f6' })
        setEditingTagId(null)
        setShowTagModal(false)
      }
    } catch (error) {
      console.error('Error updating tag:', error)
    }
  }

  const handleDeleteTag = async (tagId: string) => {
    if (!confirm('Are you sure you want to delete this tag?')) return

    try {
      const response = await fetch(`/api/tags/${tagId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        await fetchTags()
      }
    } catch (error) {
      console.error('Error deleting tag:', error)
    }
  }

  const openEditTagModal = (tag: {id: string, name: string, color: string}) => {
    setTagForm({ name: tag.name, color: tag.color })
    setEditingTagId(tag.id)
    setShowTagModal(true)
  }

  const startEditing = () => {
    if (selectedActivity) {
      setEditFormData({
        name: selectedActivity.name,
        description: selectedActivity.description || '',
        color: selectedActivity.color,
        isTimeTracked: selectedActivity.isTimeTracked
      })
      setEditSelectedTagIds(selectedActivity.tags?.map(at => at.tag.id) || [])
      setIsEditing(true)
    }
  }

  const cancelEditing = () => {
    setIsEditing(false)
    setEditFormData({ name: '', description: '', color: '#3b82f6', isTimeTracked: true })
    setEditSelectedTagIds([])
    tagSelectorRef.current?.closeDropdown()
  }

  const saveActivityChanges = async () => {
    if (!selectedActivity) return

    try {
      const res = await fetch(`/api/activities/${selectedActivity.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editFormData, tagIds: editSelectedTagIds })
      })

      if (res.ok) {
        const updatedActivity = await res.json()
        setSelectedActivity(updatedActivity)
        setIsEditing(false)
        fetchActivities() // Refresh the activities list
        tagSelectorRef.current?.closeDropdown()
      }
    } catch (error) {
      console.error('Error updating activity:', error)
    }
  }

  const openEdit = (act: Activity) => {
    setFormData({ name: act.name, description: act.description || '', color: act.color, isTimeTracked: act.isTimeTracked })
    setSelectedTagIds(act.tags?.map(at => at.tag.id) || [])
    setEditingId(act.id)
    setIsModalOpen(true)
  }

  return (
    <div className="max-w-4xl mx-auto">
      {selectedActivity ? (
        // Activity Detail View
        <div onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-4 mb-6">
            <button 
              onClick={() => setSelectedActivity(null)}
              className="text-slate-600 hover:text-slate-800"
            >
              ← Back to Activities
            </button>
            <div className="flex items-center gap-3">
              <div 
                className="w-5 h-5 rounded-full" 
                style={{ backgroundColor: selectedActivity.color }} 
              />
              <h1 className="text-2xl font-bold text-slate-900">{selectedActivity.name}</h1>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold">Activity Details</h2>
              {!isEditing ? (
                <button
                  onClick={startEditing}
                  className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
                >
                  <Edit2 size={16} />
                  Edit
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={cancelEditing}
                    className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveActivityChanges}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium"
                  >
                    Save Changes
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-6">
              {/* Activity Name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Activity Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-slate-900 font-medium"
                    placeholder="Enter activity name..."
                  />
                ) : (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div 
                      className="w-4 h-4 rounded-full flex-shrink-0" 
                      style={{ backgroundColor: selectedActivity.color }} 
                    />
                    <span className="text-lg font-semibold text-slate-900">{selectedActivity.name}</span>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Description</label>
                {isEditing ? (
                  <textarea
                    value={editFormData.description}
                    onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none text-slate-700"
                    placeholder="Add a description for this activity..."
                    rows={4}
                  />
                ) : (
                  <div className="p-3 bg-slate-50 rounded-lg min-h-[60px]">
                    {selectedActivity.description ? (
                      <p className="text-slate-700 leading-relaxed">{selectedActivity.description}</p>
                    ) : (
                      <p className="text-slate-400 italic">No description provided</p>
                    )}
                  </div>
                )}
              </div>

              {/* Activity Type */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Activity Type</label>
                {isEditing ? (
                  <div className="flex gap-6">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="radio" 
                        checked={editFormData.isTimeTracked} 
                        onChange={() => setEditFormData({ ...editFormData, isTimeTracked: true })}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700">Time Tracked</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="radio" 
                        checked={!editFormData.isTimeTracked} 
                        onChange={() => setEditFormData({ ...editFormData, isTimeTracked: false })}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-slate-700">Checklist (Done/Not Done)</span>
                    </label>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      selectedActivity.isTimeTracked 
                        ? 'bg-blue-100 text-blue-700' 
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {selectedActivity.isTimeTracked ? '⏱️ Time Tracked' : '✓ Checklist'}
                    </span>
                  </div>
                )}
              </div>

              {/* Color */}
              {isEditing && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Color</label>
                  <div className="flex gap-3 items-center">
                    <input 
                      type="color" 
                      value={editFormData.color}
                      onChange={(e) => setEditFormData({ ...editFormData, color: e.target.value })}
                      className="w-12 h-12 p-1 rounded-lg border border-slate-300 cursor-pointer"
                    />
                    <span className="text-slate-500 text-sm font-mono">{editFormData.color}</span>
                  </div>
                </div>
              )}

              {/* Tags */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Tags</label>
                {isEditing ? (
                  <TagSelector
                    ref={tagSelectorRef}
                    availableTags={availableTags}
                    selectedTagIds={editSelectedTagIds}
                    onSelectionChange={setEditSelectedTagIds}
                    isEditing={isEditing}
                  />
                ) : (
                  <div className="p-3 bg-slate-50 rounded-lg">
                    {selectedActivity.tags && selectedActivity.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {selectedActivity.tags.map(at => (
                          <span
                            key={at.tag.id}
                            className="px-3 py-1 rounded-full text-sm font-medium text-white"
                            style={{ backgroundColor: at.tag.color }}
                          >
                            {at.tag.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-slate-400 italic">No tags assigned</p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {todaysPlan && (
              <div className="border-t pt-6">
                <h2 className="text-lg font-semibold mb-4">Today's Plan</h2>
                <div className="flex items-center gap-4">
                  <label className="text-sm font-medium text-slate-700">Expected Minutes:</label>
                  <input
                    type="number"
                    value={expectedMinutes}
                    onChange={e => setExpectedMinutes(e.target.value)}
                    className="w-20 border border-slate-300 rounded-lg px-3 py-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <button
                    onClick={saveExpectedMinutes}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1 rounded-lg text-sm"
                  >
                    Save
                  </button>
                </div>
                <p className="text-sm text-slate-500 mt-2">
                  Current progress: {todaysPlan.timeEntries.reduce((acc: number, e: any) => acc + e.durationMin, 0)} / {todaysPlan.expectedMinutes} minutes
                </p>
              </div>
            )}

            {!todaysPlan && (
              <div className="border-t pt-6">
                <p className="text-slate-500">No plan for today. Add this activity to your daily plan from the Dashboard.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        // Activities Grid View
        <>
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Activity Library</h1>
              <p className="text-slate-500 mt-1">Manage your reusable activities and categories.</p>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => {
                  setFormData({ name: '', description: '', color: '#3b82f6', isTimeTracked: true })
                  setSelectedTagIds([])
                  setEditingId(null)
                  setIsModalOpen(true)
                }}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition-colors"
              >
                <Plus size={20} />
                New Activity
              </button>
              <button 
                onClick={() => {
                  setTagForm({ name: '', color: '#3b82f6' })
                  setEditingTagId(null)
                  setShowTagModal(true)
                }}
                className="bg-slate-600 hover:bg-slate-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition-colors"
              >
                <ListTodo size={20} />
                Manage Tags
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {isLoading ? (
              // Loading state
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between animate-pulse">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-4 h-4 rounded-full bg-slate-200"></div>
                    <div className="flex-1">
                      <div className="h-5 bg-slate-200 rounded mb-2"></div>
                      <div className="h-3 bg-slate-200 rounded w-24"></div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-slate-100">
                    <div className="w-8 h-8 bg-slate-200 rounded"></div>
                    <div className="w-8 h-8 bg-slate-200 rounded"></div>
                  </div>
                </div>
              ))
            ) : activities.length > 0 ? (
              activities.map(act => (
                <div 
                  key={act.id} 
                  className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => selectActivity(act)}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div 
                      className="w-4 h-4 rounded-full flex-shrink-0" 
                      style={{ backgroundColor: act.color }} 
                    />
                    <div className="flex-1 min-w-0">
                      <span className="font-semibold text-lg text-slate-800 truncate block">{act.name}</span>
                      <span className="text-xs text-slate-500 font-medium">
                        {act.isTimeTracked ? '⏱️ Time Tracked' : '✓ Checklist'}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-slate-100">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation()
                        openEdit(act)
                      }}
                      className="text-slate-400 hover:text-blue-600 transition-colors p-2"
                      title="Edit Activity"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDelete(act.id)
                      }}
                      className="text-slate-400 hover:text-red-600 transition-colors p-2"
                      title="Delete Activity"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl p-12 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-400">
                  <ListTodo size={32} />
                </div>
                <h3 className="text-xl font-semibold text-slate-700 mb-2">No activities yet</h3>
                <p className="text-slate-500 max-w-sm mb-6">Create your first activity to start building your daily time management plan.</p>
                <button 
                  onClick={() => setIsModalOpen(true)}
                  className="text-blue-600 font-medium hover:text-blue-700"
                >
                  + Create an activity
                </button>
              </div>
            )}
          </div>

          <GlobalStatsCharts />
        </>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <h2 className="text-2xl font-bold mb-6 text-slate-900">
              {editingId ? 'Edit Activity' : 'New Activity'}
            </h2>
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Activity Name</label>
                <input 
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  placeholder="e.g. Deep Work, Reading, Workout"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Description (Optional)</label>
                <textarea 
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
                  placeholder="Brief description of this activity..."
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Color</label>
                <div className="flex gap-3 items-center">
                  <input 
                    type="color" 
                    value={formData.color}
                    onChange={e => setFormData({ ...formData, color: e.target.value })}
                    className="w-12 h-12 p-1 rounded-lg border border-slate-300 cursor-pointer"
                  />
                  <span className="text-slate-500 text-sm font-mono">{formData.color}</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Tags</label>
                <TagSelector
                  availableTags={availableTags}
                  selectedTagIds={selectedTagIds}
                  onSelectionChange={setSelectedTagIds}
                  isEditing={false}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Activity Type</label>
                <div className="flex gap-4 items-center">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="radio" 
                      checked={formData.isTimeTracked} 
                      onChange={() => setFormData({ ...formData, isTimeTracked: true })}
                      className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-slate-700">Time Tracked</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="radio" 
                      checked={!formData.isTimeTracked} 
                      onChange={() => setFormData({ ...formData, isTimeTracked: false })}
                      className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm text-slate-700">Checklist (Done/Not Done)</span>
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-8">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                >
                  {editingId ? 'Save Changes' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showTagModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-2xl p-6 shadow-xl max-h-[80vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-6 text-slate-900">
              {editingTagId ? 'Edit Tag' : 'Manage Tags'}
            </h2>
            
            <div className="mb-6 p-4 bg-slate-50 rounded-lg">
              <h3 className="text-lg font-semibold mb-4">Create New Tag</h3>
              <div className="flex gap-4 items-end">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tag Name</label>
                  <input 
                    type="text" 
                    value={tagForm.name}
                    onChange={e => setTagForm({ ...tagForm, name: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                    placeholder="e.g. Work, Personal, Health"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Color</label>
                  <input 
                    type="color" 
                    value={tagForm.color}
                    onChange={e => setTagForm({ ...tagForm, color: e.target.value })}
                    className="w-12 h-12 p-1 rounded-lg border border-slate-300 cursor-pointer"
                  />
                </div>
                <button 
                  onClick={editingTagId ? handleEditTag : handleCreateTag}
                  disabled={!tagForm.name.trim()}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                >
                  {editingTagId ? 'Update' : 'Create'}
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">Existing Tags</h3>
              {availableTags.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {availableTags.map(tag => (
                    <div key={tag.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-4 h-4 rounded-full" 
                          style={{ backgroundColor: tag.color }} 
                        />
                        <span className="font-medium text-slate-800">{tag.name}</span>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => openEditTagModal(tag)}
                          className="text-slate-400 hover:text-blue-600 transition-colors p-1"
                          title="Edit Tag"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => handleDeleteTag(tag.id)}
                          className="text-slate-400 hover:text-red-600 transition-colors p-1"
                          title="Delete Tag"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 text-center py-8">No tags created yet. Create your first tag above.</p>
              )}
            </div>

            <div className="flex justify-end mt-6">
              <button 
                onClick={() => {
                  setShowTagModal(false)
                  setTagForm({ name: '', color: '#3b82f6' })
                  setEditingTagId(null)
                }}
                className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
