'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { createDailyPlan } from '@/app/actions'
import { DEFAULT_MINUTES } from '@/lib/constants'

type AddPlanModalProps = {
  availableActivities: any[]
}

export function AddPlanModal({ availableActivities }: AddPlanModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedActivities, setSelectedActivities] = useState<{[key: string]: number}>({})

  const toggleActivity = (id: string) => {
    setSelectedActivities(prev => {
      const next = { ...prev }
      if (next[id] !== undefined) {
        delete next[id]
      } else {
        const act = availableActivities.find(a => a.id === id)
        next[id] = act?.isTimeTracked ? DEFAULT_MINUTES : 0 // default expected minutes
      }
      return next
    })
  }

  const updateMinutes = (id: string, minutes: number) => {
    setSelectedActivities(prev => ({ ...prev, [id]: minutes }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const ids = Object.keys(selectedActivities)
    const minutes = Object.values(selectedActivities)
    
    if (ids.length > 0) {
      await createDailyPlan(ids, minutes)
      setIsOpen(false)
      setSelectedActivities({})
    }
  }

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition-colors"
      >
        <Plus size={20} />
        Add to Today
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Add Activities</h2>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="space-y-3 overflow-y-auto pr-2 mb-6">
                {availableActivities.map(act => {
                  const isSelected = selectedActivities[act.id] !== undefined
                  return (
                    <div 
                      key={act.id} 
                      className={`flex items-center justify-between p-3 rounded-xl border-2 transition-all ${
                        isSelected ? 'border-blue-500 bg-blue-50/30' : 'border-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <label className="flex items-center gap-3 cursor-pointer flex-1">
                        <input 
                          type="checkbox" 
                          checked={isSelected}
                          onChange={() => toggleActivity(act.id)}
                          className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                        />
                        <div 
                          className="w-4 h-4 rounded-full flex-shrink-0" 
                          style={{ backgroundColor: act.color }} 
                        />
                        <span className="font-medium text-slate-800 truncate">{act.name}</span>
                      </label>

                      {isSelected && act.isTimeTracked && (
                        <div className="flex items-center gap-2 pl-2">
                          <input 
                            type="number"
                            min="1"
                            value={selectedActivities[act.id]}
                            onChange={(e) => updateMinutes(act.id, parseInt(e.target.value) || 0)}
                            className="w-16 border border-slate-300 rounded-lg px-2 py-1 outline-none focus:border-blue-500 text-right text-sm"
                          />
                          <span className="text-slate-500 text-sm">min</span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 mt-auto">
                <button 
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={Object.keys(selectedActivities).length === 0}
                  className="bg-blue-600 disabled:bg-blue-300 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
                >
                  Add Selection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}