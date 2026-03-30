/**
 * Rule-Based Feedback Engine (FREE — no API calls)
 * Generates dynamic, per-question feedback and model answers
 * using score ranges and keyword analysis.
 */

export interface QuestionFeedback {
    questionId: string;
    questionText: string;
    overallRating: 'Excellent' | 'Good' | 'Average' | 'Needs Improvement';
    feedbackParagraph: string;
    strengths: string[];
    improvements: string[];
    modelAnswer: string;
}

export interface SessionReport {
    overallRating: string;
    overallSummary: string;
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
    questionFeedback: QuestionFeedback[];
}

interface QuestionData {
    questionId: string;
    questionText: string;
    transcript: string | null;
    contentScore: number | null;
    fluencyScore: number | null;
    semanticScore: number | null;
    totalScore: number | null;
    expectedKeywords: string[];
    matchedKeywords: string[];
    missingKeywords: string[];
    wordsPerMinute?: number;
    fillerWordCount?: number;
    totalWords?: number;
}

// ── Rating Helpers ──

function getRating(score: number): 'Excellent' | 'Good' | 'Average' | 'Needs Improvement' {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Average';
    return 'Needs Improvement';
}

function getOverallRating(score: number): string {
    if (score >= 85) return 'Outstanding Performance';
    if (score >= 70) return 'Good Performance';
    if (score >= 50) return 'Average Performance';
    if (score >= 30) return 'Below Average';
    return 'Needs Significant Improvement';
}

// ── Per-Question Feedback Generation ──

function generateFeedbackParagraph(q: QuestionData): string {
    const parts: string[] = [];
    const score = q.totalScore || 0;
    const contentScore = q.contentScore || 0;
    const fluencyScore = q.fluencyScore || 0;

    // Opening based on overall score
    if (score >= 80) {
        parts.push('Great job on this question! Your response demonstrated a strong understanding of the topic.');
    } else if (score >= 60) {
        parts.push('You provided a reasonable answer, though there is room for improvement.');
    } else if (score >= 40) {
        parts.push('Your response covered some aspects but missed several key points.');
    } else if (q.transcript && q.transcript.trim().length > 0) {
        parts.push('This response needs significant improvement. The answer lacked key concepts expected for this question.');
    } else {
        parts.push('No meaningful response was detected for this question. Make sure to speak clearly and address the question directly.');
        return parts.join(' ');
    }

    // Content-specific feedback
    if (contentScore >= 75) {
        parts.push('Your content coverage was excellent, touching on the most important concepts.');
    } else if (contentScore >= 50) {
        if (q.missingKeywords.length > 0) {
            parts.push(`You covered some key concepts but missed: ${q.missingKeywords.slice(0, 3).join(', ')}. Try to incorporate these in your answer.`);
        }
    } else if (contentScore > 0) {
        parts.push(`The response lacked several expected concepts. Key topics to include: ${q.missingKeywords.slice(0, 4).join(', ')}.`);
    }

    // Fluency-specific feedback
    if (fluencyScore >= 75) {
        parts.push('Your delivery was clear and well-paced.');
    } else if (fluencyScore >= 50) {
        if (q.fillerWordCount && q.fillerWordCount > 3) {
            parts.push(`Try to reduce filler words (${q.fillerWordCount} detected). Practice pausing instead of using "um" or "like".`);
        }
        if (q.wordsPerMinute && q.wordsPerMinute > 160) {
            parts.push('Consider slowing down slightly — your speech rate was above the ideal range.');
        } else if (q.wordsPerMinute && q.wordsPerMinute < 100) {
            parts.push('Try to speak with more confidence and at a slightly faster pace.');
        }
    } else {
        parts.push('Focus on improving your delivery. Practice speaking clearly, at a moderate pace, with minimal filler words.');
    }

    return parts.join(' ');
}

function generateStrengths(q: QuestionData): string[] {
    const strengths: string[] = [];
    const score = q.totalScore || 0;

    if ((q.contentScore || 0) >= 70) strengths.push('Strong content coverage');
    if ((q.fluencyScore || 0) >= 70) strengths.push('Clear and fluent delivery');
    if ((q.semanticScore || 0) >= 70) strengths.push('Highly relevant response');
    if (q.matchedKeywords.length > 0) {
        strengths.push(`Mentioned key concepts: ${q.matchedKeywords.slice(0, 3).join(', ')}`);
    }
    if (q.wordsPerMinute && q.wordsPerMinute >= 120 && q.wordsPerMinute <= 160) {
        strengths.push('Ideal speaking pace');
    }
    if (q.fillerWordCount !== undefined && q.fillerWordCount <= 2) {
        strengths.push('Minimal filler words');
    }

    if (strengths.length === 0 && score > 0) {
        strengths.push('Attempted the question');
    }

    return strengths;
}

