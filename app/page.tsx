import prisma from '@/lib/prisma'
import { DailyPlanner } from '@/components/DailyPlanner'
import { TimerCard } from '@/components/TimerCard'
import { AddPlanModal } from '@/components/AddPlanModal'
import TimeGraph from '@/components/TimeGraph'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Fetch today's plans
  const dailyPlans = await prisma.dailyPlan.findMany({
    where: { 
      date: today 
    },
    include: {
      activity: {
        include: {
          tags: {
            include: {
              tag: true
            }
          }
        }
      },
      timeEntries: true
    },
    orderBy: {
      createdAt: 'asc'
    }
  })

  // If no plans for today, fetch all available activities and prompt the user to plan
  if (dailyPlans.length === 0) {
    const activities = await prisma.activity.findMany({
      where: { isArchived: false },
      include: {
        tags: {
          include: {
            tag: true
          }
        }
      }
    })
    return <DailyPlanner activities={activities} />
  }

  // Calculate Insights
  let totalPlannedMinutes = 0
  let totalTrackedMinutes = 0

  const allActivities = await prisma.activity.findMany({
    where: { isArchived: false },
    include: {
      tags: {
        include: {
          tag: true
        }
      }
    }
  })
  const plannedActivityIds = new Set(dailyPlans.map(p => p.activityId))
  const availableActivities = allActivities.filter(a => !plannedActivityIds.has(a.id))

  const processedPlans = dailyPlans.map(plan => {
    totalPlannedMinutes += plan.expectedMinutes
    
    let trackedForPlan = 0
    const runningEntry = plan.timeEntries.find(e => e.endTime === null)
    const completedEntries = plan.timeEntries.filter(e => e.endTime !== null)
    
    trackedForPlan += completedEntries.reduce((acc, curr) => acc + (curr.durationMin || 0), 0)
    
    if (runningEntry) {
      const ms = Date.now() - new Date(runningEntry.startTime).getTime()
      trackedForPlan += Math.floor(ms / 60000)
    }

    totalTrackedMinutes += trackedForPlan

    return { ...plan, trackedForPlan }
  })

  const overalProgress = totalPlannedMinutes > 0
    ? Math.min(Math.round((totalTrackedMinutes / totalPlannedMinutes) * 100), 100)
    : 0

  // Flatten all parsed time entries for the graph
  const timeEntriesForGraph = dailyPlans.flatMap(plan => 
    plan.timeEntries.map(entry => ({
      id: entry.id,
      startTime: entry.startTime,
      endTime: entry.endTime,
      activityName: plan.activity.name,
      color: plan.activity.color
    }))
  )

  return (
    <div className="max-w-5xl mx-auto">
      <header className="mb-10 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Today&apos;s Progress</h1>
          <p className="text-slate-500">Track and manage your time efficiently.</p>
        </div>
        {availableActivities.length > 0 && (
          <AddPlanModal availableActivities={availableActivities} />
        )}
      </header>

      {/* Summary Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8 flex items-center justify-center sm:justify-start gap-8">
        <div className="flex gap-12 text-center sm:text-left overflow-hidden">
          <div>
            <div className="text-3xl font-bold text-slate-800 mb-1">
              {Math.floor(totalTrackedMinutes / 60)}h {totalTrackedMinutes % 60}m
            </div>
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tracked</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-slate-400 mb-1">
              {Math.floor(totalPlannedMinutes / 60)}h {totalPlannedMinutes % 60}m
            </div>
            <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">Planned</div>
          </div>
        </div>
      </div>

      <TimeGraph entries={timeEntriesForGraph} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {processedPlans.map(plan => (
          <TimerCard key={plan.id} plan={plan} />
        ))}
      </div>
    </div>
  )
}
