import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  ArrowLeft, 
  Mic, 
  MicOff, 
  Clock, 
  ChevronRight,
  Brain,
  CheckCircle,
  AlertCircle
} from "lucide-react";

type InterviewStatus = "intro" | "question" | "recording" | "processing" | "feedback" | "complete";

const mockQuestions = [
  "Tell me about a challenging project you worked on and how you overcame obstacles.",
  "How do you approach learning new technologies or skills?",
  "Describe a situation where you had to work with a difficult team member.",
  "What's your process for debugging complex issues in production?",
  "Where do you see yourself professionally in five years?",
];

const InterviewSession = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const difficulty = searchParams.get("difficulty") || "adaptive";

  const [status, setStatus] = useState<InterviewStatus>("intro");
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(120);
  const [answers, setAnswers] = useState<string[]>([]);

  const totalQuestions = mockQuestions.length;
  const progress = ((currentQuestion) / totalQuestions) * 100;

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (status === "recording" && timeRemaining > 0) {
      timer = setInterval(() => {
        setTimeRemaining((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [status, timeRemaining]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleStart = () => {
    setStatus("question");
  };

  const handleStartRecording = () => {
    setIsRecording(true);
    setStatus("recording");
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    setStatus("processing");
    
    // Simulate processing
    setTimeout(() => {
      setAnswers([...answers, "Sample answer recorded"]);
      if (currentQuestion < totalQuestions - 1) {
        setStatus("feedback");
      } else {
        setStatus("complete");
      }
    }, 2000);
  };

  const handleNextQuestion = () => {
    setCurrentQuestion(currentQuestion + 1);
    setTimeRemaining(120);
    setStatus("question");
  };

  const handleFinish = () => {
    navigate("/dashboard/candidate");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 h-16 flex items-center justify-between px-4 sm:px-6 border-b border-border bg-background/80 backdrop-blur-lg">
        <Button variant="ghost" onClick={() => navigate("/dashboard/candidate")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Exit Interview
        </Button>
        
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary">
            <Brain className="w-4 h-4 text-indigo" />
            <span className="text-sm font-medium capitalize">{difficulty}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              Question {currentQuestion + 1} of {totalQuestions}
            </span>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="h-1 bg-secondary">
        <div 
          className="h-full bg-indigo transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-3xl">
        {/* Intro Screen */}
        {status === "intro" && (
          <Card className="animate-fade-in">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-indigo-muted flex items-center justify-center mx-auto mb-6">
                <Brain className="w-8 h-8 text-indigo" />
              </div>
              <h1 className="text-2xl font-bold text-foreground mb-3">
                Mock Interview Session
              </h1>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                You'll be asked {totalQuestions} questions. Each response has a 2-minute time limit. 
                Speak clearly and take your time to provide thoughtful answers.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span>~{totalQuestions * 2} minutes</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mic className="w-4 h-4" />
                  <span>Audio recording</span>
                </div>
              </div>
              <Button variant="hero" size="lg" onClick={handleStart}>
                Begin Interview
                <ChevronRight className="w-5 h-5 ml-1" />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Question Display */}
        {(status === "question" || status === "recording") && (
          <div className="space-y-8 animate-fade-in">
            <Card>
              <CardContent className="p-8">
                <div className="text-xs font-medium text-indigo mb-3">
                  QUESTION {currentQuestion + 1}
                </div>
                <h2 className="text-xl font-semibold text-foreground leading-relaxed">
                  {mockQuestions[currentQuestion]}
                </h2>
              </CardContent>
            </Card>

            {/* Recording Controls */}
            <div className="text-center">
              {status === "question" && (
                <Button 
                  variant="accent" 
                  size="xl" 
                  onClick={handleStartRecording}
                  className="group"
                >
                  <Mic className="w-5 h-5 mr-2" />
                  Start Recording
                </Button>
              )}

              {status === "recording" && (
                <div className="space-y-6">
                  <div className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-destructive/10 border border-destructive/20">
                    <div className="w-3 h-3 rounded-full bg-destructive animate-pulse" />
                    <span className="text-sm font-medium text-destructive">Recording</span>
                    <span className="text-sm text-muted-foreground">
                      {formatTime(timeRemaining)}
                    </span>
                  </div>
                  <div>
                    <Button 
                      variant="hero" 
                      size="lg" 
                      onClick={handleStopRecording}
                    >
                      <MicOff className="w-5 h-5 mr-2" />
                      Stop & Submit
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Processing */}
        {status === "processing" && (
          <Card className="animate-fade-in">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mx-auto mb-6">
                <div className="w-8 h-8 border-2 border-indigo border-t-transparent rounded-full animate-spin" />
              </div>
              <h2 className="text-xl font-semibold text-foreground mb-2">
                Analyzing Your Response
              </h2>
              <p className="text-muted-foreground">
                AI is evaluating your answer for semantic relevance and fluency...
              </p>
            </CardContent>
          </Card>
        )}

        {/* Feedback */}
        {status === "feedback" && (
          <div className="space-y-6 animate-fade-in">
            <Card>
              <CardContent className="p-8">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">Response Recorded</h3>
                    <p className="text-sm text-muted-foreground">
                      Your answer has been analyzed. In mock mode, here's your feedback:
                    </p>
                  </div>
                </div>

                <div className="space-y-4 p-4 rounded-lg bg-secondary/50">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Relevance</span>
                      <span className="text-sm text-foreground">85%</span>
                    </div>
                    <Progress value={85} className="h-2" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Fluency</span>
                      <span className="text-sm text-foreground">78%</span>
                    </div>
                    <Progress value={78} className="h-2" />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Engagement</span>
                      <span className="text-sm text-foreground">82%</span>
                    </div>
                    <Progress value={82} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="text-center">
              <Button variant="hero" size="lg" onClick={handleNextQuestion}>
                Next Question
                <ChevronRight className="w-5 h-5 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Complete */}
        {status === "complete" && (
          <Card className="animate-fade-in">
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-8 h-8 text-emerald-600" />
              </div>
              <h1 className="text-2xl font-bold text-foreground mb-3">
                Interview Complete!
              </h1>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Great job! You've completed all {totalQuestions} questions. 
                Your detailed performance report is now available.
              </p>

              <div className="p-6 rounded-xl bg-secondary/50 mb-8 max-w-sm mx-auto">
                <div className="text-4xl font-bold text-foreground mb-2">82%</div>
                <div className="text-sm text-muted-foreground">Overall Score</div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button variant="hero" size="lg" onClick={handleFinish}>
                  View Full Report
                </Button>
                <Button variant="outline" size="lg" onClick={() => {
                  setStatus("intro");
                  setCurrentQuestion(0);
                  setAnswers([]);
                }}>
                  Try Again
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
};

export default InterviewSession;
