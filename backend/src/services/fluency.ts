/**
 * Fluency scoring service.
 * Analyzes transcript text for speaking fluency indicators.
 */

const FILLER_WORDS = [
    'um', 'uh', 'like', 'you know', 'erm', 'ah', 'er',
    'basically', 'literally', 'actually', 'honestly',
    'so yeah', 'i mean', 'kind of', 'sort of',
];

export interface FluencyResult {
    fluencyScore: number;
    wordsPerMinute: number;
    fillerWordCount: number;
    fillerWordRatio: number;
    sentenceLengthVariance: number;
    totalWords: number;
    details: {
        wpmScore: number;
        fillerScore: number;
        varianceScore: number;
    };
}

/**
 * Calculate fluency score from transcript text.
 * @param transcript - The transcribed text
 * @param durationSeconds - Duration of the recording in seconds
 * @returns FluencyResult with score 0-100
 */
export function calculateFluency(
    transcript: string,
    durationSeconds: number
): FluencyResult {
    const words = transcript.trim().split(/\s+/).filter(w => w.length > 0);
    const totalWords = words.length;

    if (totalWords === 0) {
        return {
            fluencyScore: 0,
            wordsPerMinute: 0,
            fillerWordCount: 0,
            fillerWordRatio: 0,
            sentenceLengthVariance: 0,
            totalWords: 0,
            details: { wpmScore: 0, fillerScore: 0, varianceScore: 0 },
        };
    }

    // 1. Words per minute (ideal: 120-160 WPM for interviews)
    const durationMinutes = Math.max(durationSeconds / 60, 0.1);
    const wpm = totalWords / durationMinutes;
    const wpmScore = calculateWpmScore(wpm);

    // 2. Filler word frequency
    const lowerTranscript = transcript.toLowerCase();
    let fillerWordCount = 0;
    for (const filler of FILLER_WORDS) {
        const regex = new RegExp(`\\b${filler}\\b`, 'gi');
        const matches = lowerTranscript.match(regex);
        if (matches) fillerWordCount += matches.length;
    }
    const fillerWordRatio = fillerWordCount / totalWords;
    // Score: 0 fillers = 100, 10%+ fillers = 0
    const fillerScore = Math.max(0, Math.round(100 * (1 - fillerWordRatio * 10)));

    // 3. Sentence length variation (moderate variation is good)
    const sentences = transcript
        .split(/[.!?]+/)
        .map(s => s.trim().split(/\s+/).filter(w => w.length > 0).length)
        .filter(len => len > 0);

    let sentenceLengthVariance = 0;
    let varianceScore = 50; // default

    if (sentences.length > 1) {
        const avgLen = sentences.reduce((a, b) => a + b, 0) / sentences.length;
        sentenceLengthVariance = Math.sqrt(
            sentences.reduce((sum, len) => sum + Math.pow(len - avgLen, 2), 0) / sentences.length
        );
        // Moderate variance (3-8) is ideal; too low = monotone, too high = fragmented
        if (sentenceLengthVariance >= 3 && sentenceLengthVariance <= 8) {
            varianceScore = 100;
        } else if (sentenceLengthVariance < 3) {
            varianceScore = Math.round((sentenceLengthVariance / 3) * 100);
        } else {
            varianceScore = Math.max(0, Math.round(100 - (sentenceLengthVariance - 8) * 10));
        }
    }

    // Overall fluency: 40% WPM + 35% filler + 25% variance
    const fluencyScore = Math.round(
        0.40 * wpmScore +
        0.35 * fillerScore +
        0.25 * varianceScore
    );

    return {
        fluencyScore: Math.min(100, Math.max(0, fluencyScore)),
        wordsPerMinute: Math.round(wpm),
        fillerWordCount,
        fillerWordRatio: Math.round(fillerWordRatio * 100) / 100,
        sentenceLengthVariance: Math.round(sentenceLengthVariance * 10) / 10,
        totalWords,
        details: {
            wpmScore: Math.round(wpmScore),
            fillerScore: Math.round(fillerScore),
            varianceScore: Math.round(varianceScore),
        },
    };
}

/**
 * Score WPM on a bell curve centered around 130-150 WPM.
 */
function calculateWpmScore(wpm: number): number {
    if (wpm >= 120 && wpm <= 160) return 100;
    if (wpm < 120) {
        // Too slow: penalize linearly
        return Math.max(0, Math.round((wpm / 120) * 100));
    }
    // Too fast: penalize linearly
    return Math.max(0, Math.round(100 - (wpm - 160) * 2));
}
