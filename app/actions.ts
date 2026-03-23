'use server'

import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function createDailyPlan(activityIds: string[], expectedMinutes: number[]) {
  const today = new Date()
  today.setHours(0, 0, 0, 0) // normalized to midnight

  for (let i = 0; i < activityIds.length; i++) {
    await prisma.dailyPlan.create({
      data: {
        date: today,
        activityId: activityIds[i],
        expectedMinutes: expectedMinutes[i]
      }
    })
  }

  revalidatePath('/')
}

export async function startTimeEntry(dailyPlanId: string) {
  // Check if there's already a running entry for this plan to prevent duplicates
  const existingFn = await prisma.timeEntry.findFirst({
    where: { dailyPlanId, endTime: null }
  })
  if (existingFn) return existingFn;

  const entry = await prisma.timeEntry.create({
    data: {
      dailyPlanId,
      startTime: new Date()
    }
  })
  revalidatePath('/')
  return entry
}

export async function stopTimeEntry(timeEntryId: string) {
  const entry = await prisma.timeEntry.findUnique({ where: { id: timeEntryId } })
  if (!entry || entry.endTime) return

  const endTime = new Date()
  const durationMs = endTime.getTime() - entry.startTime.getTime()
  const durationMin = Math.round(durationMs / 60000)

  await prisma.timeEntry.update({
    where: { id: timeEntryId },
    data: {
      endTime,
      durationMin
    }
  })
  revalidatePath('/')
}

export async function addManualTimeEntry(dailyPlanId: string, minutes: number) {
  const now = new Date()
  const startTime = new Date(now.getTime() - minutes * 60000)

  await prisma.timeEntry.create({
    data: {
      dailyPlanId,
      startTime,
      endTime: now,
      durationMin: minutes,
      isManual: true
    }
  })
  revalidatePath('/')
}

export async function togglePlanCompletion(dailyPlanId: string, isCompleted: boolean) {
  await prisma.dailyPlan.update({
    where: { id: dailyPlanId },
    data: { isCompleted }
  })
  revalidatePath('/')
}



export async function getGlobalStats() {
  const activities = await prisma.activity.findMany({
    include: {
      dailyPlans: {
        include: {
          timeEntries: true
        }
      }
    }
  })

  const timeData = []
  const checkData = []

  for (const act of activities) {
    if (act.isTimeTracked) {
      let totalMinutes = 0
      for (const plan of act.dailyPlans) {
        for (const entry of plan.timeEntries) {
          totalMinutes += entry.durationMin || 0
        }
      }
      if (totalMinutes > 0) {
        timeData.push({
          name: act.name,
          value: Number((totalMinutes / 60).toFixed(2)),
          color: act.color
        })
      }
    } else {
      let completions = 0
      for (const plan of act.dailyPlans) {
        if (plan.isCompleted) completions += 1
      }
      if (completions > 0) {
        checkData.push({
          name: act.name,
          value: completions,
          color: act.color
        })
      }
    }
  }

  return { timeData, checkData }
}


export async function addHistoricalTimeEntry(dailyPlanId: string, startTimeIso: string, endTimeIso: string) {
  const startTime = new Date(startTimeIso)
  const endTime = new Date(endTimeIso)
  const durationMin = Math.round((endTime.getTime() - startTime.getTime()) / 60000)

  if (durationMin <= 0) return;

  await prisma.timeEntry.create({
    data: {
      dailyPlanId,
      startTime,
      endTime,
      durationMin,
      isManual: true
    }
  })
  revalidatePath('/')
}
