import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface LearningMaterial {
    id: string;
    title: string;
    description: string | null;
    content_type: 'video' | 'document' | 'link' | 'article';
    content_url: string | null;
    thumbnail_url: string | null;
    category: string | null;
    is_active: boolean;
    display_order: number;
    created_by: string | null;
    created_at: string;
    updated_at: string;
}

export function useLearningMaterials(onlyActive = false) {
    const queryClient = useQueryClient();

    const { data: materials = [], isLoading, error } = useQuery({
        queryKey: ["learning-materials", onlyActive],
        queryFn: async (): Promise<LearningMaterial[]> => {
            let query = supabase
                .from("learning_materials")
                .select("*")
                .order("display_order", { ascending: true })
                .order("created_at", { ascending: false });

            if (onlyActive) {
                query = query.eq("is_active", true);
            }

            const { data, error } = await query;
            if (error) throw error;
            return (data || []) as LearningMaterial[];
        },
    });

    const createMaterial = useMutation({
        mutationFn: async (material: Omit<LearningMaterial, 'id' | 'created_at' | 'updated_at' | 'created_by'>) => {
            const { data: { user } } = await supabase.auth.getUser();

            const { data, error } = await supabase
                .from("learning_materials")
                .insert({
                    ...material,
                    created_by: user?.id || null,
                })
                .select()
                .single();

            if (error) throw error;
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["learning-materials"] });
        },
    });

    const updateMaterial = useMutation({
        mutationFn: async ({ id, ...updates }: Partial<LearningMaterial> & { id: string }) => {
            const { error } = await supabase
                .from("learning_materials")
                .update(updates)
                .eq("id", id);

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["learning-materials"] });
        },
    });

    const deleteMaterial = useMutation({
        mutationFn: async (id: string) => {
            const { error } = await supabase
                .from("learning_materials")
                .delete()
                .eq("id", id);

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["learning-materials"] });
        },
    });

    const updateOrder = useMutation({
        mutationFn: async (items: { id: string, display_order: number }[]) => {
            // Update each item's display_order individually
            for (const item of items) {
                const { error } = await supabase
                    .from("learning_materials")
                    .update({ display_order: item.display_order })
                    .eq("id", item.id);

                if (error) throw error;
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["learning-materials"] });
        },
    });


    return {
        materials,
        isLoading,
        error,
        createMaterial,
        updateMaterial,
        deleteMaterial,
        updateOrder,
    };
}
