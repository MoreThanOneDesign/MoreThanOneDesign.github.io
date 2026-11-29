/* ==========================================
   MORETHANONE PLATFORM
   STORAGE SERVICE
========================================== */

const STORAGE_KEY =
    "morethanone-product-wizard-draft";

export const StorageService = {
    save(state, currentStep) {
        const safeState = {
            ...state,

            /*
             * Object URLs en File-objecten zijn alleen
             * tijdelijk bruikbaar en worden daarom
             * niet in localStorage opgeslagen.
             */
            images: []
        };

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                state: safeState,
                currentStep
            })
        );
    },

    load() {
        const savedDraft =
            localStorage.getItem(STORAGE_KEY);

        if (!savedDraft) {
            return null;
        }

        try {
            return JSON.parse(savedDraft);
        } catch (error) {
            console.error(
                "The saved product draft could not be read.",
                error
            );

            return null;
        }
    },

    clear() {
        localStorage.removeItem(STORAGE_KEY);
    }
};