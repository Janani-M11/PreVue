import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AppRole = Database["public"]["Enums"]["app_role"];

export interface AdminUser {
  id: string;
  email: string;
  full_name: string | null;
  role: AppRole;
  is_approved: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function useAdminUsers() {
  const queryClient = useQueryClient();

  const { data: users = [], isLoading, error, refetch } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async (): Promise<AdminUser[]> => {
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });

      if (profilesError) throw profilesError;

      // Try to fetch roles - if 401, user might not have admin role yet
      const { data: roles, error: rolesError } = await supabase
        .from("user_roles")
        .select("*");

      if (rolesError) {
        console.error("Error fetching user_roles:", rolesError);
        // If 401, it means RLS blocked - admin role might not be set
        if (rolesError.code === "PGRST301" || rolesError.message?.includes("401")) {
          throw new Error(
            "Access denied. Please ensure your account has admin role assigned. " +
            "Contact a system administrator or check your user permissions."
          );
        }
        throw rolesError;
      }

      return (profiles || []).map((p) => {
        const userRole = roles?.find((r) => r.user_id === p.user_id);
        return {
          id: p.user_id,
          email: p.email || "",
          full_name: p.full_name,
          role: (userRole?.role || "candidate") as AppRole,
          is_approved: p.is_approved ?? false,
          is_active: p.is_active ?? true,
          created_at: p.created_at,
          updated_at: p.updated_at,
        };
      });
    },
  });

  const updateUser = useMutation({
    mutationFn: async ({
      userId,
      full_name,
      email,
      role,
      is_active,
    }: {
      userId: string;
      full_name?: string | null;
      email?: string | null;
      role?: AppRole;
      is_active?: boolean;
    }) => {
      if (full_name !== undefined || email !== undefined || is_active !== undefined) {
        const { error: profileError } = await supabase
          .from("profiles")
          .update({
            ...(full_name !== undefined && { full_name }),
            ...(email !== undefined && { email }),
            ...(is_active !== undefined && { is_active }),
          })
          .eq("user_id", userId);

        if (profileError) throw profileError;
      }

      if (role !== undefined) {
        // Delete existing role(s) first due to UNIQUE constraint
        const { error: deleteError } = await supabase
          .from("user_roles")
          .delete()
          .eq("user_id", userId);

        if (deleteError) throw deleteError;

        // Insert new role
        const { error: insertError } = await supabase
          .from("user_roles")
          .insert({ user_id: userId, role });

        if (insertError) throw insertError;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const deleteUser = useMutation({
    mutationFn: async (userId: string) => {
      const { error: rolesError } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", userId);

      if (rolesError) throw rolesError;

      const { error: profileError } = await supabase
        .from("profiles")
        .delete()
        .eq("user_id", userId);

      if (profileError) throw profileError;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  const createInvite = useMutation({
    mutationFn: async ({
      email,
      full_name,
      role,
    }: {
      email: string;
      full_name?: string | null;
      role: AppRole;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Check if user already exists
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("user_id, email")
        .eq("email", email)
        .single();

      if (existingProfile) {
        throw new Error("User with this email already exists");
      }

      // Check if invite already exists
      const { data: existingInvite } = await supabase
        .from("user_invites")
        .select("id, status")
        .eq("email", email)
        .single();

      if (existingInvite && existingInvite.status === "pending") {
        throw new Error("Invite already sent for this email");
      }

      const { error } = await supabase.from("user_invites").insert({
        email: email.toLowerCase().trim(),
        full_name: full_name?.trim() || null,
        role,
        invited_by: user.id,
        status: "pending",
      });

      if (error) {
        console.error("Invite error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      queryClient.invalidateQueries({ queryKey: ["user-invites"] });
    },
  });

  return {
    users,
    isLoading,
    error,
    refetch,
    updateUser,
    deleteUser,
    createInvite,
  };
}

export function useUserInvites() {
  const queryClient = useQueryClient();

  const { data: invites = [], isLoading } = useQuery({
    queryKey: ["user-invites"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_invites")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
  });

  const revokeInvite = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("user_invites")
        .update({ status: "revoked" })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["user-invites"] }),
  });

  return { invites, isLoading, revokeInvite };
}
