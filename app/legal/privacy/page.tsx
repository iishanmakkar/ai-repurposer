export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-16">
      <div className="container mx-auto px-4 max-w-4xl">
        <h1 className="text-4xl font-bold mb-8">Privacy Policy</h1>
        
        <div className="bg-white rounded-xl shadow-lg p-8 prose prose-lg max-w-none">
          <p className="text-gray-600 mb-6">Last updated: {new Date().toLocaleDateString()}</p>

          <h2>1. Information We Collect</h2>
          <p>
            We collect information you provide directly to us:
          </p>
          <ul>
            <li>Account information (email, password)</li>
            <li>Payment information (processed securely via Razorpay)</li>
            <li>Videos you upload for processing</li>
            <li>Usage data and analytics</li>
          </ul>

          <h2>2. How We Use Your Information</h2>
          <p>
            We use the information we collect to:
          </p>
          <ul>
            <li>Provide, maintain, and improve our Service</li>
            <li>Process your transactions</li>
            <li>Send you technical notices and support messages</li>
            <li>Respond to your comments and questions</li>
            <li>Analyze usage patterns to improve user experience</li>
          </ul>

          <h2>3. Data Storage and Security</h2>
          <p>
            - Your data is stored securely using Supabase (PostgreSQL)<br/>
            - We use industry-standard encryption (SSL/TLS)<br/>
            - Payment data is never stored on our servers (handled by Razorpay)<br/>
            - Videos are temporarily stored for processing and deleted after completion
          </p>

          <h2>4. Data Retention</h2>
          <p>
            - Account data: Retained until you delete your account<br/>
            - Video data: Automatically deleted 30 days after processing<br/>
            - Transcripts and results: Retained for the duration of your subscription
          </p>

          <h2>5. Third-Party Services</h2>
          <p>
            We use the following third-party services:
          </p>
          <ul>
            <li><strong>Supabase:</strong> Database and authentication</li>
            <li><strong>Razorpay:</strong> Payment processing</li>
            <li><strong>Vercel:</strong> Hosting and deployment</li>
            <li><strong>Groq:</strong> AI processing</li>
            <li><strong>Deepgram:</strong> Audio transcription</li>
          </ul>

          <h2>6. Your Rights</h2>
          <p>
            You have the right to:
          </p>
          <ul>
            <li>Access your personal data</li>
            <li>Correct inaccurate data</li>
            <li>Request deletion of your data</li>
            <li>Export your data</li>
            <li>Opt-out of marketing communications</li>
          </ul>

          <h2>7. Cookies</h2>
          <p>
            We use essential cookies for authentication and user sessions. We do not use tracking cookies without your consent.
          </p>

          <h2>8. Children's Privacy</h2>
          <p>
            Our Service is not intended for children under 13. We do not knowingly collect information from children under 13.
          </p>

          <h2>9. Changes to Privacy Policy</h2>
          <p>
            We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page.
          </p>

          <h2>10. Contact Us</h2>
          <p>
            For privacy-related questions: privacy@yourapp.com
          </p>
        </div>
      </div>
    </div>
  )
}