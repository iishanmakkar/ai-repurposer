import ytdl from 'ytdl-core'
import { createWriteStream } from 'fs'
import { promisify } from 'util'
import { execFile } from 'child_process'
import fs from 'fs'

const execFilePromise = promisify(execFile)

export async function getVideoInfo(youtubeUrl: string) {
  try {
    const info = await ytdl.getInfo(youtubeUrl)
    return {
      title: info.videoDetails.title,
      duration: parseInt(info.videoDetails.lengthSeconds),
      author: info.videoDetails.author.name,
      videoId: info.videoDetails.videoId,
    }
  } catch (error) {
    console.error('Error getting video info:', error)
    throw new Error('Failed to fetch video information')
  }
}

export async function downloadAudio(
  youtubeUrl: string,
  outputPath: string
): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const audio = ytdl(youtubeUrl, {
        quality: 'highestaudio',
        filter: 'audioonly',
      })

      const writeStream = createWriteStream(outputPath)

      audio.pipe(writeStream)

      writeStream.on('finish', () => {
        resolve(outputPath)
      })

      writeStream.on('error', (error) => {
        reject(error)
      })

      audio.on('error', (error) => {
        reject(error)
      })
    } catch (error) {
      reject(error)
    }
  })
}

export async function extractAudioSegment(
  inputPath: string,
  outputPath: string,
  startTime: number,
  duration: number
) {
  // Sanitise numeric inputs to prevent command injection
  const safeStart = Number(startTime)
  const safeDuration = Number(duration)

  if (!Number.isFinite(safeStart) || !Number.isFinite(safeDuration)) {
    throw new Error('Invalid start time or duration')
  }

  if (safeStart < 0 || safeDuration <= 0) {
    throw new Error('Start time must be >= 0 and duration must be > 0')
  }

  const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path

  // Use execFile instead of exec to avoid shell interpolation entirely.
  // This prevents any command injection regardless of input values.
  try {
    await execFilePromise(ffmpegPath, [
      '-i',
      inputPath,
      '-ss',
      String(safeStart),
      '-t',
      String(safeDuration),
      '-acodec',
      'copy',
      outputPath,
    ])
    return outputPath
  } catch (error) {
    console.error('FFmpeg error:', error)
    throw new Error('Failed to extract audio segment')
  }
}

export function cleanupFile(filePath: string) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
  } catch (error) {
    console.error('Error cleaning up file:', error)
  }
}
