export async function transcribeAudio(audioUrl: string) {
  try {
    const response = await fetch('https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true&paragraphs=true', {
      method: 'POST',
      headers: {
        'Authorization': `Token ${process.env.DEEPGRAM_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: audioUrl
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Deepgram API error: ${error}`)
    }

    const data = await response.json()
    
    // Extract transcript with timestamps
    const transcript = data.results.channels[0].alternatives[0].transcript
    const words = data.results.channels[0].alternatives[0].words
    
    return {
      transcript,
      words, // Contains timestamp for each word
    }
  } catch (error) {
    console.error('Deepgram transcription error:', error)
    throw error
  }
}

// Alternative: If Deepgram doesn't work, use this free option
export async function transcribeAudioLocal(audioFilePath: string) {
  // This would use Whisper locally - we'll implement if Deepgram fails
  // For now, we'll use Deepgram's free tier
  throw new Error('Local transcription not implemented yet')
}