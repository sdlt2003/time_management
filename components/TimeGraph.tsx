'use client'

import React, { useMemo } from 'react'

export type TimeEntryType = {
  id: string
  startTime: Date
  endTime: Date | null
  activityName: string
  color: string
}

interface TimeGraphProps {
  entries: TimeEntryType[]
}

const HOURS = Array.from({ length: 24 }, (_, i) => i)

type Block = {
  id: string
  startMin: number
  endMin: number
  color: string
  activityName: string
}

export default function TimeGraph({ entries }: TimeGraphProps) {
  const blocksByHour = useMemo(() => {
    const hoursData: Record<number, Block[]> = {}
    HOURS.forEach(h => hoursData[h] = [])

    const now = new Date()

    entries.forEach((entry) => {
      const start = new Date(entry.startTime)
      const end = entry.endTime ? new Date(entry.endTime) : now

      if (end < start) return

      let currentTick = new Date(start)
      while (currentTick < end) {
        const h = currentTick.getHours()
        const nextHour = new Date(currentTick)
        nextHour.setHours(h + 1, 0, 0, 0)

        // The chunk's end time is either the end of this hour, or the end of the activity
        let chunkEnd = nextHour < end ? nextHour : end
        
        let startMin = currentTick.getMinutes() + currentTick.getSeconds() / 60
        let endMin = chunkEnd.getMinutes() + chunkEnd.getSeconds() / 60
        // if chunkEnd is exactly on the hour, its minutes is 0, but for our block it should be 60
        if (chunkEnd.getTime() === nextHour.getTime()) {
           endMin = 60
        }

        hoursData[h].push({
          id: `${entry.id}-${h}`,
          startMin,
          endMin,
          color: entry.color,
          activityName: entry.activityName
        })

        currentTick = nextHour
      }
    })

    const finalHoursData: Record<number, Block[]> = {}
    HOURS.forEach(h => {
      const sorted = hoursData[h].sort((a, b) => a.startMin - b.startMin)
      const merged: Block[] = []
      for (const block of sorted) {
        if (merged.length === 0) {
          merged.push(block)
          continue
        }
        const last = merged[merged.length - 1]
        // If they are the same activity and space between them is less than 2 minutes, merge them visually
        if (last.activityName === block.activityName && (block.startMin - last.endMin) < 2) {
          last.endMin = Math.max(last.endMin, block.endMin)
        } else {
          merged.push(block)
        }
      }
      finalHoursData[h] = merged
    })

    return finalHoursData
  }, [entries])

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 w-full h-[400px] mb-8 flex flex-col">
      <h2 className="text-xl font-bold text-slate-800 mb-4">Hourly Time Distribution</h2>
      <div className="flex-1 min-h-0 flex mt-2 w-full overflow-hidden">
        {/* Y Axis */}
        <div className="flex flex-col justify-between items-end pr-3 pb-6 text-xs text-slate-500 font-medium h-full w-12 border-r border-slate-200 bg-white z-20 shrink-0">
          <span>60m</span>
          <span>50m</span>
          <span>40m</span>
          <span>30m</span>
          <span>20m</span>
          <span>10m</span>
          <span>0m</span>
        </div>

        {/* Graph Area Container - scrollable horizontally on mobile */}
        <div className="flex-1 relative h-full overflow-x-auto overflow-y-hidden">
          <div className="relative h-full w-full min-w-[600px]">
            {/* Horizontal Grid lines */}
            <div className="absolute inset-0 flex flex-col justify-between pb-6 pointer-events-none z-0">
              {[60, 50, 40, 30, 20, 10, 0].map(m => (
                <div key={m} className={`w-full border-b ${m === 0 ? 'border-slate-300' : 'border-slate-100'} h-0`} />
              ))}
            </div>

            <div className="absolute inset-0 pb-6 flex z-10 w-full">
              {HOURS.map(h => (
                <div key={h} className="flex-1 relative border-r border-slate-50/50 group h-full">
                  {/* Render blocks */}
                  {blocksByHour[h].map(block => {
                    // bottom is 0-based from the bottom
                    const bottom = (block.startMin / 60) * 100
                    const height = ((block.endMin - block.startMin) / 60) * 100
                    return (
                      <div
                        key={block.id}
                        className="absolute w-full px-[1px] transition-all hover:z-20 min-h-[4px]"
                        style={{
                          bottom: `${bottom}%`,
                          height: `${height}%`,
                        }}
                        title={`${block.activityName}: ${Math.floor(block.startMin)}m - ${Math.ceil(block.endMin)}m`}
                      >
                         <div 
                           className="w-full h-full rounded-sm opacity-80 hover:opacity-100 border border-black/10 transition-opacity"
                           style={{ backgroundColor: block.color }}
                         />
                      </div>
                    )
                  })}
                  
                  {/* Hover overlay hint */}
                  <div className="absolute inset-0 bg-slate-100 opacity-0 group-hover:opacity-20 pointer-events-none transition-opacity" />
                </div>
              ))}
            </div>

            {/* X Axis */}
            <div className="absolute bottom-0 left-0 right-0 h-6 flex z-10 w-full">
              {HOURS.map(h => (
                <div key={h} className="flex-1 text-center text-xs text-slate-500 pt-1 font-medium">
                  {h}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
