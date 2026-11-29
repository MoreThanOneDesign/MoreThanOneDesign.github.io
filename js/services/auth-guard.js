import { supabase } from "./supabase-client.js";


export async function requireAuth() {
    try {
        const {
            data: { session },
            error
        } = await supabase.auth.getSession();

        if (error) {
            console.error(
                "Could not check authentication:",
                error
            );

            redirectToLogin();
            return null;
        }

        if (!session) {
            redirectToLogin();
            return null;
        }

        return session;

    } catch (error) {
        console.error(
            "Unexpected authentication error:",
            error
        );

        redirectToLogin();
        return null;
    }
}


export async function getCurrentUser() {
    try {
        const {
            data: { user },
            error
        } = await supabase.auth.getUser();

        if (error) {
            console.error(
                "Could not get current user:",
                error
            );

            return null;
        }

        return user;

    } catch (error) {
        console.error(
            "Unexpected user error:",
            error
        );

        return null;
    }
}


export async function getCurrentProfile() {
    const user = await getCurrentUser();

    if (!user) {
        return null;
    }

    try {
        const {
            data,
            error
        } = await supabase
            .from("profiles")
            .select(`
                id,
                display_name,
                role,
                created_at,
                updated_at
            `)
            .eq("id", user.id)
            .single();

        if (error) {
            console.error(
                "Could not load user profile:",
                error
            );

            return null;
        }

        return data;

    } catch (error) {
        console.error(
            "Unexpected profile error:",
            error
        );

        return null;
    }
}


export async function signOut() {
    try {
        const {
            error
        } = await supabase.auth.signOut();

        if (error) {
            console.error(
                "Could not sign out:",
                error
            );

            return false;
        }

        window.location.replace("./login.html");

        return true;

    } catch (error) {
        console.error(
            "Unexpected sign-out error:",
            error
        );

        return false;
    }
}


function redirectToLogin() {
    const currentPage =
        window.location.pathname
            .split("/")
            .pop();

    if (currentPage === "login.html") {
        return;
    }

    window.location.replace("./login.html");
}