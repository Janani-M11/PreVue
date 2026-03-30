import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Question {
    id: string;
    question_text: string;
    question_type: string | null;
    difficulty: string | null;
    category: string | null;
    created_by: string | null;
    created_at: string;
    updated_at: string;
}

export interface QuestionFilters {
    type?: string;
    difficulty?: string;
    category?: string;
    search?: string;
}

export function useQuestionBank(filters?: QuestionFilters) {
    const queryClient = useQueryClient();

    const { data: questions = [], isLoading, error, refetch } = useQuery({
        queryKey: ["questions", filters],
        queryFn: async (): Promise<Question[]> => {
            let query = supabase
                .from("questions")
                .select("*")
                .order("created_at", { ascending: false });

            if (filters?.type && filters.type !== "all") {
                query = query.eq("question_type", filters.type);
            }
            if (filters?.difficulty && filters.difficulty !== "all") {
                query = query.eq("difficulty", filters.difficulty);
            }
            if (filters?.category && filters.category !== "all") {
                query = query.eq("category", filters.category);
            }
            if (filters?.search) {
                query = query.ilike("question_text", `%${filters.search}%`);
            }

            const { data, error } = await query;
            if (error) throw error;
            return data || [];
        },
    });

    const createQuestion = useMutation({
        mutationFn: async (question: {
            question_text: string;
            question_type?: string;
            difficulty?: string;
            category?: string;
        }) => {
            const { data: { user } } = await supabase.auth.getUser();

            const { data, error } = await supabase
                .from("questions")
                .insert({
                    question_text: question.question_text,
                    question_type: question.question_type || "behavioral",
                    difficulty: question.difficulty || "medium",
                    category: question.category || null,
                    created_by: user?.id || null,
                })
                .select()
                .single();

            if (error) throw error;
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["questions"] });
        },
    });

    const updateQuestion = useMutation({
        mutationFn: async ({
            id,
            ...updates
        }: {
            id: string;
            question_text?: string;
            question_type?: string;
            difficulty?: string;
            category?: string;
        }) => {
            const { error } = await supabase
                .from("questions")
                .update(updates)
                .eq("id", id);

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["questions"] });
        },
    });

    const deleteQuestion = useMutation({
        mutationFn: async (id: string) => {
            const { error } = await supabase
                .from("questions")
                .delete()
                .eq("id", id);

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["questions"] });
        },
    });

    const bulkImportQuestions = useMutation({
        mutationFn: async (questions: Array<{
            question_text: string;
            question_type?: string;
            difficulty?: string;
            category?: string;
        }>) => {
            const { data: { user } } = await supabase.auth.getUser();

            const questionsWithCreator = questions.map(q => ({
                ...q,
                question_type: q.question_type || "behavioral",
                difficulty: q.difficulty || "medium",
                created_by: user?.id || null,
            }));

            const { error } = await supabase
                .from("questions")
                .insert(questionsWithCreator);

            if (error) throw error;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["questions"] });
        },
    });

    // Get unique categories for filtering
    const { data: categories = [] } = useQuery({
        queryKey: ["question-categories"],
        queryFn: async () => {
            const { data } = await supabase
                .from("questions")
                .select("category")
                .not("category", "is", null);

            const uniqueCategories = [...new Set(data?.map(d => d.category).filter(Boolean))];
            return uniqueCategories as string[];
        },
    });

    return {
        questions,
        categories,
        isLoading,
        error,
        refetch,
        createQuestion,
        updateQuestion,
        deleteQuestion,
        bulkImportQuestions,
    };
}
