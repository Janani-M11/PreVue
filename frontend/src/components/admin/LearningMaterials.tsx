import { useState } from "react";
import {
    BookOpen,
    Plus,
    Pencil,
    Trash2,
    Video,
    FileText,
    Link as LinkIcon,
    Search,
    Eye,
    EyeOff,
    MoreVertical,
    ExternalLink,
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
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useLearningMaterials, type LearningMaterial } from "@/hooks/use-learning-materials";
import { useToast } from "@/hooks/use-toast";

const CONTENT_TYPES = [
    { value: "video", label: "Video", icon: Video },
    { value: "document", label: "Document", icon: FileText },
    { value: "link", label: "External Link", icon: LinkIcon },
    { value: "article", label: "Article", icon: BookOpen },
];

const LearningMaterials = () => {
    const [searchQuery, setSearchQuery] = useState("");
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [selectedMaterial, setSelectedMaterial] = useState<LearningMaterial | null>(null);

    const { toast } = useToast();
    const {
        materials,
        isLoading,
        createMaterial,
        updateMaterial,
        deleteMaterial,
    } = useLearningMaterials();

    const [form, setForm] = useState({
        title: "",
        description: "",
        content_type: "video" as LearningMaterial['content_type'],
        content_url: "",
        thumbnail_url: "",
        category: "",
        is_active: true,
        display_order: 0,
    });

    const filteredMaterials = materials.filter(m =>
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.category?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
    );

    const handleCreate = async () => {
        if (!form.title.trim()) {
            toast({ title: "Error", description: "Title is required", variant: "destructive" });
            return;
        }
        try {
            await createMaterial.mutateAsync(form);
            toast({ title: "Success", description: "Learning material added" });
            resetForm();
            setCreateModalOpen(false);
        } catch (err) {
            toast({ title: "Error", description: "Failed to add material", variant: "destructive" });
        }
    };

    const handleEdit = (m: LearningMaterial) => {
        setSelectedMaterial(m);
        setForm({
            title: m.title,
            description: m.description || "",
            content_type: m.content_type,
            content_url: m.content_url || "",
            thumbnail_url: m.thumbnail_url || "",
            category: m.category || "",
            is_active: m.is_active,
            display_order: m.display_order,
        });
        setEditModalOpen(true);
    };

    const handleUpdate = async () => {
        if (!selectedMaterial) return;
        try {
            await updateMaterial.mutateAsync({
                id: selectedMaterial.id,
                ...form,
            });
            toast({ title: "Success", description: "Material updated" });
            setEditModalOpen(false);
        } catch (err) {
            toast({ title: "Error", description: "Failed to update material", variant: "destructive" });
        }
    };

    const handleDeleteClick = (m: LearningMaterial) => {
        setSelectedMaterial(m);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!selectedMaterial) return;
        try {
            await deleteMaterial.mutateAsync(selectedMaterial.id);
            toast({ title: "Material deleted" });
            setDeleteDialogOpen(false);
        } catch (err) {
            toast({ title: "Error", description: "Failed to delete material", variant: "destructive" });
        }
    };

    const handleToggleStatus = async (m: LearningMaterial) => {
        try {
            await updateMaterial.mutateAsync({
                id: m.id,
                is_active: !m.is_active,
            });
            toast({ title: m.is_active ? "Material hidden" : "Material published" });
        } catch (err) {
            toast({ title: "Error", description: "Failed to update status", variant: "destructive" });
        }
    };

    const resetForm = () => {
        setForm({
            title: "",
            description: "",
            content_type: "video",
            content_url: "",
            thumbnail_url: "",
            category: "",
            is_active: true,
            display_order: 0,
        });
    };

    const getIcon = (type: string) => {
        const found = CONTENT_TYPES.find(t => t.value === type);
        return found ? found.icon : BookOpen;
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-foreground">Learning Materials</h2>
                    <p className="text-muted-foreground">
                        Manage educational resources and sessions for candidates
                    </p>
                </div>
                <Button onClick={() => { resetForm(); setCreateModalOpen(true); }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Material
                </Button>
            </div>
                
            <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by title or category..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9"
                    />
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Resources & Sessions</CardTitle>
                    <CardDescription>
                        {filteredMaterials.length} item{filteredMaterials.length !== 1 ? "s" : ""} currently in the library
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="space-y-4">
                            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 w-full" />)}
                        </div>
                    ) : filteredMaterials.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
                            <p>No materials found</p>
                            <p className="text-sm mt-1">Upload resources to help candidates prepare</p>
                        </div>
                    ) : (
                        <div className="rounded-md border overflow-hidden">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[40%]">Material</TableHead>
                                        <TableHead>Type</TableHead>
                                        <TableHead>Category</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredMaterials.map((m) => {
                                        const ContentIcon = getIcon(m.content_type);
                                        return (
                                            <TableRow key={m.id}>
                                                <TableCell>
                                                    <div>
                                                        <p className="font-semibold text-foreground">{m.title}</p>
                                                        <p className="text-sm text-muted-foreground line-clamp-1">{m.description || "No description"}</p>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <ContentIcon className="w-4 h-4 text-muted-foreground" />
                                                        <span className="capitalize text-sm">{m.content_type}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline">{m.category || "General"}</Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Switch
                                                            checked={m.is_active}
                                                            onCheckedChange={() => handleToggleStatus(m)}
                                                        />
                                                        <span className="text-xs text-muted-foreground">
                                                            {m.is_active ? "Published" : "Hidden"}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-1">
                                                        {m.content_url && (
                                                            <Button variant="ghost" size="icon" asChild>
                                                                <a href={m.content_url} target="_blank" rel="noopener noreferrer">
                                                                    <ExternalLink className="w-4 h-4" />
                                                                </a>
                                                            </Button>
                                                        )}
                                                        <Button variant="ghost" size="icon" onClick={() => handleEdit(m)}>
                                                            <Pencil className="w-4 h-4" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(m)}>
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
                        <DialogTitle>Add Learning Material</DialogTitle>
                        <DialogDescription>Create a new resource for candidates</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="title">Title</Label>
                            <Input
                                id="title"
                                placeholder="e.g., Mastering Behavioral Interviews"
                                value={form.title}
                                onChange={(e) => setForm({ ...form, title: e.target.value })}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                placeholder="Briefly describe what this resource covers..."
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label>Content Type</Label>
                                <Select
                                    value={form.content_type}
                                    onValueChange={(v: any) => setForm({ ...form, content_type: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CONTENT_TYPES.map((t) => (
                                            <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="category">Category</Label>
                                <Input
                                    id="category"
                                    placeholder="e.g., Preparation"
                                    value={form.category}
                                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="url">Content URL</Label>
                            <Input
                                id="url"
                                placeholder="https://..."
                                value={form.content_url}
                                onChange={(e) => setForm({ ...form, content_url: e.target.value })}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCreateModalOpen(false)}>Cancel</Button>
                        <Button onClick={handleCreate}>Add Material</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Modal (Similiar to Create, omitting for brevity in thought, but implementing fully) */}
            <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Edit Learning Material</DialogTitle>
                        <DialogDescription>Update the resource details</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="edit-title">Title</Label>
                            <Input
                                id="edit-title"
                                value={form.title}
                                onChange={(e) => setForm({ ...form, title: e.target.value })}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="edit-description">Description</Label>
                            <Textarea
                                id="edit-description"
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label>Content Type</Label>
                                <Select
                                    value={form.content_type}
                                    onValueChange={(v: any) => setForm({ ...form, content_type: v })}
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CONTENT_TYPES.map((t) => (
                                            <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="edit-category">Category</Label>
                                <Input
                                    id="edit-category"
                                    value={form.category}
                                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="edit-url">Content URL</Label>
                            <Input
                                id="edit-url"
                                value={form.content_url}
                                onChange={(e) => setForm({ ...form, content_url: e.target.value })}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditModalOpen(false)}>Cancel</Button>
                        <Button onClick={handleUpdate}>Save Changes</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Material</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this resource? Candidates will no longer be able to access it.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
};

export default LearningMaterials;
