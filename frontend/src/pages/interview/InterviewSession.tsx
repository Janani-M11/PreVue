import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Sparkles,
  Video,
  BarChart3,
  AlertCircle,
  CheckCircle,
  Shield,
  CameraOff,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useMockInterview } from '@/hooks/use-mock-interview';
import VideoRecorder from '@/components/interview/VideoRecorder';
import QuestionFeedback from '@/components/interview/QuestionFeedback';
import TabSwitchGuard from '@/components/interview/TabSwitchGuard';
import FaceDetectionGuard from '@/components/interview/FaceDetectionGuard';

const InterviewSession = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id || null);
    });
  }, []);


  const initialDifficulty = searchParams.get('difficulty') || 'medium';
  const initialRole = searchParams.get('role') || '';

  const [roleInput, setRoleInput] = useState(initialRole);
  const [selectedDifficulty, setSelectedDifficulty] = useState(initialDifficulty);
  const [selectedQuestionMode, setSelectedQuestionMode] = useState<'static' | 'dynamic' | 'mixed'>('dynamic');

  const {
    sessionType,
    phase,
    sessionId,
    currentQuestion,
    currentQuestionIndex,
    totalQuestions,
    currentDifficulty,
    isAdaptive,
    currentEvaluation,
    currentVideoUrl,
    error,
    isLoading,
    progress,
    engagementData,
    startInterview,
    startRecruiterInterview,
    loadSession,
    submitRecording,
    nextQuestion,
    completeInterview,
    setPhase,
    updateEngagement,
  } = useMockInterview();

  // Auto-load session from URL (e.g. resume-based interview redirect)
  const initialSessionId = searchParams.get('sessionId');
  const recruiterInterviewId = searchParams.get('interviewId');
  useEffect(() => {
    if (initialSessionId && userId && phase === 'setup') {
      loadSession(initialSessionId, userId);
    }
  }, [initialSessionId, userId, phase, loadSession]);

  const difficulties = [
    { id: 'easy', label: 'Easy', emoji: '🟢' },
    { id: 'medium', label: 'Medium', emoji: '🟡' },
    { id: 'hard', label: 'Hard', emoji: '🔴' },
    { id: 'adaptive', label: 'Adaptive', emoji: '🤖' },
  ];

  // Is interview actively running?
  const isInterviewActive = ['ready', 'recording', 'uploading', 'evaluating', 'feedback'].includes(phase);

  const handleStartInterview = async () => {
    if (!userId) return;
    if (recruiterInterviewId) {
      await startRecruiterInterview(recruiterInterviewId, userId);
    } else {
      await startInterview(userId, roleInput || 'General', selectedDifficulty, selectedQuestionMode);
    }
  };

  const handleRecordingComplete = async (
    videoBlob: Blob,
    audioBlob: Blob,
    durationSeconds: number,
    transcript: string
  ) => {
    await submitRecording(videoBlob, audioBlob, durationSeconds, transcript);
  };

  const handleNextQuestion = async () => {
    setShowSolution(false); // Reset solution view for next question
    if (currentQuestionIndex + 1 >= totalQuestions) {
      completeInterview();
    } else {
      await nextQuestion();
    }
  };

  // Tab switch violation handler
  const handleTabViolation = useCallback((data: { tabSwitchCount: number; blurCount: number; totalAwaySeconds: number }) => {
    updateEngagement({
      tabSwitchCount: data.tabSwitchCount,
      blurCount: data.blurCount,
      totalAwaySeconds: data.totalAwaySeconds,
    });
  }, [updateEngagement]);

  // Auto-exit when too many tab switches
  const handleAutoExit = useCallback(() => {
    completeInterview();
  }, [completeInterview]);

  // Camera absence handler
  const handleCameraAbsence = useCallback((count: number) => {
    updateEngagement({ cameraAbsenceCount: count });
  }, [updateEngagement]);

  // Camera status change handler
  const handleCameraStatusChange = useCallback((isActive: boolean) => {
    setIsCameraActive(isActive);
  }, []);

  // Fix: navigate in useEffect instead of during render
  useEffect(() => {
    if (phase === 'complete' && sessionId) {
      navigate(`/dashboard/candidate/interview/results/${sessionId}`, {
        state: { engagementData },
      });
    }
  }, [phase, sessionId, navigate, engagementData]);

  // ── SETUP PHASE ──
  const renderSetup = () => (
    <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-indigo/10 mb-6">
          <Sparkles className="w-10 h-10 text-indigo" />
        </div>
        <h1 className="text-3xl font-bold text-foreground mb-3">
          AI Mock Interview
        </h1>
        <p className="text-muted-foreground max-w-md mx-auto">
          Practice with AI-powered feedback. Your responses are recorded, transcribed in real-time,
          and evaluated with detailed scoring — <strong>100% free</strong>.
        </p>
      </div>

      {/* Monitoring notice */}
      <div className="flex items-center gap-3 p-4 rounded-xl bg-indigo/5 border border-indigo/10">
        <Shield className="w-5 h-5 text-indigo shrink-0" />
        <p className="text-sm text-muted-foreground">
          <strong className="text-foreground">Proctoring enabled:</strong> Tab switching, window focus, and camera presence are monitored during the interview.
        </p>
      </div>

      {!recruiterInterviewId ? (
        <>
          {/* Role Input */}
          <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
            <CardContent className="p-6">
              <label className="text-sm font-semibold text-foreground mb-3 block">
                Target Role
              </label>
              <Input
                placeholder="e.g., Frontend Developer, Product Manager, Data Scientist"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                className="text-base h-12"
              />
            </CardContent>
          </Card>

          {/* Difficulty Selection */}
          <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
            <CardContent className="p-6">
              <label className="text-sm font-semibold text-foreground mb-3 block">
                Difficulty Level
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {difficulties.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setSelectedDifficulty(d.id)}
                    className={`p-4 rounded-xl border-2 transition-all text-center ${selectedDifficulty === d.id
                      ? 'border-indigo bg-indigo/5 shadow-glow'
                      : 'border-border hover:border-indigo/30 bg-secondary/30'
                      }`}
                  >
                    <span className="text-2xl block mb-1">{d.emoji}</span>
                    <span className="text-sm font-semibold">{d.label}</span>
                  </button>
                ))}
              </div>
              {selectedDifficulty === 'adaptive' && (
                <p className="text-xs text-muted-foreground mt-3 bg-indigo/5 rounded-lg p-3">
                  🤖 Adaptive mode starts at Medium and adjusts based on your performance.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Question Mode Selection */}
          <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
            <CardContent className="p-6">
              <label className="text-sm font-semibold text-foreground mb-3 block">
                Question Mode
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'dynamic' as const, label: 'AI Generated', emoji: '🤖', desc: 'Unique AI questions every time' },
                  { id: 'static' as const, label: 'Static', emoji: '📋', desc: 'Pre-defined question bank' },
                  { id: 'mixed' as const, label: 'Mixed', emoji: '🔀', desc: 'Blend of static + AI' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setSelectedQuestionMode(m.id)}
                    className={`p-4 rounded-xl border-2 transition-all text-center ${selectedQuestionMode === m.id
                      ? 'border-indigo bg-indigo/5 shadow-glow'
                      : 'border-border hover:border-indigo/30 bg-secondary/30'
                      }`}
                  >
                    <span className="text-2xl block mb-1">{m.emoji}</span>
                    <span className="text-sm font-semibold block">{m.label}</span>
                    <span className="text-[10px] text-muted-foreground block mt-1">{m.desc}</span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      ) : (
        <Card className="border-emerald-500/20 bg-emerald-500/5 backdrop-blur-md">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mt-4 mb-2">
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Assigned Interview</h2>
            <p className="text-sm text-emerald-600 font-medium">
              You have been invited to complete this interview. The settings and questions have been pre-configured by your recruiter.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-center">
        <Button variant="accent" size="xl" onClick={handleStartInterview} disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Setting up...
            </>
          ) : (
            <>
              <Video className="w-5 h-5 mr-2" />
              Begin Interview
            </>
          )}
        </Button>
      </div>
    </div>
  );

  // ── QUESTION PHASE (ready / recording) ──
  const renderQuestion = () => (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Camera blocked gate */}
      {!isCameraActive && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20">
          <CameraOff className="w-5 h-5 text-red-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-red-600">Camera is required</p>
            <p className="text-xs text-muted-foreground">
              Please enable your camera to proceed with the interview. The recording button is disabled until your camera is active.
            </p>
          </div>
        </div>
      )}

      {/* Question Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo/10 flex items-center justify-center text-indigo font-bold">
            {currentQuestionIndex + 1}
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </p>
            <Progress value={progress} className="w-32 h-1.5 mt-1" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="capitalize bg-indigo/10 text-indigo border-none">
            {currentDifficulty}
          </Badge>
          {isAdaptive && (
            <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-none text-[10px]">
              🤖 Adaptive
            </Badge>
          )}
          {engagementData.tabSwitchCount > 0 && (
            <Badge variant="secondary" className="bg-red-500/10 text-red-600 border-none text-[10px]">
              ⚠ {engagementData.tabSwitchCount} violation{engagementData.tabSwitchCount > 1 ? 's' : ''}
            </Badge>
          )}
        </div>
      </div>

      {/* Question Text */}
      <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
        <CardContent className="p-8">
          <p className="text-lg font-semibold text-foreground leading-relaxed">
            {currentQuestion?.questionText}
          </p>
          {currentQuestion?.questionType && (
            <Badge variant="secondary" className="mt-4 capitalize text-xs">
              {currentQuestion.questionType}
            </Badge>
          )}
        </CardContent>
      </Card>

      {/* Video Recorder with Web Speech API */}
      <VideoRecorder
        onRecordingComplete={handleRecordingComplete}
        isSubmitting={phase === 'uploading' || phase === 'evaluating'}
        maxDurationSeconds={120}
        disableRecording={!isCameraActive}
        videoRef={videoPreviewRef}
      />
    </div>
  );

  // ── PROCESSING PHASE (uploading / evaluating) ──
  const renderProcessing = () => (
    <div className="max-w-md mx-auto text-center space-y-6 animate-fade-in py-12">
      <div className="flex items-center justify-center">
        <div className="relative">
          <div className="w-20 h-20 rounded-2xl bg-indigo/10 flex items-center justify-center">
            <Loader2 className="w-10 h-10 text-indigo animate-spin" />
          </div>
          <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-indigo flex items-center justify-center">
            <BarChart3 className="w-3 h-3 text-white" />
          </div>
        </div>
      </div>
      <div>
        <h3 className="text-xl font-bold text-foreground mb-2">
          {phase === 'uploading' ? 'Uploading Recording...' : 'Analyzing Response...'}
        </h3>
        <p className="text-muted-foreground text-sm">
          {phase === 'uploading'
            ? 'Uploading your video for storage.'
            : 'Evaluating content, keywords, and fluency using NLP analysis.'}
        </p>
      </div>
      <div className="flex flex-col gap-2 max-w-xs mx-auto">
        <div className="flex items-center gap-3 text-sm">
          <CheckCircle className={`w-4 h-4 ${phase !== 'uploading' ? 'text-emerald-600' : 'text-muted-foreground/30'}`} />
          <span className={phase !== 'uploading' ? 'text-foreground' : 'text-muted-foreground'}>
            Video uploaded
          </span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <CheckCircle className={`w-4 h-4 ${phase === 'evaluating' ? 'text-emerald-600' : 'text-muted-foreground/30'}`} />
          <span className={phase === 'evaluating' ? 'text-foreground' : 'text-muted-foreground'}>
            Transcript captured (Web Speech API)
          </span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Loader2 className={`w-4 h-4 ${phase === 'evaluating' ? 'text-indigo animate-spin' : 'text-muted-foreground/30'}`} />
          <span className={phase === 'evaluating' ? 'text-foreground' : 'text-muted-foreground'}>
            Evaluating with TF-IDF analysis
          </span>
        </div>
      </div>
    </div>
  );

  // ── FEEDBACK PHASE ──
  const renderFeedback = () => (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </p>
            <Progress value={progress} className="w-32 h-1.5 mt-1" />
          </div>
        </div>
      </div>

      {sessionType === 'recruiter' ? (
        <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">Response Recorded</h3>
            <p className="text-muted-foreground">
              Your answer has been saved successfully. Please proceed to the next question.
            </p>
          </CardContent>
        </Card>
      ) : currentEvaluation ? (
        <QuestionFeedback
          evaluation={currentEvaluation}
          questionText={currentQuestion?.questionText || ''}
          videoUrl={currentVideoUrl}
        />
      ) : (
        <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-3" />
            <p className="text-muted-foreground">
              {error || 'Evaluation could not be completed. Your recording was saved.'}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col items-center gap-6 pt-4">
        {/* Reveal Solution / Keywords (Post-answer) */}
        {sessionType !== 'recruiter' && (
          !showSolution ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSolution(true)}
              className="text-xs border-indigo/20 text-indigo hover:bg-indigo/5"
            >
              Reveal Expected Keywords / Solution
            </Button>
          ) : (
            <div className="w-full max-w-2xl p-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <p className="text-sm font-bold text-emerald-700">Expected Response Keywords</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {currentQuestion?.expectedKeywords?.map((keyword, i) => (
                  <Badge key={i} variant="secondary" className="bg-emerald-500/10 text-emerald-700 border-none capitalize font-medium">
                    {keyword}
                  </Badge>
                ))}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSolution(false)}
                className="mt-4 text-[10px] text-muted-foreground hover:text-foreground h-auto p-0"
              >
                Hide Solution
              </Button>
            </div>
          )
        )}

        <Button variant="accent" size="lg" onClick={handleNextQuestion} disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
          ) : (
            <ArrowRight className="w-5 h-5 mr-2" />
          )}
          {currentQuestionIndex + 1 >= totalQuestions ? 'View Results' : 'Next Question'}
        </Button>
      </div>
    </div>
  );

  // ── COMPLETE PHASE — just show a loader (navigation handled in useEffect) ──
  const renderComplete = () => (
    <div className="max-w-md mx-auto text-center space-y-6 py-12">
      <Loader2 className="w-8 h-8 animate-spin text-indigo mx-auto" />
      <p className="text-muted-foreground">Loading your results...</p>
    </div>
  );

  // ── Phase Router ──
  const renderPhase = () => {
    switch (phase) {
      case 'setup':
        return renderSetup();
      case 'ready':
      case 'recording':
        return renderQuestion();
      case 'uploading':
      case 'evaluating':
        return renderProcessing();
      case 'feedback':
        return renderFeedback();
      case 'complete':
        return renderComplete();
      default:
        return renderSetup();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Tab Switch Guard */}
      <TabSwitchGuard
        isActive={isInterviewActive}
        maxViolations={3}
        onViolation={handleTabViolation}
        onAutoExit={handleAutoExit}
      />

      {/* Face Detection Guard */}
      <FaceDetectionGuard
        videoRef={videoPreviewRef}
        isActive={phase === 'recording' || phase === 'ready'}
        onAlert={handleCameraAbsence}
        onCameraStatusChange={handleCameraStatusChange}
      />

      {/* Header */}
      <header className="sticky top-0 z-40 h-16 flex items-center justify-between px-4 sm:px-6 border-b border-border bg-background/80 backdrop-blur-lg">
        <Button variant="ghost" onClick={() => navigate('/dashboard/candidate')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Exit Interview
        </Button>
        {phase !== 'setup' && currentQuestion && (
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">
              {roleInput || 'General'} · Mock Interview
            </span>
            <Badge variant="secondary" className="bg-indigo/10 text-indigo border-none capitalize">
              {currentDifficulty}
            </Badge>
          </div>
        )}
      </header>

      {/* Error Banner */}
      {error && (
        <div className="bg-destructive/10 border-b border-destructive/20 px-4 py-3 text-center">
          <p className="text-sm text-destructive font-medium flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {error}
          </p>
        </div>
      )}

      <main className="container mx-auto px-4 py-8">
        {renderPhase()}
      </main>
    </div>
  );
};

export default InterviewSession;
