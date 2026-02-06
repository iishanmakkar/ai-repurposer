export interface PricingPlan {
  id: string
  name: string
  price: number
  videos: number
  features: string[]
  popular?: boolean
}

export const pricingPlans: PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 499,
    videos: 10,
    features: [
      '10 videos per month',
      'AI viral clip detection',
      'Auto-generated captions',
      'Social media posts',
      'Full transcripts',
      'Email support'
    ]
  },
  {
    id: 'creator',
    name: 'Creator',
    price: 999,
    videos: 30,
    popular: true,
    features: [
      '30 videos per month',
      'Everything in Starter',
      'Priority processing',
      'Advanced AI analysis',
      'Custom branding',
      'Priority support'
    ]
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 1999,
    videos: 100,
    features: [
      '100 videos per month',
      'Everything in Creator',
      'Unlimited team members',
      'API access',
      'White-label option',
      'Dedicated support'
    ]
  }
]

export function getPlanById(planId: string) {
  return pricingPlans.find(p => p.id === planId)
}