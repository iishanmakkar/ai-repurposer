'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import CreditsDisplay from '@/components/CreditsDisplay'
import UsageChart from '@/components/UsageChart'
import VideoUpload from '@/components/VideoUpload'
import VideosList from '@/components/VideosList'
import BatchUpload from '@/components/BatchUpload'
import BatchesList from '@/components/BatchesList'

function DashboardContent() {
  const [refreshKey, setRefreshKey] = useState(0)
  const searchParams = useSearchParams()

  const paymentSuccess = searchParams.get('payment') === 'success'

  function handleUploadComplete() {
    // Refresh credits, videos, and batches
    setRefreshKey((prev) => prev + 1)
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Payment Success Banner */}
      {paymentSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
          <h2 className="text-2xl font-bold text-green-800 mb-2">
            Payment Successful!
          </h2>
          <p className="text-green-700">
            Your plan has been activated. Start creating viral content now!
          </p>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-2">
          Welcome to Your Dashboard
        </h1>
        <p className="text-gray-600">
          Turn your long videos into viral shorts in minutes
        </p>
      </div>

      {/* Credits */}
      <CreditsDisplay key={refreshKey} />

      {/* Usage Chart */}
      <UsageChart key={refreshKey} />

      {/* Single Video Upload */}
      <VideoUpload onUploadComplete={handleUploadComplete} />

      {/* Batch Upload */}
      <BatchUpload onComplete={handleUploadComplete} />

      {/* Videos */}
      <VideosList key={refreshKey} />

      {/* Batches */}
      <BatchesList key={refreshKey} />
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-xl">Loading...</div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  )
}
