'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { getPlanById } from '@/lib/pricing'

declare global {
  interface Window {
    Razorpay: any
  }
}

function CheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const planId = searchParams.get('plan')

  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState<any>(null)
  const plan = planId ? getPlanById(planId) : null

  useEffect(() => {
    checkAuth()
    loadRazorpayScript()
  }, [])

  async function checkAuth() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/auth')
    } else {
      setUser(user)
    }
  }

  function loadRazorpayScript() {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    document.body.appendChild(script)
  }

  async function handlePayment() {
    if (!plan || !user) return

    setLoading(true)

    try {
      // Create order on backend
      const response = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: plan.id,
          amount: plan.price
        })
      })

      const { orderId, amount } = await response.json()

      // Open Razorpay checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: amount,
        currency: 'INR',
        name: 'AI Content Repurpose',
        description: `${plan.name} Plan`,
        order_id: orderId,
        prefill: {
          email: user.email,
        },
        theme: {
          color: '#9333ea' // Purple
        },
        handler: async function (response: any) {
          // Verify payment
          const verifyResponse = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              planId: plan.id,
            })
          })

          const result = await verifyResponse.json()

          if (result.success) {
            router.push('/dashboard?payment=success')
          } else {
            alert('Payment verification failed')
          }
        },
        modal: {
          ondismiss: function() {
            setLoading(false)
          }
        }
      }

      const razorpay = new window.Razorpay(options)
      razorpay.open()

    } catch (error) {
      console.error('Payment error:', error)
      alert('Payment failed. Please try again.')
      setLoading(false)
    }
  }

  if (!plan) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl mb-4">Invalid plan selected</p>
          <button
            onClick={() => router.push('/pricing')}
            className="bg-purple-600 text-white px-6 py-2 rounded-lg"
          >
            Back to Pricing
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 py-16">
      <div className="container mx-auto px-4 max-w-2xl">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold mb-8">Complete Your Purchase</h1>

          {/* Plan Summary */}
          <div className="bg-gray-50 rounded-xl p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">{plan.name} Plan</h2>
            <div className="space-y-2 text-gray-700 mb-4">
              <p>✓ {plan.videos} videos per month</p>
              <p>✓ AI viral clip detection</p>
              <p>✓ Auto-generated captions</p>
              <p>✓ Social media posts</p>
              <p>✓ Full transcripts</p>
            </div>
            <div className="border-t pt-4">
              <div className="flex justify-between items-center text-2xl font-bold">
                <span>Total</span>
                <span>₹{plan.price}/month</span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Billed monthly • Cancel anytime
              </p>
            </div>
          </div>

          {/* Payment Button */}
          <button
            onClick={handlePayment}
            disabled={loading}
            className="w-full bg-purple-600 text-white py-4 rounded-lg font-semibold hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'Pay Now'}
          </button>

          <p className="text-center text-sm text-gray-500 mt-4">
            🔒 Secure payment powered by Razorpay
          </p>
        </div>
      </div>
    </div>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-lg text-gray-500">Loading checkout...</p>
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  )
}