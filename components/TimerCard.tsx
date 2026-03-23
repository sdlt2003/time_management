'use client'

import { useState, useEffect } from 'react'
import { Play, Square, Plus, Check } from 'lucide-react'
import { startTimeEntry, stopTimeEntry, addManualTimeEntry, addHistoricalTimeEntry, togglePlanCompletion } from '@/app/actions'

type TimerCardProps = {
  plan: any // Define a better type or infer it
}

export function TimerCard({ plan }: TimerCardProps) {
  const [isManual, setIsManual] = useState(false)
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')

  // Calculate accumulated time from already finished entries
  const completedMinutes = plan.timeEntries
    .filter((e: any) => e.endTime !== null)
    .reduce((acc: number, e: any) => acc + e.durationMin, 0)

  const activeEntry = plan.timeEntries.find((e: any) => e.endTime === null)
  const isRunning = !!activeEntry

  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isRunning && activeEntry) {
      const start = new Date(activeEntry.startTime).getTime()
      interval = setInterval(() => {
        setElapsed(Math.floor((Date.now() - start) / 60000))
      }, 10000) // Update every 10 seconds to save renders
      // Initial calculation
      setElapsed(Math.floor((Date.now() - start) / 60000))
    } else {
      setElapsed(0)
    }
    return () => clearInterval(interval)
  }, [isRunning, activeEntry])

  const totalMinutes = completedMinutes + elapsed
  const progressPercent = plan.expectedMinutes > 0 
    ? Math.min((totalMinutes / plan.expectedMinutes) * 100, 100) 
    : 0

  const handleStart = async () => {
    await startTimeEntry(plan.id)
  }

  const handleStop = async () => {
    if (activeEntry) {
      await stopTimeEntry(activeEntry.id)
    }
  }

  const handleAddHistorical = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startTime || !endTime) return

    const now = new Date()
    const [startH, startM] = startTime.split(':')
    const [endH, endM] = endTime.split(':')
    
    // We assume the time added is for 'today'
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parseInt(startH), parseInt(startM))
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parseInt(endH), parseInt(endM))
    
    if (endDate > startDate) {
      await addHistoricalTimeEntry(plan.id, startDate.toISOString(), endDate.toISOString())
      setStartTime('')
      setEndTime('')
      setIsManual(false)
    }
  }

  const handleToggleCompletion = async () => {
    await togglePlanCompletion(plan.id, !plan.isCompleted)
  }

  if (!plan.activity.isTimeTracked) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div 
            className="w-4 h-4 rounded-full flex-shrink-0" 
            style={{ backgroundColor: plan.isCompleted ? '#10b981' : plan.activity.color }} 
          />
          <div>
            <h3 className={`font-semibold text-lg ${plan.isCompleted ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
              {plan.activity.name}
            </h3>
            <p className="text-sm text-slate-500">Checklist</p>
          </div>
        </div>
        
        <button 
          onClick={handleToggleCompletion}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
            plan.isCompleted 
              ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' 
              : 'bg-slate-50 text-slate-400 hover:bg-slate-200 hover:text-slate-600'
          }`}
          title={plan.isCompleted ? 'Mark as Undone' : 'Mark as Done'}
        >
          <Check size={20} className={plan.isCompleted ? 'opacity-100' : 'opacity-30'} />
        </button>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 overflow-hidden relative">
      {isRunning && (
        <div className="absolute top-0 left-0 w-full h-1">
          <div className="h-full bg-blue-500 animate-pulse"></div>
        </div>
      )}
      
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div 
            className="w-4 h-4 rounded-full flex-shrink-0" 
            style={{ backgroundColor: plan.activity.color }} 
          />
          <div>
            <h3 className="font-semibold text-lg text-slate-900">{plan.activity.name}</h3>
            {plan.activity.tags && plan.activity.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {plan.activity.tags.map((at: { tag: { id: string; name: string; color: string } }) => (
                  <span 
                    key={at.tag.id}
                    className="px-2 py-0.5 rounded text-xs font-medium text-white"
                    style={{ backgroundColor: at.tag.color }}
                  >
                    {at.tag.name}
                  </span>
                ))}
              </div>
            )}
            <p className="text-sm text-slate-500">
              {totalMinutes} / {plan.expectedMinutes} mins
            </p>
          </div>
        </div>
        
        {!isManual && (
          <div className="flex gap-2">
            {!isRunning ? (
              <button 
                onClick={handleStart}
                className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center hover:bg-blue-100 transition-colors"
                title="Start Timer"
              >
                <Play size={18} className="ml-1" />
              </button>
            ) : (
              <button 
                onClick={handleStop}
                className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-100 transition-colors animate-pulse"
                title="Stop Timer"
              >
                <Square size={18} fill="currentColor" />
              </button>
            )}
            {!isRunning && (
              <button 
                onClick={() => setIsManual(true)}
                className="w-10 h-10 rounded-full bg-slate-50 text-slate-500 flex items-center justify-center hover:bg-slate-100 transition-colors"
                title="Add Manual Time"
              >
                <Plus size={18} />
              </button>
            )}
          </div>
        )}
      </div>

      {isManual && (
        <div className="mb-4 border border-slate-200 p-3 rounded-lg bg-slate-50">
          <h4 className="text-xs font-semibold mb-2 text-slate-500 uppercase tracking-wider">Log Historical Time</h4>
          <form onSubmit={handleAddHistorical} className="flex flex-col gap-2">
            <div className="flex gap-2 items-center">
              <input
                type="time"
                required
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                className="flex-1 border border-slate-300 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-blue-500"
              />
              <span className="text-slate-400 text-sm">to</span>
              <input
                type="time"
                required
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                className="flex-1 border border-slate-300 rounded-lg px-2 py-1.5 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex gap-2 mt-1">
              <button
                type="submit"
                className="flex-1 bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsManual(false)}
                className="flex-1 bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-slate-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Progress Bar */}
      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
        <div 
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ 
            width: `${progressPercent}%`,
            backgroundColor: progressPercent >= 100 ? '#10b981' : plan.activity.color
          }}
        />
      </div>
    </div>
  )
}
