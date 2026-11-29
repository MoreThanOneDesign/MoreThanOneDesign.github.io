import {
    requireAuth,
    getCurrentProfile,
    signOut
} from "./services/auth-guard.js";

import { supabase } from "./services/supabase-client.js";


async function initializeDashboard() {
    /*
     * Eerst controleren of de gebruiker is ingelogd.
     * Zonder geldige sessie stuurt requireAuth()
     * automatisch terug naar login.html.
     */
    const session = await requireAuth();

    if (!session) {
        return;
    }


    /*
     * Daarna halen we het MoreThanOne-profiel op.
     * Hierin staat onder andere de rol:
     * owner / admin / editor / viewer
     */
    const profile = await getCurrentProfile();

    if (!profile) {
        console.error(
            "No platform profile could be loaded."
        );

        return;
    }


    console.log(
        "Logged in as:",
        profile.display_name,
        `(${profile.role})`
    );


    updateUserInterface(profile);
    setupLogout();
    await loadProductStats();
}

async function loadProductStats() {

    try {

        const {
            data,
            error
        } = await supabase
            .from("products")
            .select(
                "id, product_status, publish_status"
            );

        if (error) {
            console.error(
                "Could not load product statistics:",
                error
            );

            return;
        }


        const products =
            data || [];


        const totalProducts =
            products.length;


        const publishedProducts =
            products.filter(
                (product) =>
                    product.publish_status ===
                    "published"
            ).length;


        const draftProducts =
            products.filter(
                (product) =>
                    product.publish_status ===
                    "draft"
            ).length;


        console.log(
            "Product statistics:",
            {
                totalProducts,
                publishedProducts,
                draftProducts
            }
        );

        const productsElement =
    document.querySelector(
        "[data-dashboard-products]"
    );

const productsTextElement =
    document.querySelector(
        "[data-dashboard-products-text]"
    );


if (productsElement) {

    productsElement.textContent =
        totalProducts;
}


if (productsTextElement) {

    if (totalProducts === 0) {

        productsTextElement.textContent =
            "Create your first product";

    } else if (totalProducts === 1) {

        productsTextElement.textContent =
            `${publishedProducts} published · ${draftProducts} draft`;

    } else {

        productsTextElement.textContent =
            `${publishedProducts} published · ${draftProducts} drafts`;
    }
}

    } catch (error) {

        console.error(
            "Unexpected product statistics error:",
            error
        );
    }
}

function updateUserInterface(profile) {
    /*
     * Deze selectors zijn alvast voorbereid.
     *
     * Als deze elementen nog niet in dashboard.html
     * bestaan, gebeurt er simpelweg niets.
     */

    const nameElements =
        document.querySelectorAll(
            "[data-current-user-name]"
        );

    const roleElements =
        document.querySelectorAll(
            "[data-current-user-role]"
        );


    nameElements.forEach((element) => {
        element.textContent =
            profile.display_name || "User";
    });


    roleElements.forEach((element) => {
        element.textContent =
            formatRole(profile.role);
    });
}


function setupLogout() {
    const logoutButtons =
        document.querySelectorAll(
            "[data-logout]"
        );


    logoutButtons.forEach((button) => {
        button.addEventListener(
            "click",
            async () => {
                button.disabled = true;

                const success =
                    await signOut();

                if (!success) {
                    button.disabled = false;
                }
            }
        );
    });
}


function formatRole(role) {
    if (!role) {
        return "";
    }

    return (
        role.charAt(0).toUpperCase() +
        role.slice(1)
    );
}


initializeDashboard();