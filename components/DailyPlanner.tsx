'use client'

import { useState } from 'react'
import { createDailyPlan } from '@/app/actions'

type DailyPlannerProps = {
  activities: any[]
}

export function DailyPlanner({ activities }: DailyPlannerProps) {
  const [selectedActivities, setSelectedActivities] = useState<{[key: string]: number}>({})

  const toggleActivity = (id: string) => {
    setSelectedActivities(prev => {
      const next = { ...prev }
      if (next[id] !== undefined) {
        delete next[id]
      } else {
        const act = activities.find(a => a.id === id)
        next[id] = act?.isTimeTracked ? 60 : 0 // default expected minutes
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
    }
  }

  if (activities.length === 0) {
    return (
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 text-center max-w-lg mx-auto mt-12">
        <h2 className="text-2xl font-bold mb-4 text-slate-800">Welcome to a New Day!</h2>
        <p className="text-slate-600 mb-6">Before you plan your day, you need to create some activities in your library.</p>
        <a href="/activities" className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors inline-block">
          Go to Activity Library
        </a>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 mt-8">
        <h2 className="text-2xl font-bold mb-2 text-slate-900 border-b pb-4">Plan Your Day</h2>
        <p className="text-slate-500 mb-6">Select the activities you want to work on today and set your goals.</p>

        <form onSubmit={handleSubmit}>
          <div className="space-y-3 mb-8">
            {activities.map(act => {
              const isSelected = selectedActivities[act.id] !== undefined
              return (
                <div 
                  key={act.id} 
                  className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${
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
                      className="w-4 h-4 rounded-full" 
                      style={{ backgroundColor: act.color }} 
                    />
                    <span className="font-medium text-slate-800">{act.name}</span>
                  </label>

                  {isSelected && act.isTimeTracked && (
                    <div className="flex items-center gap-2">
                      <input 
                        type="number"
                        min="1"
                        value={selectedActivities[act.id]}
                        onChange={(e) => updateMinutes(act.id, parseInt(e.target.value) || 0)}
                        className="w-20 border border-slate-300 rounded-lg px-3 py-1.5 outline-none focus:border-blue-500 text-right"
                      />
                      <span className="text-slate-500 text-sm">mins</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="flex justify-end">
            <button 
              type="submit"
              disabled={Object.keys(selectedActivities).length === 0}
              className="bg-blue-600 disabled:bg-blue-300 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-medium transition-colors w-full sm:w-auto"
            >
              Start My Day
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
