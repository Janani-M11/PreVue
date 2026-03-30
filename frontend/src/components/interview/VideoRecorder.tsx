import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, Video, AlertCircle, AlertTriangle } from 'lucide-react';

interface VideoRecorderProps {
    onRecordingComplete: (videoBlob: Blob, audioBlob: Blob, durationSeconds: number, transcript: string) => void;
    isSubmitting?: boolean;
    maxDurationSeconds?: number;
    disableRecording?: boolean;
    videoRef?: React.RefObject<HTMLVideoElement>;
}

// Check Web Speech API support
const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

const VideoRecorder = ({
    onRecordingComplete,
    isSubmitting = false,
    maxDurationSeconds = 120,
    disableRecording = false,
    videoRef: externalVideoRef,
}: VideoRecorderProps) => {
    const [isRecording, setIsRecording] = useState(false);
    const [hasPermission, setHasPermission] = useState(false);
    const [permissionError, setPermissionError] = useState<string | null>(null);
    const [timeElapsed, setTimeElapsed] = useState(0);
    const [liveTranscript, setLiveTranscript] = useState('');
    const [speechSupported] = useState(!!SpeechRecognitionAPI);

    const videoRef = useRef<HTMLVideoElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const audioChunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const startTimeRef = useRef<number>(0);
    const audioRecorderRef = useRef<MediaRecorder | null>(null);
    const recognitionRef = useRef<any>(null);
    const transcriptRef = useRef<string>('');

    // Request camera/mic permissions
    const requestPermissions = useCallback(async () => {
        try {
            setPermissionError(null);
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
                audio: true,
            });

            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setHasPermission(true);
        } catch (err: any) {
            console.error('Media permission error:', err);
            setPermissionError(
                err.name === 'NotAllowedError'
                    ? 'Camera and microphone access was denied. Please allow access in your browser settings.'
                    : 'Could not access camera/microphone. Please check your device.'
            );
        }
    }, []);

    useEffect(() => {
        requestPermissions();
        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
            if (timerRef.current) clearInterval(timerRef.current);
            if (recognitionRef.current) {
                try { recognitionRef.current.stop(); } catch { }
            }
        };
    }, [requestPermissions]);

    // Update external videoRef when internal ref changes
    useEffect(() => {
        if (externalVideoRef && videoRef.current) {
            // @ts-ignore - assigning ref to ref
            externalVideoRef.current = videoRef.current;
        }
    }, [externalVideoRef]);

    // Auto-stop at max duration
    useEffect(() => {
        if (isRecording && timeElapsed >= maxDurationSeconds) {
            stopRecording();
        }
    }, [isRecording, timeElapsed, maxDurationSeconds]);

    const startRecording = useCallback(() => {
        if (!streamRef.current) return;

        chunksRef.current = [];
        audioChunksRef.current = [];
        transcriptRef.current = '';
        setLiveTranscript('');
        setTimeElapsed(0);
        startTimeRef.current = Date.now();

        // ── Web Speech API (FREE transcription) ──
        if (SpeechRecognitionAPI) {
            const recognition = new SpeechRecognitionAPI();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'en-US';

            let finalTranscript = '';

            recognition.onresult = (event: any) => {
                let interim = '';
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const result = event.results[i];
                    if (result.isFinal) {
                        finalTranscript += result[0].transcript + ' ';
                    } else {
                        interim += result[0].transcript;
                    }
                }
                transcriptRef.current = finalTranscript;
                setLiveTranscript(finalTranscript + interim);
            };

            recognition.onerror = (event: any) => {
                console.warn('Speech recognition error:', event.error);
                // Don't stop recording — just note the error
                if (event.error === 'no-speech') {
                    // This is normal — user is thinking
                }
            };

            recognition.onend = () => {
                // Auto-restart if still recording (speech recognition stops periodically)
                if (isRecording && recognitionRef.current) {
                    try { recognition.start(); } catch { }
                }
            };

            recognitionRef.current = recognition;
            recognition.start();
        }

        // ── Video recorder (video + audio) ──
        const videoRecorder = new MediaRecorder(streamRef.current, {
            mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
                ? 'video/webm;codecs=vp9,opus'
                : 'video/webm',
        });

        videoRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunksRef.current.push(e.data);
        };

        mediaRecorderRef.current = videoRecorder;
        videoRecorder.start(1000);

        // ── Separate audio-only recorder ──
        const audioStream = new MediaStream(streamRef.current.getAudioTracks());
        const audioRecorder = new MediaRecorder(audioStream, {
            mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : 'audio/webm',
        });
        audioRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };
        audioRecorderRef.current = audioRecorder;
        audioRecorder.start(1000);

        // Timer
        timerRef.current = setInterval(() => {
            setTimeElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000));
        }, 1000);

        setIsRecording(true);
    }, []);

    const stopRecording = useCallback(() => {
        const durationSeconds = (Date.now() - startTimeRef.current) / 1000;

        // Stop speech recognition
        if (recognitionRef.current) {
            try { recognitionRef.current.stop(); } catch { }
            recognitionRef.current = null;
        }

        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }

        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.onstop = () => {
                const videoBlob = new Blob(chunksRef.current, { type: 'video/webm' });
                const finalTranscript = transcriptRef.current.trim();

                if (audioRecorderRef.current && audioRecorderRef.current.state !== 'inactive') {
                    audioRecorderRef.current.stop();
                    audioRecorderRef.current.onstop = () => {
                        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                        onRecordingComplete(videoBlob, audioBlob, durationSeconds, finalTranscript);
                    };
                } else {
                    onRecordingComplete(videoBlob, videoBlob, durationSeconds, finalTranscript);
                }
            };
        }

        setIsRecording(false);
    }, [onRecordingComplete]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const timeRemaining = maxDurationSeconds - timeElapsed;

    // ── Permission Error ──
    if (permissionError) {
        return (
            <div className="flex flex-col items-center gap-4 p-8">
                <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center">
                    <AlertCircle className="w-8 h-8 text-destructive" />
                </div>
                <p className="text-center text-muted-foreground max-w-sm">{permissionError}</p>
                <Button variant="outline" onClick={requestPermissions}>
                    Try Again
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Browser compatibility warning */}
            {!speechSupported && (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                    <p className="text-sm text-amber-700 dark:text-amber-400">
                        Speech recognition is not supported in your browser. Please use Chrome or Edge for transcription.
                        Your recording will still be saved.
                    </p>
                </div>
            )}

            {/* Live preview */}
            <div className="relative rounded-2xl overflow-hidden bg-black aspect-video max-w-2xl mx-auto border border-border">
                <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                />

                {/* Recording indicator */}
                {isRecording && (
                    <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                        <span className="text-xs font-medium text-white">REC</span>
                    </div>
                )}

                {/* Timer */}
                {isRecording && (
                    <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm">
                        <span className={`text-xs font-mono font-bold ${timeRemaining <= 10 ? 'text-red-400' : 'text-white'}`}>
                            {formatTime(timeRemaining)}
                        </span>
                    </div>
                )}

                {/* No permission overlay */}
                {!hasPermission && !permissionError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                        <div className="text-center text-white space-y-2">
                            <Video className="w-8 h-8 mx-auto opacity-50" />
                            <p className="text-sm opacity-70">Requesting camera access...</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Live transcript preview */}
            {isRecording && liveTranscript && (
                <div className="max-w-2xl mx-auto p-4 rounded-xl bg-secondary/30 border border-border">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                        📝 Live Transcript
                    </p>
                    <p className="text-sm text-foreground leading-relaxed">
                        {liveTranscript}
                    </p>
                </div>
            )}

            {/* Controls */}
            <div className="flex justify-center">
                {!isRecording ? (
                    <Button
                        variant="accent"
                        size="xl"
                        onClick={startRecording}
                        disabled={!hasPermission || isSubmitting || disableRecording}
                        className="group"
                    >
                        <Mic className="w-5 h-5 mr-2" />
                        Start Recording
                    </Button>
                ) : (
                    <div className="flex flex-col items-center gap-4">
                        <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-destructive/10 border border-destructive/20">
                            <div className="w-3 h-3 rounded-full bg-destructive animate-pulse" />
                            <span className="text-sm font-medium text-destructive">Recording</span>
                            <span className="text-sm text-muted-foreground">{formatTime(timeElapsed)}</span>
                        </div>
                        <Button variant="hero" size="lg" onClick={stopRecording}>
                            <MicOff className="w-5 h-5 mr-2" />
                            Stop & Submit
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VideoRecorder;
