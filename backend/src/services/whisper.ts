import OpenAI from 'openai';

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

if (!process.env.OPENAI_API_KEY) {
    console.warn('  OPENAI_API_KEY not set. Whisper transcription will fail.');
}

/**
 * Transcribe audio using OpenAI Whisper API.
 * Accepts a Buffer of audio data (webm, mp3, wav, etc.)
 */
export async function transcribeAudio(audioBuffer: Buffer, filename: string = 'audio.webm'): Promise<string> {
    try {
        const file = new File([new Uint8Array(audioBuffer)], filename, { type: 'audio/webm' });

        const transcription = await openai.audio.transcriptions.create({
            model: 'whisper-1',
            file,
            response_format: 'text',
        });

        return transcription as unknown as string;
    } catch (error: any) {
        console.error('Whisper transcription error:', error?.message || error);
        throw new Error(`Transcription failed: ${error?.message || 'Unknown error'}`);
    }
}
