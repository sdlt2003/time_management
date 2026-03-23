import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function GET() {
  try {
    const activities = await prisma.activity.findMany({
      where: { isArchived: false },
      include: {
        tags: {
          include: {
            tag: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json(activities)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch activities' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, description, color, icon, isTimeTracked, tagIds } = body

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    // Check if an archived activity with this name exists
    const existingArchived = await prisma.activity.findFirst({
      where: { name, isArchived: true }
    })

    if (existingArchived) {
      // Unarchive the existing activity and update its properties
      const activity = await prisma.activity.update({
        where: { id: existingArchived.id },
        data: { 
          isArchived: false,
          description: description !== undefined ? description : existingArchived.description,
          color: color || existingArchived.color,
          icon: icon !== undefined ? icon : existingArchived.icon,
          isTimeTracked: isTimeTracked !== undefined ? isTimeTracked : existingArchived.isTimeTracked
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
      return NextResponse.json(activity, { status: 200 })
    }

    // Create new activity
    const activity = await prisma.activity.create({
      data: { 
        name, 
        description,
        color, 
        icon, 
        isTimeTracked: isTimeTracked ?? true,
        tags: tagIds ? {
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
    return NextResponse.json(activity, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'An activity with this name already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Failed to create activity' }, { status: 500 })
  }
}
