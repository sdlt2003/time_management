import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const activityId = searchParams.get('activityId')
  const dateStr = searchParams.get('date')

  if (!activityId || !dateStr) {
    return NextResponse.json({ error: 'activityId and date required' }, { status: 400 })
  }

  const date = new Date(dateStr)
  date.setHours(0, 0, 0, 0)

  const plans = await prisma.dailyPlan.findMany({
    where: {
      activityId,
      date
    },
    include: {
      timeEntries: true
    }
  })

  return NextResponse.json(plans)
}