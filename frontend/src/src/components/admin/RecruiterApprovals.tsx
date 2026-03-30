import { useState, useEffect } from "react";
import { 
  CheckCircle,
  XCircle,
  Clock,
  Building2,
  Mail,
  Calendar,
  MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface RecruiterInvitation {
  id: string;
  user_id: string;
  company_name: string | null;
  reason: string | null;
  status: string | null;
  created_at: string;
  user_email?: string;
  user_name?: string;
}

const RecruiterApprovals = () => {
  const [invitations, setInvitations] = useState<RecruiterInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchInvitations();
  }, []);

  const fetchInvitations = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('recruiter_invitations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch profiles for user info
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name, email');

      const profileMap = new Map(profiles?.map(p => [p.user_id, { name: p.full_name, email: p.email }]) || []);

      const invitationsWithInfo = (data || []).map(inv => ({
        ...inv,
        user_name: profileMap.get(inv.user_id)?.name || 'Unknown',
        user_email: profileMap.get(inv.user_id)?.email || 'Unknown'
      }));

      setInvitations(invitationsWithInfo);
    } catch (error) {
      console.error('Error fetching invitations:', error);
      toast({
        title: "Error",
        description: "Failed to fetch recruiter applications",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async (id: string, userId: string, approved: boolean) => {
    try {
      // Update invitation status
      const { error: invError } = await supabase
        .from('recruiter_invitations')
        .update({ 
          status: approved ? 'approved' : 'rejected',
          reviewed_at: new Date().toISOString()
        })
        .eq('id', id);

      if (invError) throw invError;

      if (approved) {
        // Update user role to recruiter
        const { error: roleError } = await supabase
          .from('user_roles')
          .update({ role: 'recruiter' })
          .eq('user_id', userId);

        if (roleError) throw roleError;

        // Approve the profile
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ is_approved: true })
          .eq('user_id', userId);

        if (profileError) throw profileError;
      }

      setInvitations(invitations.map(inv => 
        inv.id === id ? { ...inv, status: approved ? 'approved' : 'rejected' } : inv
      ));

      toast({
        title: "Success",
        description: `Recruiter ${approved ? 'approved' : 'rejected'} successfully`,
      });
    } catch (error) {
      console.error('Error updating invitation:', error);
      toast({
        title: "Error",
        description: "Failed to update recruiter application",
        variant: "destructive"
      });
    }
  };

  const pendingInvitations = invitations.filter(i => i.status === 'pending');
  const processedInvitations = invitations.filter(i => i.status !== 'pending');

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-200">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Recruiter Approvals</h2>
        <p className="text-muted-foreground">Review and approve recruiter account requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-amber-500" />
              <div>
                <p className="text-2xl font-bold">{pendingInvitations.length}</p>
                <p className="text-xs text-muted-foreground">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
              <div>
                <p className="text-2xl font-bold">{invitations.filter(i => i.status === 'approved').length}</p>
                <p className="text-xs text-muted-foreground">Approved</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <XCircle className="w-5 h-5 text-destructive" />
              <div>
                <p className="text-2xl font-bold">{invitations.filter(i => i.status === 'rejected').length}</p>
                <p className="text-xs text-muted-foreground">Rejected</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Approvals */}
      <Card>
        <CardHeader>
          <CardTitle>Pending Requests</CardTitle>
          <CardDescription>
            {pendingInvitations.length} request{pendingInvitations.length !== 1 ? 's' : ''} awaiting review
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : pendingInvitations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p>No pending requests</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingInvitations.map((invitation) => (
                <div 
                  key={invitation.id} 
                  className="p-5 rounded-lg border border-border hover:border-indigo/30 transition-colors"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="font-semibold text-foreground text-lg">{invitation.user_name}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                        <Mail className="w-3 h-3" />
                        <span>{invitation.user_email}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="w-3 h-3" />
                      <span>{new Date(invitation.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  
                  {invitation.company_name && (
                    <div className="flex items-center gap-2 mb-2">
                      <Building2 className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-foreground">{invitation.company_name}</span>
                    </div>
                  )}
                  
                  {invitation.reason && (
                    <div className="flex items-start gap-2 mb-4">
                      <MessageSquare className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <p className="text-sm text-muted-foreground">{invitation.reason}</p>
                    </div>
                  )}

                  <div className="flex gap-3">
                    <Button 
                      variant="hero" 
                      size="sm" 
                      className="flex-1"
                      onClick={() => handleApproval(invitation.id, invitation.user_id, true)}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1"
                      onClick={() => handleApproval(invitation.id, invitation.user_id, false)}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Processed Requests */}
      {processedInvitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Processed Requests</CardTitle>
            <CardDescription>Previously reviewed applications</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {processedInvitations.map((invitation) => (
                <div 
                  key={invitation.id} 
                  className="flex items-center justify-between p-4 rounded-lg border border-border"
                >
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="font-medium text-foreground">{invitation.user_name}</p>
                      <p className="text-sm text-muted-foreground">{invitation.company_name || 'No company'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-muted-foreground">
                      {new Date(invitation.created_at).toLocaleDateString()}
                    </span>
                    {getStatusBadge(invitation.status)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default RecruiterApprovals;
