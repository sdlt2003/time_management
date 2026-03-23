import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function GET() {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: { createdAt: 'desc' }
    })
    return NextResponse.json(tags)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch tags' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, color } = body

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    const tag = await prisma.tag.create({
      data: { 
        name, 
        color: color || '#3b82f6'
      }
    })

    revalidatePath('/')
    return NextResponse.json(tag, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'A tag with this name already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Failed to create tag' }, { status: 500 })
  }
}