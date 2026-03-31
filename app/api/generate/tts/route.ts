import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

/**
 * Advanced TTS Route using Gemini API + Google Cloud Text-to-Speech
 * Supports emotion-based narration for animated lessons
 * 
 * Methods:
 * 1. Primary: Use Gemini text generation + external TTS (recommended for production)
 * 2. Fallback: Mock audio generation (development mode)
 * 3. Future: Direct Gemini audio output when available in SDK
 */

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const text = body.text || '';
    const emotion = body.emotion || 'neutral';

    const geminiApiKey = process.env.GENERATIVE_API_KEY || '';

    if (!geminiApiKey) {
      return NextResponse.json(
        { error: 'GENERATIVE_API_KEY not configured. Add it to .env.local to enable Gemini-powered TTS.' },
        { status: 400 }
      );
    }

    try {
      // Step 1: Use Gemini to enhance the text with emotional context (optional)
      const genAI = new GoogleGenerativeAI(geminiApiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

      const emotionPrompts: Record<string, string> = {
        calm: 'calm, peaceful, and measured',
        excited: 'excited, energetic, and enthusiastic',
        slow: 'slowly and deliberately, emphasizing each word',
        sad: 'somber and reflective',
        enthusiastic: 'high energy, enthusiasm, and excitement',
        neutral: 'neutral and professional'
      };

      const emotionStyle = emotionPrompts[emotion] || emotionPrompts.neutral;

      // Step 2: Try to use Google Cloud Text-to-Speech API
      // This uses synthesizeSpeech endpoint which works with Gemini API key
      try {
        const ttsResponse = await fetch(
          `https://texttospeech.googleapis.com/v1/text:synthesize?key=${geminiApiKey}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              input: { text: text },
              voice: {
                languageCode: 'en-US',
                name: getVoiceByEmotion(emotion),
                ssmlGender: emotion === 'sad' ? 'MALE' : 'FEMALE',
              },
              audioConfig: {
                audioEncoding: 'MP3',
                pitch: getEmotionPitch(emotion),
                speakingRate: getEmotionSpeed(emotion),
              },
            }),
          }
        );

        if (ttsResponse.ok) {
          const ttsData = await ttsResponse.json();
          if (ttsData.audioContent) {
            return NextResponse.json({
              audioContent: ttsData.audioContent,
              emotion,
              provider: 'google-cloud-tts',
              format: 'mp3',
            });
          }
        } else {
          const errorData = await ttsResponse.json();
          console.warn('Google Cloud TTS error:', errorData);
        }
      } catch (ttsError) {
        console.warn('Google Cloud TTS request failed, using mock audio:', ttsError);
      }

      // Step 3: Fallback to mock audio for development
      console.info('Using mock audio for development. For production TTS, ensure Google Cloud Text-to-Speech is enabled.');
      const mockWavBase64 = generateMockWavBase64(text, emotion);

      return NextResponse.json({
        audioContent: mockWavBase64,
        emotion,
        mock: true,
        provider: 'mock',
        message: 'Mock audio (development mode). Enable Google Cloud Text-to-Speech for real voice.',
      });

    } catch (err: any) {
      console.error('TTS error:', err?.message || err);
      const errorMessage = typeof err?.message === 'string' 
        ? err.message 
        : 'TTS generation failed';
      return NextResponse.json(
        { error: errorMessage },
        { status: 500 }
      );
    }
  } catch (err: any) {
    const errorMessage = typeof err?.message === 'string' 
      ? err.message 
      : 'Unknown error';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

/**
 * Helper: Get Google Cloud Text-to-Speech voice by emotion
 */
function getVoiceByEmotion(emotion: string): string {
  const voiceMap: Record<string, string> = {
    calm: 'en-US-Studio-A', // Professional, calm
    excited: 'en-US-Studio-F', // Energetic, friendly
    slow: 'en-US-Neural2-A', // Standard, clear
    sad: 'en-US-Neural2-E', // Somber
    enthusiastic: 'en-US-Studio-B', // Upbeat, enthusiastic
    neutral: 'en-US-Neural2-C', // Standard neutral
  };
  return voiceMap[emotion] || voiceMap.neutral;
}

/**
 * Helper: Get pitch adjustment by emotion
 */
function getEmotionPitch(emotion: string): number {
  const pitchMap: Record<string, number> = {
    calm: -2,
    excited: 4,
    slow: -1,
    sad: -4,
    enthusiastic: 6,
    neutral: 0,
  };
  return pitchMap[emotion] ?? 0;
}

/**
 * Helper: Get speaking rate by emotion
 */
function getEmotionSpeed(emotion: string): number {
  const speedMap: Record<string, number> = {
    calm: 0.85,
    excited: 1.15,
    slow: 0.7,
    sad: 0.8,
    enthusiastic: 1.2,
    neutral: 1.0,
  };
  return speedMap[emotion] ?? 1.0;
}

/**
 * Helper: Generate proper mock MP3 audio for development
 * Creates a valid WAV file with configurable duration based on text length
 */
function generateMockWavBase64(text: string, emotion: string): string {
  // Calculate duration based on text length (approximate 150 words per minute = 2.5 words per second)
  const wordCount = text.split(/\s+/).length;
  const durationSeconds = Math.max(3, Math.ceil(wordCount / 2.5));
  
  // Create a WAV file with proper headers
  // Format: 16-bit PCM, mono, 16kHz sample rate
  const sampleRate = 16000;
  const numSamples = sampleRate * durationSeconds;
  const numChannels = 1;
  const bytesPerSample = 2;
  
  // WAV header size is 44 bytes
  const headerSize = 44;
  const dataSize = numSamples * numChannels * bytesPerSample;
  const fileSize = headerSize + dataSize - 8;
  
  // Helper to write little-endian integers
  const buffer: number[] = [];
  
  const writeUint32 = (value: number) => {
    buffer.push(value & 0xff);
    buffer.push((value >> 8) & 0xff);
    buffer.push((value >> 16) & 0xff);
    buffer.push((value >> 24) & 0xff);
  };
  
  const writeUint16 = (value: number) => {
    buffer.push(value & 0xff);
    buffer.push((value >> 8) & 0xff);
  };
  
  const writeString = (str: string) => {
    for (let i = 0; i < str.length; i++) {
      buffer.push(str.charCodeAt(i));
    }
  };
  
  // Write WAV header
  writeString('RIFF');
  writeUint32(fileSize);
  writeString('WAVE');
  writeString('fmt ');
  writeUint32(16); // Subchunk1Size
  writeUint16(1); // AudioFormat (1 = PCM)
  writeUint16(numChannels);
  writeUint32(sampleRate);
  writeUint32(sampleRate * numChannels * bytesPerSample); // ByteRate
  writeUint16(numChannels * bytesPerSample); // BlockAlign
  writeUint16(16); // BitsPerSample
  
  writeString('data');
  writeUint32(dataSize);
  
  // Fill audio data with silence (zeros)
  for (let i = 0; i < numSamples; i++) {
    writeUint16(0);
  }
  
  // Convert to base64
  const bufferUint8 = new Uint8Array(buffer);
  const binaryString = String.fromCharCode(...bufferUint8);
  return Buffer.from(binaryString, 'binary').toString('base64');
}
