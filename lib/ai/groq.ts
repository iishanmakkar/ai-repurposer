interface GroqMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

// ---------- Safe JSON extractor (handles objects AND arrays) ----------
function extractJSON(text: string) {
  // Try array first
  const arrayMatch = text.match(/\[[\s\S]*\]/)
  if (arrayMatch) {
    try {
      return JSON.parse(arrayMatch[0])
    } catch {
      // fall through to object extraction
    }
  }

  // Try object
  const first = text.indexOf('{')
  const last = text.lastIndexOf('}')
  if (first === -1 || last === -1) {
    throw new Error('No JSON found in LLM response')
  }
  return JSON.parse(text.slice(first, last + 1))
}

// ---------- Groq caller (retry + timeout) ----------
export async function callGroq(
  messages: GroqMessage[],
  retries = 2
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    throw new Error('GROQ_API_KEY environment variable is not set')
  }

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 30_000)

    const response = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.1-70b-versatile',
          messages,
          temperature: 0.7,
          max_tokens: 4000,
        }),
        signal: controller.signal,
      }
    )

    clearTimeout(timeout)

    if (!response.ok) {
      throw new Error(`Groq API error: ${response.status}`)
    }

    const data = await response.json()
    return data.choices[0].message.content
  } catch (err) {
    if (retries > 0) return callGroq(messages, retries - 1)
    throw err
  }
}

// ---------- Video Summary ----------
export async function generateVideoSummary(
  transcript: string,
  title: string
) {
  const prompt = `
Create a structured video summary.

Title: ${title}
Transcript: ${transcript.substring(0, 8000)}

Return JSON ONLY:
{
  "mainTopic": "",
  "keyPoints": [],
  "keyTakeaways": [],
  "targetAudience": "",
  "nextSteps": []
}
`

  const response = await callGroq([{ role: 'user', content: prompt }])
  return extractJSON(response)
}

// ---------- TLDR ----------
export async function generateTLDR(transcript: string) {
  const prompt = `
Create a 2-3 sentence TLDR.

Transcript:
${transcript.substring(0, 6000)}

Return ONLY text.
`

  const response = await callGroq([{ role: 'user', content: prompt }])
  return response.trim()
}

// ---------- Viral Moments ----------
export async function findViralMoments(transcript: string) {
  const prompt = `
Find 5-10 viral short-form moments.

Transcript:
${transcript.substring(0, 8000)}

Return JSON ONLY:
[
  {
    "start_time": 0,
    "end_time": 60,
    "hook": "",
    "reason": ""
  }
]
`

  const response = await callGroq([{ role: 'user', content: prompt }])

  try {
    const parsed = extractJSON(response)
    // Ensure it's an array
    if (!Array.isArray(parsed)) {
      throw new Error('Expected array of viral moments')
    }
    return parsed
  } catch (err) {
    console.error('Failed to parse viral moments from LLM:', err)
    return [] // Return empty array rather than crash
  }
}

// ---------- Social Posts ----------
export async function generateSocialPosts(
  transcript: string,
  title: string
) {
  const prompt = `
Create social posts.

Title: ${title}
Transcript: ${transcript.substring(0, 6000)}

Return JSON ONLY:
{
  "twitter": [],
  "linkedin": ""
}
`

  const response = await callGroq([{ role: 'user', content: prompt }])
  return extractJSON(response)
}
