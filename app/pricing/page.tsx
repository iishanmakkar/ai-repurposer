'use client'

import { pricingPlans } from '@/lib/pricing'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useState } from 'react'

export default function PricingPage() {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)

  async function handleSelectPlan(planId: string) {
    setLoading(planId)

    // Check if user is logged in
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      // Redirect to auth with plan in URL
      router.push(`/auth?plan=${planId}`)
      return
    }

    // Redirect to checkout
    router.push(`/checkout?plan=${planId}`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h1 className="text-5xl font-bold mb-4">
            Simple, Transparent Pricing
          </h1>
          <p className="text-xl text-gray-600">
            Try your first video free. Upgrade anytime.
          </p>
        </div>

        {/* Free Banner */}
        <div className="max-w-4xl mx-auto mb-12 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-2xl p-8 text-center">
          <h2 className="text-3xl font-bold mb-2">Start with 1 FREE Video</h2>
          <p className="text-lg mb-4">
            No credit card required • See full results • Cancel anytime
          </p>
          <button
            onClick={() => router.push('/auth')}
            className="bg-white text-green-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transform hover:scale-105 transition"
          >
            Get Started Free →
          </button>
        </div>

        {/* Pricing Cards */}
        <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-8">
          {pricingPlans.map((plan) => (
            <div
              key={plan.id}
              className={`bg-white rounded-2xl shadow-xl overflow-hidden ${
                plan.popular ? 'ring-4 ring-purple-500 transform scale-105' : ''
              }`}
            >
              {plan.popular && (
                <div className="bg-purple-500 text-white text-center py-2 font-semibold">
                  Most Popular
                </div>
              )}

              <div className="p-8">
                <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                <div className="mb-6">
                  <span className="text-5xl font-bold">₹{plan.price}</span>
                  <span className="text-gray-500">/month</span>
                </div>

                <div className="mb-6">
                  <p className="text-lg font-semibold text-gray-700">
                    {plan.videos} videos/month
                  </p>
                  <p className="text-sm text-gray-500">
                    ₹{Math.round(plan.price / plan.videos)} per video
                  </p>
                </div>

                <button
                  onClick={() => handleSelectPlan(plan.id)}
                  disabled={loading === plan.id}
                  className={`w-full py-3 rounded-lg font-semibold transition ${
                    plan.popular
                      ? 'bg-purple-600 text-white hover:bg-purple-700'
                      : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                  } disabled:opacity-50`}
                >
                  {loading === plan.id ? 'Loading...' : 'Select Plan'}
                </button>

                <div className="mt-8 space-y-3">
                  {plan.features.map((feature, i) => (
                    <div key={i} className="flex items-start space-x-3">
                      <span className="text-green-500 mt-1">✓</span>
                      <span className="text-sm text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div className="max-w-3xl mx-auto mt-20">
          <h2 className="text-3xl font-bold text-center mb-12">
            Frequently Asked Questions
          </h2>
          <div className="space-y-6">
            {[
              {
                q: 'Can I cancel anytime?',
                a: 'Yes! Cancel anytime from your dashboard. No questions asked.'
              },
              {
                q: 'What happens after my free video?',
                a: 'You can upgrade to any paid plan or stay on the free tier (no more videos until you upgrade).'
              },
              {
                q: 'Do unused videos roll over?',
                a: 'No, videos reset every month. But you can always upgrade to get more!'
              },
              {
                q: 'What payment methods do you accept?',
                a: 'We accept all major credit/debit cards, UPI, and net banking via Razorpay.'
              }
            ].map((faq, i) => (
              <div key={i} className="bg-white rounded-xl p-6 shadow">
                <h3 className="font-semibold mb-2">{faq.q}</h3>
                <p className="text-gray-600">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}