function generateImprovements(q: QuestionData): string[] {
    const improvements: string[] = [];

    if ((q.contentScore || 0) < 50 && q.missingKeywords.length > 0) {
        improvements.push(`Include key concepts: ${q.missingKeywords.slice(0, 3).join(', ')}`);
    }
    if ((q.fluencyScore || 0) < 50) {
        improvements.push('Practice speaking more clearly and at a steady pace');
    }
    if (q.fillerWordCount !== undefined && q.fillerWordCount > 5) {
        improvements.push('Reduce filler words — pause instead of using "um", "like", "you know"');
    }
    if (q.wordsPerMinute !== undefined && q.wordsPerMinute > 180) {
        improvements.push('Slow down — you are speaking too fast');
    }
    if (q.wordsPerMinute !== undefined && q.wordsPerMinute < 80 && q.wordsPerMinute > 0) {
        improvements.push('Try to speak with more confidence at a moderate pace');
    }
    if ((q.semanticScore || 0) < 40) {
        improvements.push('Focus on directly addressing the question asked');
    }
    if (!q.transcript || q.transcript.trim().length === 0) {
        improvements.push('Make sure to provide a verbal response to each question');
    }

    return improvements;
}

function generateModelAnswer(q: QuestionData): string {
    if (q.expectedKeywords.length === 0) {
        return `A strong answer to "${q.questionText}" would directly address the question, demonstrate understanding of the topic, and provide specific examples or explanations.`;
    }

    const keyParts = q.expectedKeywords.map(kw => kw.charAt(0).toUpperCase() + kw.slice(1));

    return `A strong answer should cover these key concepts: ${keyParts.join(', ')}. ` +
        `Structure your response by first defining the main topic, then explaining how these concepts relate to each other, ` +
        `and finally providing a practical example or use case. This demonstrates both theoretical understanding and practical knowledge.`;
}

// ── Public API ──

export function generateQuestionFeedback(q: QuestionData): QuestionFeedback {
    return {
        questionId: q.questionId,
        questionText: q.questionText,
        overallRating: getRating(q.totalScore || 0),
        feedbackParagraph: generateFeedbackParagraph(q),
        strengths: generateStrengths(q),
        improvements: generateImprovements(q),
        modelAnswer: generateModelAnswer(q),
    };
}

export function generateSessionReport(
    questions: QuestionData[],
    overallScore: number,
    engagementData?: { tabSwitchCount: number; blurCount: number; cameraAbsenceCount: number }
): SessionReport {
    const questionFeedback = questions.map(generateQuestionFeedback);

    // Aggregate strengths and weaknesses
    const allStrengths = new Set<string>();
    const allWeaknesses = new Set<string>();

    for (const qf of questionFeedback) {
        qf.strengths.forEach(s => allStrengths.add(s));
        qf.improvements.forEach(i => allWeaknesses.add(i));
    }

    // Overall summary
    const summaryParts: string[] = [];
    const rating = getOverallRating(overallScore);

    summaryParts.push(`Your overall performance rating is: ${rating} (${overallScore}%).`);

    const answeredCount = questions.filter(q => q.transcript && q.transcript.trim().length > 0).length;
    summaryParts.push(`You answered ${answeredCount} out of ${questions.length} questions.`);

    const avgContent = Math.round(questions.reduce((s, q) => s + (q.contentScore || 0), 0) / Math.max(questions.length, 1));
    const avgFluency = Math.round(questions.reduce((s, q) => s + (q.fluencyScore || 0), 0) / Math.max(questions.length, 1));

    if (avgContent >= 70) {
        summaryParts.push('Your content knowledge is strong — you covered key concepts well.');
    } else if (avgContent >= 50) {
        summaryParts.push('Your content coverage is moderate — try to include more relevant concepts.');
    } else {
        summaryParts.push('Your content coverage needs improvement — review the topics and key concepts before your next attempt.');
    }

    if (avgFluency >= 70) {
        summaryParts.push('Your speaking fluency is excellent.');
    } else if (avgFluency >= 50) {
        summaryParts.push('Your speaking fluency is adequate but could be improved with practice.');
    } else {
        summaryParts.push('Focus on improving your delivery — practice speaking clearly at a moderate pace.');
    }

    // Engagement feedback
    if (engagementData) {
        if (engagementData.tabSwitchCount > 0) {
            summaryParts.push(`⚠️ ${engagementData.tabSwitchCount} tab switch(es) were detected during the interview. Stay focused on the interview window.`);
        }
        if (engagementData.blurCount > 2) {
            summaryParts.push('Multiple window focus losses were detected. Maintain focus throughout the interview.');
        }
    }

    // Recommendations
    const recommendations: string[] = [];
    if (avgContent < 60) recommendations.push('Review the key concepts for each question type before practicing again');
    if (avgFluency < 60) recommendations.push('Practice mock answers out loud to improve fluency and confidence');
    if (overallScore < 50) recommendations.push('Start with easier difficulty and build your way up');
    if (overallScore >= 70 && overallScore < 85) recommendations.push('Try harder difficulty to challenge yourself further');
    if (overallScore >= 85) recommendations.push('Excellent work! Consider practicing with adaptive difficulty for a more dynamic experience');
    recommendations.push('Record yourself answering questions and review the recordings');
    recommendations.push('Focus on structuring answers: Introduction → Key Points → Examples → Conclusion');

    return {
        overallRating: rating,
        overallSummary: summaryParts.join(' '),
        strengths: Array.from(allStrengths).slice(0, 5),
        weaknesses: Array.from(allWeaknesses).slice(0, 5),
        recommendations: recommendations.slice(0, 5),
        questionFeedback,
    };
}
