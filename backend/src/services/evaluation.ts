/**
 * Free NLP Evaluation Service
 * Uses TF-IDF + Cosine Similarity — no paid APIs.
 */

// ── Stopwords ──
const STOPWORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'shall', 'can', 'need', 'dare', 'ought',
    'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from',
    'up', 'about', 'into', 'through', 'during', 'before', 'after',
    'above', 'below', 'between', 'out', 'off', 'over', 'under', 'again',
    'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why',
    'how', 'all', 'both', 'each', 'few', 'more', 'most', 'other', 'some',
    'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
    'too', 'very', 'just', 'because', 'as', 'until', 'while', 'if',
    'or', 'and', 'but', 'yet', 'it', 'its', 'this', 'that', 'these',
    'those', 'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves',
    'you', 'your', 'yours', 'yourself', 'yourselves', 'he', 'him', 'his',
    'himself', 'she', 'her', 'hers', 'herself', 'they', 'them', 'their',
    'theirs', 'themselves', 'what', 'which', 'who', 'whom',
]);

// ── Text Preprocessing ──

function normalizeText(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')   // remove punctuation
        .replace(/\s+/g, ' ')       // collapse whitespace
        .trim();
}

function tokenize(text: string): string[] {
    const normalized = normalizeText(text);
    if (!normalized) return [];
    return normalized.split(' ').filter(w => w.length > 1 && !STOPWORDS.has(w));
}

/**
 * Simple Porter-like stemmer (suffix stripping).
 */
function stem(word: string): string {
    if (word.length < 4) return word;
    // Simple suffix rules
    const suffixes = ['tion', 'sion', 'ment', 'ness', 'able', 'ible', 'ful', 'less', 'ous', 'ive', 'ing', 'ies', 'ed', 'ly', 'er', 'es', 's'];
    for (const suffix of suffixes) {
        if (word.endsWith(suffix) && word.length - suffix.length >= 3) {
            return word.slice(0, word.length - suffix.length);
        }
    }
    return word;
}

function tokenizeAndStem(text: string): string[] {
    return tokenize(text).map(stem);
}

// ── TF-IDF ──

interface TermFrequency {
    [term: string]: number;
}

function buildTermFrequency(tokens: string[]): TermFrequency {
    const tf: TermFrequency = {};
    for (const token of tokens) {
        tf[token] = (tf[token] || 0) + 1;
    }
    // Normalize by total tokens
    const total = tokens.length;
    if (total > 0) {
        for (const term of Object.keys(tf)) {
            tf[term] = tf[term] / total;
        }
    }
    return tf;
}

function buildIDF(documents: string[][]): TermFrequency {
    const idf: TermFrequency = {};
    const N = documents.length;

    // Collect all terms
    const allTerms = new Set<string>();
    for (const doc of documents) {
        for (const term of doc) {
            allTerms.add(term);
        }
    }

    // Compute IDF for each term
    for (const term of allTerms) {
        let docCount = 0;
        for (const doc of documents) {
            if (doc.includes(term)) docCount++;
        }
        idf[term] = Math.log((N + 1) / (docCount + 1)) + 1; // smoothed IDF
    }

    return idf;
}

function buildTFIDFVector(tf: TermFrequency, idf: TermFrequency, allTerms: string[]): number[] {
    return allTerms.map(term => (tf[term] || 0) * (idf[term] || 0));
}

// ── Cosine Similarity ──

function cosineSimilarity(a: number[], b: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
        dotProduct += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }

    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    if (denominator === 0) return 0;
    return dotProduct / denominator;
}

// ── Public API ──

/**
 * Calculate keyword coverage by checking which expected keywords
 * appear in the transcript (case-insensitive, with stemming).
 */
export function calculateKeywordCoverage(
    transcript: string,
    expectedKeywords: string[]
): { coverage: number; matched: string[]; missing: string[] } {
    if (!transcript || transcript.trim().length === 0) {
        return { coverage: 0, matched: [], missing: expectedKeywords || [] };
    }

    if (!expectedKeywords || expectedKeywords.length === 0) {
        return { coverage: 100, matched: [], missing: [] };
    }

    const lowerTranscript = transcript.toLowerCase();
    const stemmedTranscript = tokenizeAndStem(transcript);
    const matched: string[] = [];
    const missing: string[] = [];

    for (const keyword of expectedKeywords) {
        // Check direct match first
        if (lowerTranscript.includes(keyword.toLowerCase())) {
            matched.push(keyword);
        } else {
            // Check stemmed match
            const stemmedKeyword = stem(keyword.toLowerCase());
            if (stemmedTranscript.some(t => t === stemmedKeyword || t.includes(stemmedKeyword) || stemmedKeyword.includes(t))) {
                matched.push(keyword);
            } else {
                missing.push(keyword);
            }
        }
    }

    const coverage = (matched.length / expectedKeywords.length) * 100;
    return { coverage, matched, missing };
}

/**
 * Calculate semantic similarity between transcript and reference text
 * using TF-IDF + Cosine Similarity. Completely free — no API calls.
 * Returns a score from 0 to 100.
 */
export function calculateSemanticSimilarity(
    transcript: string,
    referenceText: string
): number {
    if (!transcript || !transcript.trim()) return 0;
    if (!referenceText || !referenceText.trim()) return 0;

    const transcriptTokens = tokenizeAndStem(transcript);
    const referenceTokens = tokenizeAndStem(referenceText);

    if (transcriptTokens.length === 0 || referenceTokens.length === 0) return 0;

    // Build TF for each document
    const tfTranscript = buildTermFrequency(transcriptTokens);
    const tfReference = buildTermFrequency(referenceTokens);

    // Build IDF across both documents
    const idf = buildIDF([transcriptTokens, referenceTokens]);

    // Get all unique terms
    const allTerms = Array.from(new Set([...Object.keys(tfTranscript), ...Object.keys(tfReference)]));

    // Build TF-IDF vectors
    const vecTranscript = buildTFIDFVector(tfTranscript, idf, allTerms);
    const vecReference = buildTFIDFVector(tfReference, idf, allTerms);

    // Compute cosine similarity
    const similarity = cosineSimilarity(vecTranscript, vecReference);

    return Math.round(Math.max(0, similarity) * 100);
}

/**
 * Calculate overall content score.
 * Formula: 0.7 * keyword_coverage + 0.3 * semantic_similarity
 *
 * Returns 0 if < 5 words in transcript.
 */
export function calculateContentScore(
    keywordCoverage: number,
    semanticSimilarity: number,
    wordCount: number = 999
): number {
    if (wordCount < 5) return 0;
    return Math.round(0.7 * keywordCoverage + 0.3 * semanticSimilarity);
}
