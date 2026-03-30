import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Profile {
    user_id: string;
    full_name: string | null;
    email: string | null;
    is_approved: boolean | null;
    is_active: boolean | null;
}

export const useProfile = () => {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (user) {
                    const { data, error } = await supabase
                        .from('profiles')
                        .select('user_id, full_name, email, is_approved, is_active')
                        .eq('user_id', user.id)
                        .single();

                    if (error) throw error;
                    setProfile(data ? {
                        user_id: data.user_id,
                        full_name: data.full_name ?? null,
                        email: data.email ?? null,
                        is_approved: data.is_approved ?? false,
                        is_active: data.is_active ?? true
                    } : null);
                }
            } catch (error) {
                console.error('Error fetching profile:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, []);

    return { profile, loading };
};
