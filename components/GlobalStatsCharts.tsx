'use client'

import React, { useEffect, useState } from 'react'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { getGlobalStats } from '@/app/actions'

type StatData = {
  name: string
  value: number
  color: string
}

export default function GlobalStatsCharts() {
  const [timeData, setTimeData] = useState<StatData[]>([])
  const [checkData, setCheckData] = useState<StatData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getGlobalStats().then((data) => {
      setTimeData(data.timeData)
      setCheckData(data.checkData)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return <div className="text-center text-slate-500 my-8">Loading global stats...</div>
  }

  if (timeData.length === 0 && checkData.length === 0) {
    return <div className="text-center text-slate-500 my-8">No stats available yet.</div>
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12 mb-8">
      {/* Time-Tracked Activities Pie Chart */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[400px]">
        <h3 className="text-lg font-bold text-slate-800 mb-4 text-center">Global Hours Spent</h3>
        {timeData.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-slate-400">No time recorded.</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={timeData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
                // label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {timeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value: any) => [`${value} hrs`, 'Total']} 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend verticalAlign="bottom" height={36} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Checklist Activities Pie Chart */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col h-[400px]">
        <h3 className="text-lg font-bold text-slate-800 mb-4 text-center">Global Completions</h3>
        {checkData.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-slate-400">No completions recorded.</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={checkData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={100}
                fill="#10b981"
                dataKey="value"
              >
                {checkData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value: any) => [`${value} times`, 'Completed']} 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend verticalAlign="bottom" height={36} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
