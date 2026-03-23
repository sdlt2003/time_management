import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json()
    const { expectedMinutes } = body

    const dailyPlan = await prisma.dailyPlan.update({
      where: { id },
      data: { expectedMinutes }
    })

    revalidatePath('/')
    return NextResponse.json(dailyPlan)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update daily plan' }, { status: 500 })
  }
}