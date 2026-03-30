import { useState, useMemo } from "react";
import {
  Target,
  Search,
  Plus,
  Pencil,
  Trash2,
  Briefcase,
  Hash,
  MapPin,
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
import { useCandidateAssignments } from "@/hooks/use-candidate-assignments";
import { useAdminUsers } from "@/hooks/use-admin-users";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

const INTERVIEW_TYPES = ["mock", "technical", "behavioral", "system_design", "case_study", "emotional"];

const CandidateRoleAssignments = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<ReturnType<typeof useCandidateAssignments>["assignments"][0] | null>(null);

  const { toast } = useToast();
  const { users } = useAdminUsers();
  const candidates = useMemo(() => users.filter((u) => u.role === "candidate"), [users]);
  const {
    assignments,
    isLoading,
    createAssignment,
    updateAssignment,
    deleteAssignment,
  } = useCandidateAssignments();

  const [createForm, setCreateForm] = useState({
    candidate_id: "",
    job_role: "",
    interview_type: "mock",
    round: "",
    position: "",
  });
  const [editForm, setEditForm] = useState({
    job_role: "",
    interview_type: "mock",
    round: "",
    position: "",
  });

  const filteredAssignments = useMemo(() => {
    if (!searchQuery.trim()) return assignments;
    const q = searchQuery.toLowerCase();
    return assignments.filter(
      (a) =>
        a.job_role.toLowerCase().includes(q) ||
        a.candidate_name?.toLowerCase().includes(q) ||
        a.candidate_email?.toLowerCase().includes(q) ||
        (a.position?.toLowerCase().includes(q) ?? false) ||
        (a.round?.toLowerCase().includes(q) ?? false)
    );
  }, [assignments, searchQuery]);

  const handleCreate = async () => {
    if (!createForm.candidate_id || !createForm.job_role.trim()) {
      toast({ title: "Error", description: "Candidate and job role are required", variant: "destructive" });
      return;
    }
    try {
      await createAssignment.mutateAsync({
        candidate_id: createForm.candidate_id,
        job_role: createForm.job_role.trim(),
        interview_type: createForm.interview_type,
        round: createForm.round.trim() || undefined,
        position: createForm.position.trim() || undefined,
      });
      toast({ title: "Success", description: "Interview role assigned" });
      setCreateForm({ candidate_id: "", job_role: "", interview_type: "mock", round: "", position: "" });
      setCreateModalOpen(false);
    } catch (err) {
      toast({ title: "Error", description: "Failed to assign role", variant: "destructive" });
    }
  };

  const handleEdit = (a: (typeof assignments)[0]) => {
    setSelectedAssignment(a);
    setEditForm({
      job_role: a.job_role,
      interview_type: a.interview_type || "mock",
      round: a.round || "",
      position: a.position || "",
    });
    setEditModalOpen(true);
  };

  const handleUpdate = async () => {
    if (!selectedAssignment) return;
    try {
      await updateAssignment.mutateAsync({
        id: selectedAssignment.id,
        job_role: editForm.job_role.trim(),
        interview_type: editForm.interview_type,
        round: editForm.round.trim() || undefined,
        position: editForm.position.trim() || undefined,
      });
      toast({ title: "Success", description: "Assignment updated" });
      setEditModalOpen(false);
    } catch (err) {
      toast({ title: "Error", description: "Failed to update assignment", variant: "destructive" });
    }
  };

  const handleDeleteClick = (a: (typeof assignments)[0]) => {
    setSelectedAssignment(a);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedAssignment) return;
    try {
      await deleteAssignment.mutateAsync(selectedAssignment.id);
      toast({ title: "Assignment removed" });
      setDeleteDialogOpen(false);
    } catch (err) {
      toast({ title: "Error", description: "Failed to remove assignment", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Interview Role Assignments</h2>
          <p className="text-muted-foreground text-lg">
            Assign job roles and interview types to candidates. Assignments appear in their dashboard in real time.
          </p>
        </div>
        <Button onClick={() => setCreateModalOpen(true)} disabled={candidates.length === 0}>
          <Plus className="w-4 h-4 mr-2" />
          Assign Role
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by role, candidate, position..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Assigned Roles</CardTitle>
          <CardDescription>
            {filteredAssignments.length} assignment{filteredAssignments.length !== 1 ? "s" : ""} · Shown to candidates in
            real time
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : filteredAssignments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Target className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No assignments yet</p>
              <p className="text-sm mt-1">Assign interview roles to candidates to get started</p>
            </div>
          ) : (
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Job Role</TableHead>
                    <TableHead>Interview Type</TableHead>
                    <TableHead className="hidden md:table-cell">Round</TableHead>
                    <TableHead className="hidden lg:table-cell">Position</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAssignments.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{a.candidate_name}</p>
                          <p className="text-sm text-muted-foreground">{a.candidate_email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">{a.job_role}</span>
                      </TableCell>
                      <TableCell>
                        <span className="capitalize">{a.interview_type || "mock"}</span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground">
                        {a.round || "—"}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-muted-foreground">
                        {a.position || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(a)}>
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(a)}>
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Interview Role</DialogTitle>
            <DialogDescription>
              Assign a job role and interview type to a candidate. This will appear in their dashboard immediately.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Candidate</Label>
              <Select
                value={createForm.candidate_id}
                onValueChange={(v) => setCreateForm((p) => ({ ...p, candidate_id: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select candidate" />
                </SelectTrigger>
                <SelectContent>
                  {candidates.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.full_name || c.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="create-job-role">Job Role</Label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="create-job-role"
                  placeholder="e.g. Software Engineer"
                  value={createForm.job_role}
                  onChange={(e) => setCreateForm((p) => ({ ...p, job_role: e.target.value }))}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Interview Type</Label>
              <Select
                value={createForm.interview_type}
                onValueChange={(v) => setCreateForm((p) => ({ ...p, interview_type: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INTERVIEW_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t.replace("_", " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="create-round">Round (optional)</Label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="create-round"
                  placeholder="e.g. Round 1"
                  value={createForm.round}
                  onChange={(e) => setCreateForm((p) => ({ ...p, round: e.target.value }))}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="create-position">Position (optional)</Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="create-position"
                  placeholder="e.g. Senior Developer"
                  value={createForm.position}
                  onChange={(e) => setCreateForm((p) => ({ ...p, position: e.target.value }))}
                  className="pl-9"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={createAssignment.isPending}>
              {createAssignment.isPending ? "Assigning..." : "Assign"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Assignment</DialogTitle>
            <DialogDescription>Update the job role and interview details</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-job-role">Job Role</Label>
              <Input
                id="edit-job-role"
                value={editForm.job_role}
                onChange={(e) => setEditForm((p) => ({ ...p, job_role: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label>Interview Type</Label>
              <Select
                value={editForm.interview_type}
                onValueChange={(v) => setEditForm((p) => ({ ...p, interview_type: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INTERVIEW_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t.replace("_", " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-round">Round (optional)</Label>
              <Input
                id="edit-round"
                value={editForm.round}
                onChange={(e) => setEditForm((p) => ({ ...p, round: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-position">Position (optional)</Label>
              <Input
                id="edit-position"
                value={editForm.position}
                onChange={(e) => setEditForm((p) => ({ ...p, position: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdate} disabled={updateAssignment.isPending}>
              {updateAssignment.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Assignment</AlertDialogTitle>
            <AlertDialogDescription>
              Remove {selectedAssignment?.job_role} for {selectedAssignment?.candidate_name}? The candidate will no
              longer see this in their dashboard.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CandidateRoleAssignments;
