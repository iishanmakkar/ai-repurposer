export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-16">
      <div className="container mx-auto px-4 max-w-4xl">
        <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>
        
        <div className="bg-white rounded-xl shadow-lg p-8 prose prose-lg max-w-none">
          <p className="text-gray-600 mb-6">Last updated: {new Date().toLocaleDateString()}</p>

          <h2>1. Acceptance of Terms</h2>
          <p>
            By accessing and using AI Content Repurpose ("Service"), you accept and agree to be bound by the terms and provision of this agreement.
          </p>

          <h2>2. Use License</h2>
          <p>
            Permission is granted to temporarily use the Service for personal or commercial content creation purposes. This is the grant of a license, not a transfer of title.
          </p>

          <h2>3. User Accounts</h2>
          <p>
            When you create an account with us, you must provide information that is accurate, complete, and current at all times. Failure to do so constitutes a breach of the Terms.
          </p>

          <h2>4. Payment Terms</h2>
          <p>
            - Subscription fees are billed in advance on a monthly basis<br/>
            - All fees are non-refundable unless otherwise stated<br/>
            - You may cancel your subscription at any time<br/>
            - Upon cancellation, you'll retain access until the end of your billing period
          </p>

          <h2>5. Content Ownership</h2>
          <p>
            You retain all rights to the content you create using our Service. We claim no ownership over your content.
          </p>

          <h2>6. Fair Use Policy</h2>
          <p>
            - Only process videos you have rights to<br/>
            - Do not use the Service for illegal content<br/>
            - Do not abuse or attempt to exploit the Service<br/>
            - Respect usage limits based on your plan
          </p>

          <h2>7. Service Availability</h2>
          <p>
            We strive for 99.9% uptime but cannot guarantee uninterrupted service. We reserve the right to modify or discontinue the Service with notice.
          </p>

          <h2>8. Limitation of Liability</h2>
          <p>
            We shall not be liable for any indirect, incidental, special, consequential or punitive damages resulting from your use of the Service.
          </p>

          <h2>9. Changes to Terms</h2>
          <p>
            We reserve the right to modify these terms at any time. Changes will be effective immediately upon posting to the website.
          </p>

          <h2>10. Contact</h2>
          <p>
            Questions about the Terms should be sent to us at: support@yourapp.com
          </p>
        </div>
      </div>
    </div>
  )
}