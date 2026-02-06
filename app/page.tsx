import Link from 'next/link'
import Footer from '@/components/Footer'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 flex flex-col">
      {/* Header / Nav */}
      <header className="container mx-auto px-4">
        <div className="flex justify-between items-center py-4">
          <h1 className="text-2xl font-bold">AI Repurpose</h1>
          <Link
            href="/pricing"
            className="text-purple-600 hover:text-purple-700 font-semibold"
          >
            Pricing
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow">
        {/* Hero Section */}
        <div className="container mx-auto px-4 pt-16 pb-16">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              Turn 1 Long Video into 10 Viral Shorts + Posts
            </h1>
            <p className="text-xl md:text-2xl text-gray-600 mb-4">
              In 5 Minutes. Powered by AI.
            </p>

            <div className="my-8">
              <Link
                href="/auth"
                className="inline-block bg-purple-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-purple-700 transform hover:scale-105 transition"
              >
                Try Your First Video FREE 🚀
              </Link>
              <p className="mt-4 text-sm text-gray-500">
                No credit card • See full results • Cancel anytime
              </p>
            </div>
          </div>

          {/* How It Works */}
          <div className="max-w-5xl mx-auto mt-20">
            <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
            <div className="grid md:grid-cols-4 gap-8">
              {[
                { emoji: '🎬', title: 'Upload Video', desc: 'Paste YouTube link or upload file' },
                { emoji: '🤖', title: 'AI Analyzes', desc: 'Finds 10 viral moments' },
                { emoji: '✨', title: 'Get Results', desc: 'Clips + captions + posts' },
                { emoji: '📱', title: 'Download & Post', desc: 'Share everywhere' },
              ].map((step, i) => (
                <div key={i} className="text-center">
                  <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
                    {step.emoji}
                  </div>
                  <h3 className="font-semibold mb-2">
                    {i + 1}. {step.title}
                  </h3>
                  <p className="text-gray-600 text-sm">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Features */}
          <div className="max-w-4xl mx-auto mt-20">
            <h2 className="text-3xl font-bold text-center mb-12">What You Get</h2>
            <div className="grid md:grid-cols-2 gap-6">
              {[
                '10 viral short clips with timestamps',
                'Captions with hooks for each clip',
                'Twitter thread from your video',
                'LinkedIn post ready to copy-paste',
                'Full transcript',
                'Viral moment detection',
              ].map((feature, i) => (
                <div key={i} className="flex items-start space-x-3">
                  <span className="text-green-500 text-xl">✓</span>
                  <span className="text-gray-700">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing */}
          <div className="max-w-5xl mx-auto mt-20">
            <h2 className="text-3xl font-bold text-center mb-12">Simple Pricing</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { name: 'Starter', price: '₹499', videos: '10 videos/month' },
                { name: 'Creator', price: '₹999', videos: '30 videos/month', popular: true },
                { name: 'Pro', price: '₹1,999', videos: '100 videos/month' },
              ].map((plan, i) => (
                <div
                  key={i}
                  className={`p-6 rounded-xl border-2 ${
                    plan.popular ? 'border-purple-500 shadow-lg' : 'border-gray-200'
                  }`}
                >
                  {plan.popular && (
                    <span className="bg-purple-500 text-white px-3 py-1 rounded-full text-sm">
                      Most Popular
                    </span>
                  )}
                  <h3 className="text-xl font-bold mt-4">{plan.name}</h3>
                  <p className="text-4xl font-bold my-4">
                    {plan.price}
                    <span className="text-lg text-gray-500">/mo</span>
                  </p>
                  <p className="text-gray-600 mb-6">{plan.videos}</p>
                  <Link
                    href="/auth"
                    className={`block text-center py-3 rounded-lg font-semibold ${
                      plan.popular
                        ? 'bg-purple-600 text-white hover:bg-purple-700'
                        : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                    }`}
                  >
                    Start Free
                  </Link>
                </div>
              ))}
            </div>
            <p className="text-center mt-8 text-gray-600">
              First video FREE • No credit card required
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  )
}
