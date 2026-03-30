/**
 * Adaptive difficulty logic for mock interviews.
 * Adjusts difficulty based on the candidate's running performance.
 */

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

const DIFFICULTY_ORDER: DifficultyLevel[] = ['easy', 'medium', 'hard'];

/**
 * Determine the next difficulty level based on the latest total_score.
 */
export function getNextDifficulty(
    currentDifficulty: DifficultyLevel,
    totalScore: number
): DifficultyLevel {
    const currentIndex = DIFFICULTY_ORDER.indexOf(currentDifficulty);

    if (totalScore >= 75) {
        // Increase difficulty
        return DIFFICULTY_ORDER[Math.min(currentIndex + 1, DIFFICULTY_ORDER.length - 1)];
    } else if (totalScore < 50) {
        // Decrease difficulty
        return DIFFICULTY_ORDER[Math.max(currentIndex - 1, 0)];
    }
    // Maintain
    return currentDifficulty;
}

/**
 * For adaptive mode: determine starting difficulty.
 */
export function getInitialDifficulty(): DifficultyLevel {
    return 'medium';
}
