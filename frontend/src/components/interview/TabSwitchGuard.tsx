import { useEffect, useRef, useState, useCallback } from 'react';
import { AlertTriangle, EyeOff, XCircle } from 'lucide-react';

interface TabSwitchGuardProps {
    isActive: boolean;
    maxViolations?: number;
    onViolation?: (data: { tabSwitchCount: number; blurCount: number; totalAwaySeconds: number }) => void;
    onAutoExit?: () => void;
}

/**
 * Tab Switching Prevention & Monitoring.
 * - Full-screen warning that stays visible for 5 seconds after returning
 * - Auto-exits interview after maxViolations (default: 3) tab switches
 */
const TabSwitchGuard = ({
    isActive,
    maxViolations = 3,
    onViolation,
    onAutoExit,
}: TabSwitchGuardProps) => {
    const [showWarning, setShowWarning] = useState(false);
    const [isCurrentlyAway, setIsCurrentlyAway] = useState(false);
    const [tabSwitchCount, setTabSwitchCount] = useState(0);
    const [blurCount, setBlurCount] = useState(0);
    const [autoExited, setAutoExited] = useState(false);
    const awayStartRef = useRef<number | null>(null);
    const totalAwayRef = useRef(0);
    const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleVisibilityChange = useCallback(() => {
        if (!isActive || autoExited) return;

        if (document.hidden) {
            // User left the tab
            setIsCurrentlyAway(true);
            setShowWarning(true);
            if (hideTimerRef.current) {
                clearTimeout(hideTimerRef.current);
                hideTimerRef.current = null;
            }
            setTabSwitchCount(prev => prev + 1);
            awayStartRef.current = Date.now();
        } else {
            // User returned — keep warning visible for 5 seconds
            setIsCurrentlyAway(false);
            if (awayStartRef.current) {
                totalAwayRef.current += (Date.now() - awayStartRef.current) / 1000;
                awayStartRef.current = null;
            }
            hideTimerRef.current = setTimeout(() => {
                setShowWarning(false);
            }, 5000);
        }
    }, [isActive, autoExited]);

    const handleBlur = useCallback(() => {
        if (!isActive || autoExited) return;
        setBlurCount(prev => prev + 1);
        awayStartRef.current = awayStartRef.current || Date.now();
    }, [isActive, autoExited]);

    const handleFocus = useCallback(() => {
        if (awayStartRef.current) {
            totalAwayRef.current += (Date.now() - awayStartRef.current) / 1000;
            awayStartRef.current = null;
        }
    }, []);

    // Prevent accidental page close
    const handleBeforeUnload = useCallback((e: BeforeUnloadEvent) => {
        if (!isActive) return;
        e.preventDefault();
        e.returnValue = 'You have an active interview session. Are you sure you want to leave?';
    }, [isActive]);

    useEffect(() => {
        if (!isActive) return;

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleBlur);
        window.addEventListener('focus', handleFocus);
        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('focus', handleFocus);
            window.removeEventListener('beforeunload', handleBeforeUnload);
            if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        };
    }, [isActive, handleVisibilityChange, handleBlur, handleFocus, handleBeforeUnload]);
        
    // Report violations to parent                                         
    useEffect(() => {
        if (onViolation && isActive) {
            onViolation({
                tabSwitchCount,
                blurCount,
                totalAwaySeconds: Math.round(totalAwayRef.current),
            });
        }
    }, [tabSwitchCount, blurCount, onViolation, isActive]);

    // Auto-exit after max violations
    useEffect(() => {
        if (tabSwitchCount >= maxViolations && !autoExited && isActive) {
            setAutoExited(true);
            setShowWarning(true);
            // Give user 3 seconds to see the final warning then exit
            setTimeout(() => {
                onAutoExit?.();
            }, 3000);
        }
    }, [tabSwitchCount, maxViolations, autoExited, isActive, onAutoExit]);

    if (!showWarning) return null;

    const isTerminal = tabSwitchCount >= maxViolations;

    return (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center animate-in fade-in duration-200">
            <div className="text-center space-y-6 max-w-md p-8">
                <div className={`inline-flex items-center justify-center w-20 h-20 rounded-2xl mx-auto ${isTerminal ? 'bg-red-600/30' : 'bg-destructive/20'
                    }`}>
                    {isTerminal ? (
                        <XCircle className="w-10 h-10 text-red-500" />
                    ) : (
                        <AlertTriangle className="w-10 h-10 text-destructive" />
                    )}
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-white mb-2">
                        {isTerminal
                            ? '🚫 Interview Terminated'
                            : '⚠️ Tab Switch Detected!'}
                    </h2>
                    <p className="text-white/70 leading-relaxed">
                        {isTerminal
                            ? `You have switched tabs ${maxViolations} times. Your interview session is being terminated due to excessive violations. Your answers so far have been saved.`
                            : isCurrentlyAway
                                ? 'You have navigated away from the interview window. Return immediately to continue.'
                                : 'Tab switch detected and recorded. This will affect your engagement score.'}
                    </p>
                </div>
                <div className="flex items-center gap-4 justify-center text-sm">
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${isTerminal ? 'bg-red-500/20' : 'bg-white/10'
                        }`}>
                        <EyeOff className="w-4 h-4 text-red-400" />
                        <span className="text-white/80">
                            {tabSwitchCount} / {maxViolations} violations
                        </span>
                    </div>
                </div>
                {!isTerminal && !isCurrentlyAway && (
                    <p className="text-xs text-white/50">
                        This warning will dismiss shortly. {maxViolations - tabSwitchCount} violation{maxViolations - tabSwitchCount !== 1 ? 's' : ''} remaining before auto-termination.
                    </p>
                )}
                {isTerminal && (
                    <p className="text-xs text-red-400 animate-pulse">
                        Redirecting to results...
                    </p>
                )}
            </div>
        </div>
    );
};

export default TabSwitchGuard;
export type { TabSwitchGuardProps };
