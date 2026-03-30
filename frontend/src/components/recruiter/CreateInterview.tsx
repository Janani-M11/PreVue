import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Search,
  Check,
  AlertCircle,
  Loader2,
  Briefcase,
  FileText,
  Users,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateInterview, useQuestionBank, useCandidateSearch, useCreateQuestion } from "@/hooks/use-recruiter-dashboard";
import { useToast } from "@/hooks/use-toast";

const STEPS = [
  { icon: Briefcase, label: "Basic Info" },
  { icon: FileText, label: "Questions" },
  { icon: Users, label: "Candidates" },
  { icon: CheckCircle2, label: "Review" },
];

const CreateInterview = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const createInterview = useCreateInterview();
  const { data: questionBank = [], isLoading: loadingQuestions } = useQuestionBank();

  const [step, setStep] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [candidateInput, setCandidateInput] = useState({ email: "", name: "" });
  const [candidateSearchQuery, setCandidateSearchQuery] = useState("");
  const { data: candidateSearchResults = [], isLoading: loadingCandidatesSearch } = useCandidateSearch(candidateSearchQuery);
  const createQuestion = useCreateQuestion();
  const [showAddQuestion, setShowAddQuestion] = useState(false);
  const [newQuestion, setNewQuestion] = useState({
    text: "",
    type: "technical",
    difficulty: "medium",
    keywords: "",
  });

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    jobRole: "",
    description: "",
    difficulty: "medium",
    questionMode: "ai",
    questionCount: 5,
    deadline: "",
    presetQuestionIds: [] as string[],
    candidates: [] as Array<{ email: string; name: string }>,
  });

  const updateForm = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const addCandidate = () => {
    if (!candidateInput.email.trim()) return;
    if (formData.candidates.some((c) => c.email === candidateInput.email.trim())) {
      toast({ variant: "destructive", title: "Duplicate", description: "This email is already added." });
      return;
    }
    updateForm("candidates", [...formData.candidates, { email: candidateInput.email.trim(), name: candidateInput.name.trim() }]);
    setCandidateInput({ email: "", name: "" });
  };

  const removeCandidate = (email: string) => {
    updateForm("candidates", formData.candidates.filter((c) => c.email !== email));
  };

  const toggleQuestion = (qId: string) => {
    const ids = formData.presetQuestionIds;
    if (ids.includes(qId)) {
      updateForm("presetQuestionIds", ids.filter((id) => id !== qId));
    } else {
      updateForm("presetQuestionIds", [...ids, qId]);
    }
  };

  const filteredQuestions = questionBank.filter(
    (q: any) =>
      q.question_text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q.category || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddCustomQuestion = async () => {
    if (!newQuestion.text.trim()) return;
    try {
      const created = await createQuestion.mutateAsync({
        questionText: newQuestion.text.trim(),
        questionType: newQuestion.type,
        difficulty: newQuestion.difficulty,
        expectedKeywords: newQuestion.keywords.split(",").map(k => k.trim()).filter(Boolean),
        category: "Custom",
      });
      // Auto-select the newly created question
      updateForm("presetQuestionIds", [...formData.presetQuestionIds, created.id]);
      setNewQuestion({ text: "", type: "technical", difficulty: "medium", keywords: "" });
      setShowAddQuestion(false);
      toast({ title: "Question Added!", description: "Custom question has been created and selected." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message });
    }
  };

  const canProceed = () => {
    switch (step) {
      case 0: return formData.title.trim() && formData.jobRole.trim();
      case 1: return formData.questionMode === "ai" || formData.presetQuestionIds.length > 0;
      case 2: return formData.candidates.length > 0;
      case 3: return true;
      default: return false;
    }
  };

  const handleSubmit = async () => {
    try {
      await createInterview.mutateAsync({
        title: formData.title,
        jobRole: formData.jobRole,
        description: formData.description || undefined,
        difficulty: formData.difficulty,
        questionMode: formData.questionMode,
        questionCount: formData.questionCount,
        deadline: formData.deadline || undefined,
        presetQuestionIds: formData.questionMode !== "ai" ? formData.presetQuestionIds : undefined,
        candidates: formData.candidates,
      });

      toast({ title: "Interview Created!", description: `"${formData.title}" has been created successfully.` });
      navigate("/dashboard/recruiter/sessions");
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message || "Failed to create interview" });
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon-sm" onClick={() => navigate("/dashboard/recruiter/sessions")}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Create Interview</h1>
          <p className="text-sm text-muted-foreground">Set up an AI-conducted interview campaign</p>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={i} className="flex items-center gap-2 flex-1">
            <button
              onClick={() => i < step && setStep(i)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all w-full ${
                i === step
                  ? "bg-indigo text-indigo-foreground shadow-glow"
                  : i < step
                  ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                  : "bg-secondary text-muted-foreground"
              }`}
            >
              {i < step ? (
                <Check className="w-4 h-4" />
              ) : (
                <s.icon className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">{s.label}</span>
              <span className="sm:hidden">{i + 1}</span>
            </button>
            {i < STEPS.length - 1 && (
              <div className={`h-0.5 w-6 shrink-0 ${i < step ? "bg-emerald-500" : "bg-border"}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <Card className="border-indigo/10 bg-background/40 backdrop-blur-md">
        <CardContent className="pt-6">
          {/* Step 1: Basic Info */}
          {step === 0 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title">Interview Title *</Label>
                <Input id="title" placeholder="e.g. Senior Frontend Developer Interview" value={formData.title} onChange={(e) => updateForm("title", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="jobRole">Job Role *</Label>
                <Input id="jobRole" placeholder="e.g. Frontend Developer" value={formData.jobRole} onChange={(e) => updateForm("jobRole", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" placeholder="Describe the position and interview focus areas..." value={formData.description} onChange={(e) => updateForm("description", e.target.value)} className="min-h-[100px]" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Difficulty</Label>
                  <Select value={formData.difficulty} onValueChange={(v) => updateForm("difficulty", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                      <SelectItem value="adaptive">Adaptive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="deadline">Deadline</Label>
                  <Input id="deadline" type="date" value={formData.deadline} onChange={(e) => updateForm("deadline", e.target.value)} />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Question Setup */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Question Mode</Label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: "preset", label: "Preset", desc: "Select from question bank" },
                    { value: "ai", label: "AI Generated", desc: "AI creates questions" },
                    { value: "combined", label: "Combined", desc: "Mix preset + AI" },
                  ].map((mode) => (
                    <button
                      key={mode.value}
                      onClick={() => updateForm("questionMode", mode.value)}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${
                        formData.questionMode === mode.value
                          ? "border-indigo bg-indigo/5"
                          : "border-border hover:border-muted-foreground/30"
                      }`}
                    >
                      <p className={`text-sm font-bold ${formData.questionMode === mode.value ? "text-indigo" : "text-foreground"}`}>{mode.label}</p>
                      <p className="text-xs text-muted-foreground mt-1">{mode.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Number of Questions</Label>
                <Select value={String(formData.questionCount)} onValueChange={(v) => updateForm("questionCount", parseInt(v))}>
                  <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[3, 5, 7, 10].map((n) => (
                      <SelectItem key={n} value={String(n)}>{n} questions</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Question Bank (for preset and combined modes) */}
              {formData.questionMode !== "ai" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Select Preset Questions ({formData.presetQuestionIds.length} selected)</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowAddQuestion(!showAddQuestion)}
                      className="text-xs"
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      Create Custom Question
                    </Button>
                  </div>

                  {/* Custom Question Form */}
                  {showAddQuestion && (
                    <div className="p-4 rounded-xl border-2 border-dashed border-indigo/30 bg-indigo/5 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                      <p className="text-sm font-bold text-indigo">Create a Custom Question</p>
                      <div className="space-y-2">
                        <Textarea
                          placeholder="Type your interview question here..."
                          value={newQuestion.text}
                          onChange={(e) => setNewQuestion({ ...newQuestion, text: e.target.value })}
                          className="min-h-[80px]"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label className="text-xs">Type</Label>
                          <Select value={newQuestion.type} onValueChange={(v) => setNewQuestion({ ...newQuestion, type: v })}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="technical">Technical</SelectItem>
                              <SelectItem value="behavioral">Behavioral</SelectItem>
                              <SelectItem value="situational">Situational</SelectItem>
                              <SelectItem value="process">Process</SelectItem>
                              <SelectItem value="general">General</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Difficulty</Label>
                          <Select value={newQuestion.difficulty} onValueChange={(v) => setNewQuestion({ ...newQuestion, difficulty: v })}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="easy">Easy</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="hard">Hard</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Expected Keywords</Label>
                          <Input
                            placeholder="react, hooks, state"
                            value={newQuestion.keywords}
                            onChange={(e) => setNewQuestion({ ...newQuestion, keywords: e.target.value })}
                            className="h-8 text-xs"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setShowAddQuestion(false)}>Cancel</Button>
                        <Button
                          variant="hero"
                          size="sm"
                          onClick={handleAddCustomQuestion}
                          disabled={!newQuestion.text.trim() || createQuestion.isPending}
                        >
                          {createQuestion.isPending ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Plus className="w-3 h-3 mr-1" />}
                          Add Question
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input placeholder="Search questions..." className="pl-10" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                  </div>
                  <div className="max-h-[300px] overflow-y-auto space-y-2 pr-2">
                    {loadingQuestions ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                      </div>
                    ) : (
                      filteredQuestions.map((q: any) => (
                        <button
                          key={q.id}
                          onClick={() => toggleQuestion(q.id)}
                          className={`w-full text-left p-3 rounded-lg border transition-all ${
                            formData.presetQuestionIds.includes(q.id)
                              ? "border-indigo bg-indigo/5"
                              : "border-border hover:border-muted-foreground/30"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                              formData.presetQuestionIds.includes(q.id) ? "border-indigo bg-indigo" : "border-muted-foreground/30"
                            }`}>
                              {formData.presetQuestionIds.includes(q.id) && <Check className="w-3 h-3 text-white" />}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-foreground">{q.question_text}</p>
                              <div className="flex gap-2 mt-1">
                                <Badge variant="secondary" className="text-[10px]">{q.difficulty}</Badge>
                                <Badge variant="secondary" className="text-[10px]">{q.question_type}</Badge>
                              </div>
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Candidates */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <Label className="mb-3 block">Add Candidates</Label>
                <div className="flex flex-col gap-3">
                  <div className="flex gap-3">
                    <Input 
                      placeholder="Search existing candidate or type email..." 
                      value={candidateInput.email} 
                      onChange={(e) => {
                        setCandidateInput({ ...candidateInput, email: e.target.value });
                        setCandidateSearchQuery(e.target.value);
                      }} 
                      onKeyDown={(e) => e.key === "Enter" && addCandidate()} 
                      className="flex-1" 
                    />
                    <Input placeholder="Name (optional)" value={candidateInput.name} onChange={(e) => setCandidateInput({ ...candidateInput, name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && addCandidate()} className="w-48" />
                    <Button variant="outline" onClick={addCandidate}><Plus className="w-4 h-4" /></Button>
                  </div>
                  
                  {/* Candidates Search dropdown suggestions */}
                  {candidateInput.email.length > 0 && candidateSearchResults.length > 0 && (
                    <div className="border border-border/50 rounded-xl bg-background shadow-lg overflow-hidden border-indigo/20 max-h-[200px] overflow-y-auto">
                      <div className="px-3 py-2 bg-muted/30 border-b border-border text-xs font-semibold text-muted-foreground">
                        Existing Candidates Suggestions
                      </div>
                      {candidateSearchResults
                        .filter((u: any) => !formData.candidates.some(c => c.email.toLowerCase() === u.email.toLowerCase()))
                        .map((user: any) => (
                          <button
                             key={user.user_id}
                             onClick={() => {
                                updateForm("candidates", [...formData.candidates, { email: user.email, name: user.full_name || '' }]);
                                setCandidateInput({ email: "", name: "" });
                                setCandidateSearchQuery("");
                             }}
                             className="w-full text-left p-3 hover:bg-muted/50 flex justify-between items-center border-b border-border/50 last:border-0 transition-colors"
                          >
                             <div>
                               <p className="font-medium text-sm text-foreground">{user.full_name || 'No Name Provided'}</p>
                               <p className="text-xs text-muted-foreground">{user.email}</p>
                             </div>
                             <div className="bg-indigo/10 p-1.5 rounded-md">
                               <Plus className="w-4 h-4 text-indigo" />
                             </div>
                          </button>
                        ))
                      }
                      {candidateSearchResults.filter((u: any) => !formData.candidates.some(c => c.email.toLowerCase() === u.email.toLowerCase())).length === 0 && (
                        <div className="p-3 text-sm text-muted-foreground text-center">No new matches found.</div>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  If you enter a new email, the candidate will receive an invitation to create their account and take the interview.
                </p>
              </div>

              {formData.candidates.length > 0 ? (
                <div className="space-y-2">
                  <Label>Added Candidates ({formData.candidates.length})</Label>
                  {formData.candidates.map((c, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg border border-border bg-background/50">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo/10 flex items-center justify-center text-xs font-bold text-indigo">
                          {(c.name || c.email)[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{c.name || c.email}</p>
                          {c.name && <p className="text-xs text-muted-foreground">{c.email}</p>}
                        </div>
                      </div>
                      <Button variant="ghost" size="icon-sm" onClick={() => removeCandidate(c.email)} className="text-destructive hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Users className="w-10 h-10 mb-3 opacity-50" />
                  <p className="text-sm">No candidates added yet</p>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Review */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-bold text-foreground">Interview Details</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">Title:</span><span className="font-medium">{formData.title}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Job Role:</span><span className="font-medium">{formData.jobRole}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Difficulty:</span><Badge variant="secondary">{formData.difficulty}</Badge></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Question Mode:</span><Badge variant="secondary">{formData.questionMode}</Badge></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Questions:</span><span className="font-medium">{formData.questionCount}</span></div>
                    {formData.deadline && <div className="flex justify-between"><span className="text-muted-foreground">Deadline:</span><span className="font-medium">{new Date(formData.deadline).toLocaleDateString()}</span></div>}
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="font-bold text-foreground">Candidates ({formData.candidates.length})</h3>
                  <div className="space-y-1 max-h-[200px] overflow-y-auto">
                    {formData.candidates.map((c, i) => (
                      <p key={i} className="text-sm text-muted-foreground">{c.name ? `${c.name} (${c.email})` : c.email}</p>
                    ))}
                  </div>
                </div>
              </div>
              {formData.description && (
                <div>
                  <h3 className="font-bold text-foreground mb-2">Description</h3>
                  <p className="text-sm text-muted-foreground">{formData.description}</p>
                </div>
              )}
              {formData.presetQuestionIds.length > 0 && (
                <div>
                  <h3 className="font-bold text-foreground mb-2">Preset Questions ({formData.presetQuestionIds.length})</h3>
                  <div className="space-y-1">
                    {questionBank.filter((q: any) => formData.presetQuestionIds.includes(q.id)).map((q: any, i: number) => (
                      <p key={i} className="text-sm text-muted-foreground">{i + 1}. {q.question_text}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => step > 0 ? setStep(step - 1) : navigate("/dashboard/recruiter/sessions")} disabled={createInterview.isPending}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          {step === 0 ? "Cancel" : "Back"}
        </Button>
        {step < 3 ? (
          <Button variant="hero" onClick={() => setStep(step + 1)} disabled={!canProceed()}>
            Next <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        ) : (
          <Button variant="hero" size="lg" onClick={handleSubmit} disabled={createInterview.isPending} className="shadow-glow">
            {createInterview.isPending ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Creating...</>
            ) : (
              <><CheckCircle2 className="w-5 h-5 mr-2" />Create Interview</>
            )}
          </Button>
        )}
      </div>
    </div>
  );
};

export default CreateInterview;
