/* ==========================================
   MORETHANONE PLATFORM
   SLUG SERVICE
========================================== */

export const SlugService = {
    create(value = "") {
        return String(value)
            .toLowerCase()
            .trim()
            .replace(/[^\p{L}\p{N}]+/gu, "-")
            .replace(/^-+|-+$/g, "");
    }
};