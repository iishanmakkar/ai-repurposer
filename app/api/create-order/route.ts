import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { createRazorpayOrder } from '@/lib/razorpay'
import { getPlanById } from '@/lib/pricing'
import { ratelimit } from '@/lib/ratelimit'

export async function POST(request: NextRequest) {
  try {
    // ---------------------------------
    // AUTH
    // ---------------------------------
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // ---------------------------------
    // RATE LIMIT
    // ---------------------------------
    const { success: rateLimitOk } = await ratelimit.limit(user.id)
    if (!rateLimitOk) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      )
    }

    const { planId } = await request.json()

    // ---------------------------------
    // SERVER-SIDE PRICE LOOKUP (never trust client amount)
    // ---------------------------------
    const plan = getPlanById(planId)
    if (!plan) {
      return NextResponse.json(
        { error: 'Invalid plan selected' },
        { status: 400 }
      )
    }

    const receipt = `order_${user.id}_${Date.now()}`
    const order = await createRazorpayOrder(plan.price, receipt)

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    })
  } catch (error: unknown) {
    console.error('Create order error:', error)
    return NextResponse.json(
      { error: 'Failed to create order. Please try again.' },
      { status: 500 }
    )
  }
}
