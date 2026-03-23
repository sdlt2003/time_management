import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json()
    const { name, description, color, icon, isTimeTracked, tagIds } = body

    const activity = await prisma.activity.update({
      where: { id },
      data: { 
        name, 
        description,
        color, 
        icon, 
        isTimeTracked,
        tags: tagIds ? {
          deleteMany: {},
          create: tagIds.map((tagId: string) => ({ tagId }))
        } : undefined
      },
      include: {
        tags: {
          include: {
            tag: true
          }
        }
      }
    })

    revalidatePath('/')
    return NextResponse.json(activity)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update activity' }, { status: 500 })
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    
    // Soft delete
    await prisma.activity.update({
      where: { id },
      data: { isArchived: true }
    })

    revalidatePath('/')
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete activity' }, { status: 500 })
  }
}
