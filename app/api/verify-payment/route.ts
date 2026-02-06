import { NextRequest, NextResponse } from 'next/server'
import { verifyRazorpaySignature } from '@/lib/razorpay'
import { createServerSupabaseClient } from '@/lib/supabase-server'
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
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // ---------------------------------
    // RATE LIMIT
    // ---------------------------------
    const { success: rateLimitOk } = await ratelimit.limit(user.id)
    if (!rateLimitOk) {
      return NextResponse.json(
        { success: false, error: 'Rate limit exceeded' },
        { status: 429 }
      )
    }

    const { orderId, paymentId, signature, planId } = await request.json()

    // ---------------------------------
    // INPUT VALIDATION
    // ---------------------------------
    if (!orderId || !paymentId || !signature || !planId) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // ---------------------------------
    // VERIFY RAZORPAY SIGNATURE
    // ---------------------------------
    const isValid = verifyRazorpaySignature(orderId, paymentId, signature)

    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid payment signature' },
        { status: 400 }
      )
    }

    // ---------------------------------
    // LOOK UP PLAN SERVER-SIDE
    // ---------------------------------
    const plan = getPlanById(planId)
    if (!plan) {
      return NextResponse.json(
        { success: false, error: 'Invalid plan' },
        { status: 400 }
      )
    }

    // ---------------------------------
    // UPDATE USER CREDITS
    // ---------------------------------
    const { error: upsertError } = await supabase
      .from('user_credits')
      .upsert(
        {
          user_id: user.id,
          plan: plan.id,
          videos_remaining: plan.videos,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )

    if (upsertError) {
      console.error('Failed to update user credits:', upsertError)
      return NextResponse.json(
        { success: false, error: 'Failed to activate plan. Please contact support.' },
        { status: 500 }
      )
    }

    // ---------------------------------
    // RECORD PAYMENT
    // ---------------------------------
    await supabase.from('payments').insert({
      user_id: user.id,
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      plan_id: plan.id,
      amount: plan.price,
      status: 'completed',
    })

    return NextResponse.json({
      success: true,
      message: 'Payment verified and plan activated',
    })
  } catch (error: unknown) {
    console.error('Verify payment error:', error)
    return NextResponse.json(
      { success: false, error: 'Payment verification failed. Please contact support.' },
      { status: 500 }
    )
  }
}
