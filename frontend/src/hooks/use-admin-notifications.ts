import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface AdminNotifications {
    pendingApprovals: number;
}

export function useAdminNotifications() {
    const queryClient = useQueryClient();

    const { data, isLoading, refetch } = useQuery({
        queryKey: ["admin-notifications"],
        queryFn: async (): Promise<AdminNotifications> => {
            const { count, error } = await supabase
                .from("recruiter_invitations")
                .select("id", { count: "exact", head: true })
                .eq("status", "pending");

            if (error) {
                console.error("Error fetching pending approvals:", error);
                return { pendingApprovals: 0 };
            }

            return { pendingApprovals: count || 0 };
        },
    });

    // Real-time subscription for recruiter invitations
    useEffect(() => {
        const channel = supabase
            .channel("admin-notifications-changes")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "recruiter_invitations",
                },
                () => {
                    queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [queryClient]);

    return {
        pendingApprovals: data?.pendingApprovals ?? 0,
        isLoading,
        refetch,
    };
}
