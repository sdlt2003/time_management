'use client'

import { useState, useEffect } from 'react'
import { Plus, Edit2, Trash2, ListTodo } from 'lucide-react'
import GlobalStatsCharts from '@/components/GlobalStatsCharts'

type Activity = {
  id: string
  name: string
  color: string
  icon: string | null
  isTimeTracked: boolean
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  
  const [formData, setFormData] = useState({ name: '', color: '#3b82f6', isTimeTracked: true })

  useEffect(() => {
    fetchActivities()
  }, [])

  const fetchActivities = async () => {
    const res = await fetch('/api/activities')
    if (res.ok) {
      const data = await res.json()
      setActivities(data)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (editingId) {
      await fetch(`/api/activities/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
    } else {
      await fetch('/api/activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })
    }

    setFormData({ name: '', color: '#3b82f6', isTimeTracked: true })
    setEditingId(null)
    setIsModalOpen(false)
    fetchActivities()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this activity?')) {
      await fetch(`/api/activities/${id}`, { method: 'DELETE' })
      fetchActivities()
    }
  }

  const openEdit = (act: Activity) => {
    setFormData({ name: act.name, color: act.color, isTimeTracked: act.isTimeTracked })
    setEditingId(act.id)
    setIsModalOpen(true)
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Activity Library</h1>
          <p className="text-slate-500 mt-1">Manage your reusable activities and categories.</p>
        </div>
        <button 
          onClick={() => {
            setFormData({ name: '', color: '#3b82f6', isTimeTracked: true })
            setEditingId(null)
            setIsModalOpen(true)
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition-colors"
        >
          <Plus size={20} />
          New Activity
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {activities.map(act => (
          <div key={act.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between">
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
                onClick={() => openEdit(act)}
                className="text-slate-400 hover:text-blue-600 transition-colors p-2"
                title="Edit Activity"
              >
                <Edit2 size={18} />
              </button>
              <button 
                onClick={() => handleDelete(act.id)}
                className="text-slate-400 hover:text-red-600 transition-colors p-2"
                title="Delete Activity"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
        {activities.length === 0 && (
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

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <h2 className="text-2xl font-bold mb-6 text-slate-900">
              {editingId ? 'Edit Activity' : 'New Activity'}
            </h2>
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
    </div>
  )
}
