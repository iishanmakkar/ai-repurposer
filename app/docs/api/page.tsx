export default function ApiDocsPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-16">
      <div className="container mx-auto px-4 max-w-5xl">
        <h1 className="text-4xl font-bold mb-8">API Documentation</h1>

        <div className="bg-white rounded-xl shadow-lg p-8 prose prose-lg max-w-none">
          <h2>Getting Started</h2>
          <p>
            Our API allows you to programmatically process videos and retrieve results.
            All API requests require authentication using an API key.
          </p>

          <h2>Authentication</h2>
          <p>Include your API key in the request header:</p>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`X-API-Key: sk_your_api_key_here`}
          </pre>

          <h2>Base URL</h2>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg">
{`https://yourapp.com/api/v1`}
          </pre>

          <h2>Process Video</h2>
          <p>Submit a YouTube video for processing.</p>
          
          <h3>Endpoint</h3>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg">
{`POST /v1/process`}
          </pre>

          <h3>Request Body</h3>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`{
  "youtube_url": "https://www.youtube.com/watch?v=...",
  "webhook_url": "https://your-app.com/webhook" // Optional
}`}
          </pre>

          <h3>Response</h3>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`{
  "success": true,
  "video_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "queued",
  "message": "Video processing started"
}`}
          </pre>

          <h3>Example (cURL)</h3>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`curl -X POST https://yourapp.com/api/v1/process \\
  -H "X-API-Key: sk_your_api_key_here" \\
  -H "Content-Type: application/json" \\
  -d '{"youtube_url": "https://www.youtube.com/watch?v=..."}'`}
          </pre>

          <h3>Example (JavaScript)</h3>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`const response = await fetch('https://yourapp.com/api/v1/process', {
  method: 'POST',
  headers: {
    'X-API-Key': 'sk_your_api_key_here',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    youtube_url: 'https://www.youtube.com/watch?v=...'
  })
});

const data = await response.json();
console.log(data.video_id);`}
          </pre>

          <h3>Example (Python)</h3>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`import requests

response = requests.post(
    'https://yourapp.com/api/v1/process',
    headers={
        'X-API-Key': 'sk_your_api_key_here',
        'Content-Type': 'application/json'
    },
    json={
        'youtube_url': 'https://www.youtube.com/watch?v=...'
    }
)

data = response.json()
print(data['video_id'])`}
          </pre>

          <h2>Get Video Status</h2>
          <p>Retrieve processing status and results.</p>

          <h3>Endpoint</h3>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg">
{`GET /v1/process?video_id=YOUR_VIDEO_ID`}
          </pre>

          <h3>Response</h3>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
{`{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "completed",
  "title": "Video Title",
  "transcript": "Full transcript...",
  "clips": [
    {
      "start_time": 45,
      "end_time": 75,
      "caption": "Viral moment caption",
      "hook": "Why this is viral"
    }
  ],
  "social_posts": [
    {
      "platform": "twitter",
      "content": "[\"Tweet 1\", \"Tweet 2\"]"
    }
  ]
}`}
          </pre>

          <h2>Rate Limits</h2>
          <ul>
            <li><strong>Free plan:</strong> 10 requests/hour</li>
            <li><strong>Starter plan:</strong> 100 requests/hour</li>
            <li><strong>Creator plan:</strong> 500 requests/hour</li>
            <li><strong>Pro plan:</strong> 2000 requests/hour</li>
          </ul>

          <h2>Error Codes</h2>
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>400</td>
                <td>Bad Request - Missing or invalid parameters</td>
              </tr>
              <tr>
                <td>401</td>
                <td>Unauthorized - Invalid or missing API key</td>
              </tr>
              <tr>
                <td>403</td>
                <td>Forbidden - Insufficient credits</td>
              </tr>
              <tr>
                <td>404</td>
                <td>Not Found - Video not found</td>
              </tr>
              <tr>
                <td>429</td>
                <td>Too Many Requests - Rate limit exceeded</td>
              </tr>
              <tr>
                <td>500</td>
                <td>Internal Server Error</td>
              </tr>
            </tbody>
          </table>

          <h2>Support</h2>
          <p>
            Need help? Contact us at <a href="mailto:api@yourapp.com">api@yourapp.com</a>
          </p>
        </div>
      </div>
    </div>
  )
}