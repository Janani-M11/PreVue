import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface RecruiterStatus {
    isApproved: boolean;
    status: string | null;
}

export function useRecruiterStatus(userId: string | undefined) {
    const queryClient = useQueryClient();

    const { data, isLoading, refetch } = useQuery({
        queryKey: ["recruiter-status", userId],
        queryFn: async (): Promise<RecruiterStatus> => {
            if (!userId) {
                return { isApproved: false, status: null };
            }

            // Check profile approval status
            const { data: profile, error: profileError } = await supabase
                .from("profiles")
                .select("is_approved")
                .eq("user_id", userId)
                .single();

            if (profileError) {
                console.error("Error fetching profile:", profileError);
                return { isApproved: false, status: null };
            }

            // Check invitation status
            const { data: invitation } = await supabase
                .from("recruiter_invitations")
                .select("status")
                .eq("user_id", userId)
                .single();

            return {
                isApproved: profile?.is_approved ?? false,
                status: invitation?.status ?? null,
            };
        },
        enabled: !!userId,
        refetchInterval: (query) => {
            // Poll every 5 seconds while waiting for approval
            return query.state.data?.isApproved ? false : 5000;
        },
    });

    // Real-time subscription for profile changes
    useEffect(() => {
        if (!userId) return;

        const channel = supabase
            .channel(`recruiter-status-${userId}`)
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "profiles",
                    filter: `user_id=eq.${userId}`,
                },
                () => {
                    queryClient.invalidateQueries({ queryKey: ["recruiter-status", userId] });
                }
            )
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "recruiter_invitations",
                    filter: `user_id=eq.${userId}`,
                },
                () => {
                    queryClient.invalidateQueries({ queryKey: ["recruiter-status", userId] });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [userId, queryClient]);

    return {
        isApproved: data?.isApproved ?? false,
        status: data?.status ?? null,
        isLoading,
        refetch,
    };
}
