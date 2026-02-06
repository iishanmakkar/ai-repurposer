import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { GoogleAnalytics } from '@next/third-parties/google'
import './globals.css'
import ErrorBoundary from '@/components/ErrorBoundary'
import ToastProvider from '@/components/ToastProvider'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'AI Content Repurpose - Turn Videos into Viral Shorts | Auto Captions',
  description:
    'Transform long videos into 10 viral short clips with AI-powered captions, hooks, and social media posts. Save 10 hours of editing per video. First video free!',

  keywords: [
    'video editing',
    'AI video',
    'content repurpose',
    'viral shorts',
    'auto captions',
    'social media content',
    'YouTube shorts',
    'video clips',
  ],

  authors: [{ name: 'AI Content Repurpose' }],

  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon-16x16.png',
    apple: '/apple-touch-icon.png',
  },

  openGraph: {
    title: 'AI Content Repurpose - Turn Videos into Viral Shorts',
    description:
      'Transform long videos into 10 viral short clips with AI in 5 minutes',
    url: 'https://yourapp.com',
    siteName: 'AI Content Repurpose',
    images: [
      {
        url: 'https://yourapp.com/og-image.png',
        width: 1200,
        height: 630,
      },
    ],
    locale: 'en_US',
    type: 'website',
  },

  twitter: {
    card: 'summary_large_image',
    title: 'AI Content Repurpose - Turn Videos into Viral Shorts',
    description:
      'Transform long videos into 10 viral short clips with AI in 5 minutes',
    images: ['https://yourapp.com/twitter-image.png'],
  },

  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ErrorBoundary>
          {children}
          <ToastProvider />
        </ErrorBoundary>

        {/* Google Analytics */}
        {process.env.NEXT_PUBLIC_GA_ID && (
          <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
        )}
      </body>
    </html>
  )
}
