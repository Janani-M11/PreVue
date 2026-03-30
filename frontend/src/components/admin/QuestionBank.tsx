import { useState, useMemo } from "react";
import {
    FileQuestion,
    Search,
    Filter,
    Plus,
    Pencil,
    Trash2,
    Upload,
    Brain,
    Code,
    MessageSquare,
    Users,
    Lightbulb,
    Heart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuestionBank, type Question } from "@/hooks/use-question-bank";
import { useToast } from "@/hooks/use-toast";

const QUESTION_TYPES = [
    { value: "behavioral", label: "Behavioral", icon: MessageSquare },
    { value: "technical", label: "Technical", icon: Code },
    { value: "system_design", label: "System Design", icon: Brain },
    { value: "case_study", label: "Case Study", icon: Lightbulb },
    { value: "emotional", label: "Emotional Intelligence", icon: Heart },
];

const DIFFICULTY_LEVELS = [
    { value: "easy", label: "Easy", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    { value: "medium", label: "Medium", color: "bg-amber-100 text-amber-700 border-amber-200" },
    { value: "hard", label: "Hard", color: "bg-rose-100 text-rose-700 border-rose-200" },
];

const QuestionBank = () => {
    const [searchQuery, setSearchQuery] = useState("");
    const [typeFilter, setTypeFilter] = useState<string>("all");
    const [difficultyFilter, setDifficultyFilter] = useState<string>("all");
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [importModalOpen, setImportModalOpen] = useState(false);
    const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);

    const { toast } = useToast();
    const {
        questions,
        categories,
        isLoading,
        createQuestion,
        updateQuestion,
        deleteQuestion,
        bulkImportQuestions,
    } = useQuestionBank({
        type: typeFilter,
        difficulty: difficultyFilter,
        search: searchQuery,
    });

    const [createForm, setCreateForm] = useState({
        question_text: "",
        question_type: "behavioral",
        difficulty: "medium",
        category: "",
    });

    const [editForm, setEditForm] = useState({
        question_text: "",
        question_type: "behavioral",
        difficulty: "medium",
        category: "",
    });

    const [importText, setImportText] = useState("");

    const handleCreate = async () => {
        if (!createForm.question_text.trim()) {
            toast({ title: "Error", description: "Question text is required", variant: "destructive" });
            return;
        }
        try {
            await createQuestion.mutateAsync({
                question_text: createForm.question_text.trim(),
                question_type: createForm.question_type,
                difficulty: createForm.difficulty,
                category: createForm.category.trim() || undefined,
            });
            toast({ title: "Success", description: "Question added to bank" });
            setCreateForm({ question_text: "", question_type: "behavioral", difficulty: "medium", category: "" });
            setCreateModalOpen(false);
        } catch (err) {
            toast({ title: "Error", description: "Failed to add question", variant: "destructive" });
        }
    };

    const handleEdit = (q: Question) => {
        setSelectedQuestion(q);
        setEditForm({
            question_text: q.question_text,
            question_type: q.question_type || "behavioral",
            difficulty: q.difficulty || "medium",
            category: q.category || "",
        });
        setEditModalOpen(true);
    };

    const handleUpdate = async () => {
        if (!selectedQuestion) return;
        try {
            await updateQuestion.mutateAsync({
                id: selectedQuestion.id,
                question_text: editForm.question_text.trim(),
                question_type: editForm.question_type,
                difficulty: editForm.difficulty,
                category: editForm.category.trim() || undefined,
            });
            toast({ title: "Success", description: "Question updated" });
            setEditModalOpen(false);
        } catch (err) {
            toast({ title: "Error", description: "Failed to update question", variant: "destructive" });
        }
    };

    const handleDeleteClick = (q: Question) => {
        setSelectedQuestion(q);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!selectedQuestion) return;
        try {
            await deleteQuestion.mutateAsync(selectedQuestion.id);
            toast({ title: "Question deleted" });
            setDeleteDialogOpen(false);
        } catch (err) {
            toast({ title: "Error", description: "Failed to delete question", variant: "destructive" });
        }
    };

    const handleImport = async () => {
        const lines = importText.trim().split("\n").filter(line => line.trim());
        if (lines.length === 0) {
            toast({ title: "Error", description: "No questions to import", variant: "destructive" });
            return;
        }

        // Parse CSV format: question_text,question_type,difficulty,category
        const questions = lines.map(line => {
            const parts = line.split(",").map(p => p.trim());
            return {
                question_text: parts[0] || "",
                question_type: parts[1] || "behavioral",
                difficulty: parts[2] || "medium",
                category: parts[3] || undefined,
            };
        }).filter(q => q.question_text);

        try {
            await bulkImportQuestions.mutateAsync(questions);
            toast({ title: "Success", description: `Imported ${questions.length} questions` });
            setImportText("");
            setImportModalOpen(false);
        } catch (err) {
            toast({ title: "Error", description: "Failed to import questions", variant: "destructive" });
        }
    };
        
    const getTypeIcon = (type: string | null) => {
        const found = QUESTION_TYPES.find(t => t.value === type);
        return found ? found.icon : MessageSquare;
    };

    
    const getDifficultyBadge = (difficulty: string | null) => {
        const found = DIFFICULTY_LEVELS.find(d => d.value === difficulty);
        return found || DIFFICULTY_LEVELS[1];
    };

    const stats = useMemo(() => ({
        total: questions.length,
        behavioral: questions.filter(q => q.question_type === "behavioral").length,
        technical: questions.filter(q => q.question_type === "technical").length,
        emotional: questions.filter(q => q.question_type === "emotional").length,
    }), [questions]);
                                       
    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-foreground">Question Bank</h2>
                    <p className="text-muted-foreground">
                        Manage interview questions for all types and difficulty levels
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setImportModalOpen(true)}>
                        <Upload className="w-4 h-4 mr-2" />
                        Import CSV
                    </Button>
                    <Button onClick={() => setCreateModalOpen(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        Add Question
                    </Button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Card className="border-indigo/20 bg-gradient-to-br from-background to-indigo/5">
                    <CardContent className="pt-4 pb-4">
                        <div className="flex items-center gap-3">
                            <FileQuestion className="w-5 h-5 text-indigo" />
                            <div>
                                <p className="text-2xl font-bold">{stats.total}</p>
                                <p className="text-xs text-muted-foreground">Total Questions</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-4 pb-4">
                        <div className="flex items-center gap-3">
                            <MessageSquare className="w-5 h-5 text-blue-500" />
                            <div>
                                <p className="text-2xl font-bold">{stats.behavioral}</p>
                                <p className="text-xs text-muted-foreground">Behavioral</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-4 pb-4">
                        <div className="flex items-center gap-3">
                            <Code className="w-5 h-5 text-emerald-500" />
                            <div>
                                <p className="text-2xl font-bold">{stats.technical}</p>
                                <p className="text-xs text-muted-foreground">Technical</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-4 pb-4">
                        <div className="flex items-center gap-3">
                            <Heart className="w-5 h-5 text-rose-500" />
                            <div>
                                <p className="text-2xl font-bold">{stats.emotional}</p>
                                <p className="text-xs text-muted-foreground">Emotional</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder="Search questions..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9"
                    />
                </div>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <Filter className="w-4 h-4 mr-2" />
                        <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        {QUESTION_TYPES.map((t) => (
                            <SelectItem key={t.value} value={t.value}>
                                {t.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
                    <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Difficulty" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Difficulties</SelectItem>
                        {DIFFICULTY_LEVELS.map((d) => (
                            <SelectItem key={d.value} value={d.value}>
                                {d.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Questions Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Questions</CardTitle>
                    <CardDescription>
                        {questions.length} question{questions.length !== 1 ? "s" : ""} found
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="space-y-4">
                            {[1, 2, 3, 4].map((i) => (
                                <Skeleton key={i} className="h-16 w-full" />
                            ))}
                        </div>
                    ) : questions.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            <FileQuestion className="w-12 h-12 mx-auto mb-3 opacity-50" />
                            <p>No questions found</p>
                            <p className="text-sm mt-1">Add questions to build your interview bank</p>
                        </div>
                    ) : (
                        <div className="rounded-md border overflow-hidden">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[50%]">Question</TableHead>
                                        <TableHead>Type</TableHead>
                                        <TableHead>Difficulty</TableHead>
                                        <TableHead className="hidden md:table-cell">Category</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {questions.map((q) => {
                                        const TypeIcon = getTypeIcon(q.question_type);
                                        const diffBadge = getDifficultyBadge(q.difficulty);
                                        return (
                                            <TableRow key={q.id}>
                                                <TableCell>
                                                    <p className="line-clamp-2">{q.question_text}</p>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <TypeIcon className="w-4 h-4 text-muted-foreground" />
                                                        <span className="capitalize text-sm">
                                                            {q.question_type?.replace("_", " ") || "behavioral"}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className={diffBadge.color}>
                                                        {diffBadge.label}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="hidden md:table-cell text-muted-foreground">
                                                    {q.category || "—"}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-1">
                                                        <Button variant="ghost" size="icon" onClick={() => handleEdit(q)}>
                                                            <Pencil className="w-4 h-4" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(q)}>
                                                            <Trash2 className="w-4 h-4 text-destructive" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Create Modal */}
            <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Add Question</DialogTitle>
                        <DialogDescription>
                            Add a new question to your interview bank
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="create-question">Question Text</Label>
                            <Textarea
                                id="create-question"
                                placeholder="Enter your interview question..."
                                value={createForm.question_text}
                                onChange={(e) => setCreateForm((p) => ({ ...p, question_text: e.target.value }))}
                                className="min-h-[100px]"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label>Type</Label>
                                <Select
                                    value={createForm.question_type}
                                    onValueChange={(v) => setCreateForm((p) => ({ ...p, question_type: v }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {QUESTION_TYPES.map((t) => (
                                            <SelectItem key={t.value} value={t.value}>
                                                {t.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>Difficulty</Label>
                                <Select
                                    value={createForm.difficulty}
                                    onValueChange={(v) => setCreateForm((p) => ({ ...p, difficulty: v }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DIFFICULTY_LEVELS.map((d) => (
                                            <SelectItem key={d.value} value={d.value}>
                                                {d.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="create-category">Category (optional)</Label>
                            <Input
                                id="create-category"
                                placeholder="e.g., leadership, problem_solving"
                                value={createForm.category}
                                onChange={(e) => setCreateForm((p) => ({ ...p, category: e.target.value }))}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCreateModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleCreate} disabled={createQuestion.isPending}>
                            {createQuestion.isPending ? "Adding..." : "Add Question"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Modal */}
            <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Edit Question</DialogTitle>
                        <DialogDescription>Update question details</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="edit-question">Question Text</Label>
                            <Textarea
                                id="edit-question"
                                value={editForm.question_text}
                                onChange={(e) => setEditForm((p) => ({ ...p, question_text: e.target.value }))}
                                className="min-h-[100px]"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label>Type</Label>
                                <Select
                                    value={editForm.question_type}
                                    onValueChange={(v) => setEditForm((p) => ({ ...p, question_type: v }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {QUESTION_TYPES.map((t) => (
                                            <SelectItem key={t.value} value={t.value}>
                                                {t.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>Difficulty</Label>
                                <Select
                                    value={editForm.difficulty}
                                    onValueChange={(v) => setEditForm((p) => ({ ...p, difficulty: v }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DIFFICULTY_LEVELS.map((d) => (
                                            <SelectItem key={d.value} value={d.value}>
                                                {d.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="edit-category">Category (optional)</Label>
                            <Input
                                id="edit-category"
                                value={editForm.category}
                                onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleUpdate} disabled={updateQuestion.isPending}>
                            {updateQuestion.isPending ? "Saving..." : "Save"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Import Modal */}
            <Dialog open={importModalOpen} onOpenChange={setImportModalOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Import Questions</DialogTitle>
                        <DialogDescription>
                            Paste CSV data with format: question_text,type,difficulty,category (one per line)
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <Textarea
                            placeholder={`Tell me about yourself,behavioral,easy,introduction\nExplain your biggest achievement,behavioral,medium,experience\nHow do you handle stress,emotional,medium,emotional_intelligence`}
                            value={importText}
                            onChange={(e) => setImportText(e.target.value)}
                            className="min-h-[200px] font-mono text-sm"
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setImportModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleImport} disabled={bulkImportQuestions.isPending}>
                            {bulkImportQuestions.isPending ? "Importing..." : "Import"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Question</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this question? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteConfirm}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};

export default QuestionBank;
