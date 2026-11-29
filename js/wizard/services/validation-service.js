/* ==========================================
   MORETHANONE PLATFORM
   VALIDATION SERVICE
========================================== */

export const ValidationService = {

    /* ======================================
       GENERAL
    ====================================== */

    hasText(value) {
        return (
            typeof value === "string" &&
            value.trim().length > 0
        );
    },


    /* ======================================
       STEP 1 — PRODUCT TYPE
    ====================================== */

    isProductTypeComplete(state) {

        return this.hasText(
            state.selectedProductType
        );
    },


    /* ======================================
       STEP 2 — INFORMATION
    ====================================== */

    isInformationComplete(state) {

        return (
            this.hasText(
                state.productName
            ) &&

            this.hasText(
                state.shortDescription
            )
        );
    },


    /* ======================================
       STEP 3 — IMAGES
    ====================================== */

    isImagesComplete(state) {

        return (
            Array.isArray(
                state.images
            ) &&

            state.images.length > 0
        );
    },


    /* ======================================
       STEP 4 — DIGITAL FILES
    ====================================== */

    isFilesComplete(state) {

        /*
         * Only digital products require
         * downloadable files.
         */

        if (
            state.selectedProductType !==
            "digital"
        ) {

            return true;
        }


        /*
         * Digital products need at least
         * one uploaded file.
         */

        if (
            !Array.isArray(
                state.files
            ) ||

            state.files.length === 0
        ) {

            return false;
        }


        /*
         * At least one file must be available
         * as a customer download.
         */

        return state.files.some(
            (file) =>
                file.customerDownload ===
                true
        );
    },


    /* ======================================
       STEP 5 — PRICING
    ====================================== */

    isPricingComplete(state) {

        const regularPrice =
            Number(
                state.regularPrice
            );


        const salePrice =
            state.salePrice === ""
                ? null
                : Number(
                    state.salePrice
                );


        /*
         * Regular price is required.
         */

        if (
            state.regularPrice === "" ||

            Number.isNaN(
                regularPrice
            ) ||

            regularPrice < 0
        ) {

            return false;
        }


        /*
         * Sale price is optional.
         *
         * If entered:
         * - it must be valid
         * - it cannot be negative
         * - it must be lower than
         *   the regular price
         */

        if (
            salePrice !== null &&

            (
                Number.isNaN(
                    salePrice
                ) ||

                salePrice < 0 ||

                salePrice >=
                    regularPrice
            )
        ) {

            return false;
        }


        return true;
    },


    /* ======================================
       STEP 6 — ORGANIZATION
    ====================================== */

    isOrganizationComplete(state) {

        /*
         * Category is required.
         *
         * Subcategory, collections and tags
         * are optional.
         */

        return this.hasText(
            state.category
        );
    },


    /* ======================================
       STEP 7 — SEO
    ====================================== */

    isSeoComplete(state) {

        const seoTitle =
            typeof state.seoTitle ===
            "string"
                ? state.seoTitle.trim()
                : "";


        const seoDescription =
            typeof state.seoDescription ===
            "string"
                ? state.seoDescription.trim()
                : "";


        /*
         * Both fields are required.
         */

        if (
            !seoTitle ||
            !seoDescription
        ) {

            return false;
        }


        /*
         * SEO title should not be excessively
         * long.
         *
         * We allow up to 70 characters.
         */

        if (
            seoTitle.length > 70
        ) {

            return false;
        }


        /*
         * SEO description should not be
         * excessively long.
         *
         * We allow up to 170 characters.
         */

        if (
            seoDescription.length > 170
        ) {

            return false;
        }


        return true;
    },


    /* ======================================
       STEP 8 — PREVIEW
    ====================================== */

    isPreviewComplete(state) {

        return (
            state.previewApproved ===
            true
        );
    },


    /* ======================================
       STEP 9 — PUBLISH
    ====================================== */

    isPublishComplete(state) {

        return (
            state.publishStatus ===
            "published"
        );
    },


    /* ======================================
       FULL PRODUCT VALIDATION
    ====================================== */

    isProductReady(state) {

        return (
            this.isProductTypeComplete(
                state
            ) &&

            this.isInformationComplete(
                state
            ) &&

            this.isImagesComplete(
                state
            ) &&

            this.isFilesComplete(
                state
            ) &&

            this.isPricingComplete(
                state
            ) &&

            this.isOrganizationComplete(
                state
            ) &&

            this.isSeoComplete(
                state
            ) &&

            this.isPreviewComplete(
                state
            )
        );
    }
};