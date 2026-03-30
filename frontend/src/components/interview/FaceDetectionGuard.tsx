import { useEffect, useRef, useState, useCallback } from 'react';
import { Camera, CameraOff, AlertTriangle } from 'lucide-react';

interface FaceDetectionGuardProps {
    videoRef: React.RefObject<HTMLVideoElement>;
    isActive: boolean;
    onAlert?: (cameraAbsenceCount: number) => void;
    onCameraStatusChange?: (isCameraActive: boolean) => void;
}

/**
 * Camera Stream Monitoring (FREE — no ML).
 * 
 * Two modes of detection:
 * 1. Pre-interview: Checks if camera stream is available at all
 * 2. During interview: Periodically samples video frames for black/blank frames
 * 
 * Reports camera status to parent for gating the interview start.
 */
const FaceDetectionGuard = ({
    videoRef,
    isActive,
    onAlert,
    onCameraStatusChange,
}: FaceDetectionGuardProps) => {
    const [showWarning, setShowWarning] = useState(false);
    const [cameraBlocked, setCameraBlocked] = useState(false);
    const [cameraAbsenceCount, setCameraAbsenceCount] = useState(0);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const absentSinceRef = useRef<number | null>(null);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const consecutiveBlackFramesRef = useRef(0);

    // Check if the video element has an active stream
    const checkCameraStream = useCallback(() => {
        if (!videoRef.current) {
            setCameraBlocked(true);
            onCameraStatusChange?.(false);
            return;
        }

        const video = videoRef.current;
        const stream = video.srcObject as MediaStream | null;

        if (!stream) {
            setCameraBlocked(true);
            onCameraStatusChange?.(false);
            return;
        }

        const videoTracks = stream.getVideoTracks();
        const hasActiveVideoTrack = videoTracks.some(
            (track) => track.readyState === 'live' && track.enabled
        );

        setCameraBlocked(!hasActiveVideoTrack);
        onCameraStatusChange?.(hasActiveVideoTrack);
    }, [videoRef, onCameraStatusChange]);

    // Frame brightness check for detecting covered/black camera
    const checkFrame = useCallback(() => {
        if (!videoRef.current || !canvasRef.current || !isActive) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx || video.videoWidth === 0) {
            // Video not ready yet — mark as blocked
            consecutiveBlackFramesRef.current++;
            if (consecutiveBlackFramesRef.current >= 3) {
                setCameraBlocked(true);
                onCameraStatusChange?.(false);
            }
            return;
        }

        // Sample a small area for performance
        const sampleSize = 64;
        canvas.width = sampleSize;
        canvas.height = sampleSize;
        ctx.drawImage(video, 0, 0, sampleSize, sampleSize);

        const imageData = ctx.getImageData(0, 0, sampleSize, sampleSize);
        const data = imageData.data;

        // Calculate average brightness
        let totalBrightness = 0;
        let pixelCount = 0;
        for (let i = 0; i < data.length; i += 16) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            totalBrightness += (r + g + b) / 3;
            pixelCount++;
        }

        const avgBrightness = totalBrightness / pixelCount;

        // If brightness is very low (< 15), camera is likely covered or black
        const isBlackFrame = avgBrightness < 15;

        if (isBlackFrame) {
            consecutiveBlackFramesRef.current++;
            if (!absentSinceRef.current) {
                absentSinceRef.current = Date.now();
            }
            
            if (consecutiveBlackFramesRef.current >= 2) {
                setCameraBlocked(true);
                onCameraStatusChange?.(false);
            }
            
            if (Date.now() - absentSinceRef.current > 3000) {
                if (!showWarning) {
                    setShowWarning(true);
                    setCameraAbsenceCount(prev => {
                        const newCount = prev + 1;
                        onAlert?.(newCount);
                        return newCount;
                    });
                }
            }
        } else {
            consecutiveBlackFramesRef.current = 0;
            absentSinceRef.current = null;
            setShowWarning(false);
            setCameraBlocked(false);
            onCameraStatusChange?.(true);
        }
    }, [videoRef, isActive, showWarning, onAlert, onCameraStatusChange]);

    // Start monitoring
    useEffect(() => {
        if (!isActive) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            return;
        }

        // Initial check
        checkCameraStream();

        // Periodic frame check every 1.5 seconds
        intervalRef.current = setInterval(() => {
            checkCameraStream();
            checkFrame();
        }, 1500);

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [isActive, checkFrame, checkCameraStream]);

    return (
        <>
            {/* Hidden canvas for frame analysis */}
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Camera blocked banner — persistent until camera is enabled */}
            {isActive && cameraBlocked && (
                <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[90] animate-in slide-in-from-top duration-300">
                    <div className="flex items-center gap-3 px-6 py-4 rounded-xl bg-red-600/95 text-white shadow-lg shadow-red-600/30 border border-red-500/50">
                        <CameraOff className="w-6 h-6 shrink-0" />
                        <div>
                            <p className="text-sm font-bold">Camera is not active!</p>
                            <p className="text-xs text-white/80 mt-0.5">
                                Please enable your camera to continue the interview. Your camera feed is being monitored.
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Absence warning (camera was active but face disappeared) */}
            {isActive && showWarning && !cameraBlocked && (
                <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[90] animate-in slide-in-from-top duration-300">
                    <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-amber-500/90 text-white shadow-lg shadow-amber-500/25">
                        <AlertTriangle className="w-5 h-5 shrink-0" />
                        <div>
                            <p className="text-sm font-semibold">Camera feed appears blank</p>
                            <p className="text-xs text-white/80">Please ensure your face is visible to the camera</p>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default FaceDetectionGuard;
export type { FaceDetectionGuardProps };
