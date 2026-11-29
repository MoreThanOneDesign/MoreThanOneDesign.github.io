/* ==========================================
   MORETHANONE PLATFORM
   PRODUCT EDITOR
========================================== */

import { renderWizardStep } from "./wizard/index.js";

import { FileService } from "./wizard/services/file-service.js";
import { ValidationService } from "./wizard/services/validation-service.js";
import { supabase } from "./services/supabase-client.js";

import {
    requireAuth,
    getCurrentUser
} from "./services/auth-guard.js";


/* ==========================================
   PRODUCT EDITOR
========================================== */

const ProductEditor = {

    /* ======================================
       GENERAL
    ====================================== */

    currentStep: 1,
    totalSteps: 9,

    elements: {},
    savedStatusTimer: null,


    /* ======================================
       PRODUCT STATE
    ====================================== */

    state: {

        /* STEP 1 — PRODUCT TYPE */
        id: null,

        selectedProductType: "digital",


        /* STEP 2 — INFORMATION */

        productName: "",
        slug: "",
        shortDescription: "",
        fullDescription: "",

        internalNotes: "",
        sku: "",
        brand: "MoreThanOneDesign",
        author: "",
        language: "English",

        productStatus: "draft",
        visibility: "public",
        featuredProduct: false,
        releaseDate: "",


        /* STEP 3 — IMAGES */

        images: [],
        mainImageId: null,


        /* STEP 4 — DIGITAL FILES */

        files: [],


        /* STEP 5 — PRICING */

        regularPrice: "",
        salePrice: "",
        currency: "EUR",

        taxable: true,
        vatRate: "21",


        /* STEP 6 — ORGANIZATION */

        category: "",
        subcategory: "",
        collections: [],
        tags: [],
        categoryId: null,
        subcategoryId: null,
        collectionIds: [],
        tagIds: [],
        catalog: { categories: [], collections: [], tags: [] },
        catalogLoaded: false,


        /* STEP 7 — SEO */

        seoTitle: "",
        seoDescription: "",


        /* STEP 8 — PREVIEW */

        previewApproved: false,


        /* STEP 9 — PUBLISH */

        publishStatus: "draft"
    },


    /* ======================================
       INITIALIZE
    ====================================== */

    async init() {

        this.cacheElements();

        if (
            !this.elements.content ||
            !this.elements.nextButton ||
            !this.elements.previousButton
        ) {

            console.error(
                "The Product Wizard could not start because required HTML elements are missing."
            );

            return;
        }

        await this.loadExistingProduct();

        this.bindEvents();

        await this.loadCatalog();

        this.renderCurrentStep();

        this.updateInterface();
    },

    async loadExistingProduct() {

    const params =
        new URLSearchParams(
            window.location.search
        );

    const productId =
        params.get("id");


    /*
     * No ID means we are creating
     * a brand-new product.
     */

    if (!productId) {
        return true;
    }


    try {

        const {
            data,
            error
        } = await supabase
            .from("products")
            .select("*")
            .eq(
                "id",
                productId
            )
            .single();


        if (error) {

            console.error(
                "Could not load product:",
                error
            );

            this.showStepError(
                "The product could not be loaded."
            );

            return false;
        }


        /*
         * Convert Supabase column names
         * back to Product Editor state.
         */

        this.state.id =
            data.id;

        this.state.selectedProductType =
            data.product_type || "";

        this.state.productName =
            data.product_name || "";

        this.state.slug =
            data.slug || "";

        this.state.shortDescription =
            data.short_description || "";

        this.state.fullDescription =
            data.full_description || "";

        this.state.internalNotes =
            data.internal_notes || "";

        this.state.sku =
            data.sku || "";

        this.state.brand =
            data.brand || "MoreThanOneDesign";

        this.state.author =
            data.author || "";

        this.state.language =
            data.language || "English";

        this.state.productStatus =
            data.product_status || "draft";

        this.state.publishStatus =
            data.publish_status || "draft";

        this.state.visibility =
            data.visibility || "public";

        this.state.featuredProduct =
            Boolean(
                data.featured_product
            );

        this.state.releaseDate =
            data.release_date || "";

        this.state.regularPrice =
            data.regular_price ?? "";

        this.state.salePrice =
            data.sale_price ?? "";

        this.state.currency =
            data.currency || "EUR";

        this.state.taxable =
            Boolean(
                data.taxable
            );

        this.state.vatRate =
            data.vat_rate ?? "";

        this.state.category =
            data.category || "";

        this.state.subcategory =
            data.subcategory || "";

        this.state.collections =
            Array.isArray(data.collections)
                ? data.collections
                : [];

        this.state.tags =
            Array.isArray(data.tags)
                ? data.tags
                : [];

        this.state.categoryId = data.category_id || null;
        this.state.subcategoryId = data.subcategory_id || null;
        this.state.collectionIds = data.collection_ids || [];
        this.state.tagIds = data.tag_ids || [];

        this.state.seoTitle =
            data.seo_title || "";

        this.state.seoDescription =
            data.seo_description || "";

        this.state.previewApproved =
            Boolean(
                data.preview_approved
            );

        this.state.images =
            Array.isArray(data.images)
                ? data.images
                : [];

        this.state.files =
            Array.isArray(data.files)
                ? data.files
                : [];


        /*
         * Restore the main image.
         */

        const mainImage =
            this.state.images.find(
                (image) =>
                    image.isMain
            );

        this.state.mainImageId =
            mainImage
                ? mainImage.id
                : null;


        console.log(
            "Existing product loaded:",
            data
        );


        return true;

    } catch (error) {

        console.error(
            "Unexpected product loading error:",
            error
        );

        this.showStepError(
            "Something went wrong while loading the product."
        );

        return false;
    }
},


    async loadCatalog() {
        const tables = {categories:'catalog_categories',collections:'catalog_collections',tags:'catalog_tags'};
        try {
            const results = await Promise.all(Object.entries(tables).map(async ([key,table]) => {
                const {data,error} = await supabase.from(table).select(key === 'categories' ? 'id,name,parent_id,is_active' : 'id,name,is_active').order('name');
                // Only categories have parent_id.
                return [key,data,error];
            }));
            for (const [key,data,error] of results) {
                if (error) throw error;
                this.state.catalog[key] = data || [];
            }
            this.state.catalogLoaded = true;
        } catch (error) {
            console.error('Could not load catalog:',error);
            this.state.catalogLoaded = false;
        }
    },

    syncOrganizationNames() {
        const {catalog} = this.state;
        const lookup = (kind,id) => catalog[kind].find(x => x.id === id)?.name || '';
        this.state.category = lookup('categories',this.state.categoryId);
        this.state.subcategory = lookup('categories',this.state.subcategoryId);
        this.state.collections = this.state.collectionIds.map(id=>lookup('collections',id)).filter(Boolean);
        this.state.tags = this.state.tagIds.map(id=>lookup('tags',id)).filter(Boolean);
    },

    async createCatalogItem(kind) {
        const tables = {categories:'catalog_categories',collections:'catalog_collections',tags:'catalog_tags'};
        if (!tables[kind]) return;
        const name = prompt(`New ${kind.slice(0,-1)} name:`)?.trim();
        if (!name) return;
        const slug = this.createSlugFromName(name);
        if (!slug) return;
        const payload = {name,slug};
        if (kind === 'categories') payload.parent_id = this.state.categoryId || null;
        const {data,error} = await supabase.from(tables[kind]).insert(payload).select(kind === 'categories' ? 'id,name,parent_id,is_active' : 'id,name,is_active').single();
        if (error) {this.showStepError(`Unable to create item: ${error.message}`);return;}
        await this.loadCatalog();
        if (kind === 'categories') {
            if (payload.parent_id) this.state.subcategoryId = data.id;
            else {this.state.categoryId = data.id;this.state.subcategoryId = null;}
        } else if (kind === 'collections') this.state.collectionIds = [...new Set([...this.state.collectionIds,data.id])];
        else this.state.tagIds = [...new Set([...this.state.tagIds,data.id])];
        this.syncOrganizationNames();
        this.renderCurrentStep(false);
    },

    /* ======================================
       CACHE ELEMENTS
    ====================================== */

    cacheElements() {

        this.elements.content =
            document.querySelector(
                "#wizard-content"
            );

        this.elements.nextButton =
            document.querySelector(
                "#wizard-next-button"
            );

        this.elements.previousButton =
            document.querySelector(
                "#wizard-previous-button"
            );

        this.elements.saveButton =
            document.querySelector(
                "#wizard-save-button"
            );

        this.elements.progressSteps =
            document.querySelectorAll(
                "[data-wizard-step]"
            );

        this.elements.checklistItems =
            document.querySelectorAll(
                "[data-checklist-step]"
            );

        this.elements.savedStatus =
            document.querySelector(
                "[data-saved-status]"
            );
    },


    /* ======================================
       EVENTS
    ====================================== */

    bindEvents() {

        /* ----------------------------------
           CLICK EVENTS
        ---------------------------------- */

        this.elements.content.addEventListener(
            "click",
            (event) => {

                const createButton = event.target.closest("[data-org-create]");
                if (createButton) { this.createCatalogItem(createButton.dataset.orgCreate); return; }

                const productTypeButton =
                    event.target.closest(
                        "[data-product-type]"
                    );

                if (productTypeButton) {

                    this.selectProductType(
                        productTypeButton.dataset.productType
                    );

                    return;
                }


                const setMainImageButton =
                    event.target.closest(
                        "[data-set-main-image]"
                    );

                if (setMainImageButton) {

                    this.setMainImage(
                        setMainImageButton.dataset.setMainImage
                    );

                    return;
                }


                const removeImageButton =
                    event.target.closest(
                        "[data-remove-image]"
                    );

                if (removeImageButton) {

                    this.removeImage(
                        removeImageButton.dataset.removeImage
                    );

                    return;
                }


                const removeFileButton =
                    event.target.closest(
                        "[data-remove-file]"
                    );

                if (removeFileButton) {

                    this.removeFile(
                        removeFileButton.dataset.removeFile
                    );

                    return;
                }


                const approvePreviewButton =
                    event.target.closest(
                        "[data-approve-preview]"
                    );

                if (approvePreviewButton) {

                    this.state.previewApproved = true;

                    this.renderCurrentStep(false);
                    this.updateInterface();
                    this.showSavedStatus();

                    return;
                }


                const unapprovePreviewButton =
                    event.target.closest(
                        "[data-unapprove-preview]"
                    );

                if (unapprovePreviewButton) {

                    this.state.previewApproved = false;

                    this.renderCurrentStep(false);
                    this.updateInterface();
                    this.showSavedStatus();

                    return;
                }


                const publishProductButton =
                    event.target.closest(
                        "[data-publish-product]"
                    );

                if (publishProductButton) {

                    this.publishProduct();

                    return;
                }


                const saveAsDraftButton =
                    event.target.closest(
                        "[data-save-as-draft]"
                    );

                if (saveAsDraftButton) {

                    this.state.publishStatus = "draft";
                    this.state.productStatus = "draft";

                    this.saveDraft();

                    this.renderCurrentStep(false);
                    this.updateInterface();

                    return;
                }
            }
        );


        /* ----------------------------------
           INPUT EVENTS
        ---------------------------------- */

        this.elements.content.addEventListener(
            "input",
            (event) => {

                const target = event.target;


                /* IMAGE ALT TEXT */

                if (
                    target.matches(
                        "[data-image-alt]"
                    )
                ) {

                    this.updateImageAlt(
                        target.dataset.imageAlt,
                        target.value
                    );

                    return;
                }


                /* DIGITAL FILE TEXT FIELDS */

                if (
                    this.handleFileTextInput(
                        target
                    )
                ) {
                    return;
                }


                /* NORMAL FORM FIELD */

                this.handleFormInput(
                    target
                );
            }
        );


        /* ----------------------------------
           CHANGE EVENTS
        ---------------------------------- */

        this.elements.content.addEventListener(
            "change",
            (event) => {

                const target = event.target;


                /* PRODUCT IMAGES */

                if (
                    target.id ===
                    "product-images"
                ) {

                    this.addImages(
                        target.files
                    );

                    return;
                }


                /* DIGITAL FILES */

                if (
                    target.id ===
                    "product-files"
                ) {

                    this.addFiles(
                        target.files
                    );

                    return;
                }


                /* DIGITAL FILE SETTINGS */

                if (
                    this.handleFileSettingChange(
                        target
                    )
                ) {
                    return;
                }


                if (target.matches('[data-org-select]')) {
                    const kind = target.dataset.orgSelect;
                    const id = target.value;
                    if (kind === 'category') {this.state.categoryId = id || null;this.state.subcategoryId = null;this.renderCurrentStep(false);}
                    if (kind === 'subcategory') this.state.subcategoryId = id || null;
                    this.syncOrganizationNames();this.updateInterface();return;
                }
                if (target.matches('[data-org-check]')) {
                    const prop = target.dataset.orgCheck === 'collections' ? 'collectionIds' : 'tagIds';
                    this.state[prop] = target.checked
                        ? [...new Set([...this.state[prop],target.value])]
                        : this.state[prop].filter(id=>id!==target.value);
                    this.syncOrganizationNames();this.updateInterface();return;
                }

                /* NORMAL FORM FIELD */

                this.handleFormInput(
                    target
                );


                /* TAX */

                if (
                    target.name ===
                    "taxable"
                ) {

                    this.renderCurrentStep(
                        false
                    );
                }


                /* CURRENCY */

                if (
                    target.name ===
                    "currency"
                ) {

                    this.updateCurrencySymbols();
                }
            }
        );


        /* ----------------------------------
           NEXT
        ---------------------------------- */

        this.elements.nextButton.addEventListener(
            "click",
            () => {

                this.goToNextStep();
            }
        );


        /* ----------------------------------
           PREVIOUS
        ---------------------------------- */

        this.elements.previousButton.addEventListener(
            "click",
            () => {

                this.goToPreviousStep();
            }
        );


        /* ----------------------------------
           SAVE DRAFT
        ---------------------------------- */

        if (
            this.elements.saveButton
        ) {

            this.elements.saveButton.addEventListener(
                "click",
                () => {

                    this.saveDraft();
                }
            );
        }


        /* ----------------------------------
           PROGRESS NAVIGATION
        ---------------------------------- */

        this.elements.progressSteps.forEach(
            (stepElement) => {

                stepElement.addEventListener(
                    "click",
                    () => {

                        const step =
                            Number(
                                stepElement.dataset.wizardStep
                            );

                        if (
                            !Number.isInteger(step)
                        ) {
                            return;
                        }

                        if (
                            step < 1 ||
                            step > this.totalSteps
                        ) {
                            return;
                        }


                        /* Backwards is always allowed */

                        if (
                            step <
                            this.currentStep
                        ) {

                            this.currentStep =
                                step;

                            this.renderCurrentStep();

                            return;
                        }


                        /* Forward navigation must validate */

                        if (
                            step >
                            this.currentStep
                        ) {

                            if (
                                !this.canLeaveCurrentStep()
                            ) {
                                return;
                            }
                        }


                        this.currentStep =
                            step;

                        this.renderCurrentStep();
                    }
                );
            }
        );
    },


    /* ======================================
       STEP 1 — PRODUCT TYPE
    ====================================== */

    selectProductType(
        productType
    ) {

        if (
            !productType
        ) {
            return;
        }

        this.state.selectedProductType =
            productType;

        this.renderCurrentStep(
            false
        );

        this.updateInterface();

        this.showSavedStatus();
    },


    /* ======================================
       GENERAL FORM INPUT
    ====================================== */

    handleFormInput(
        target
    ) {

        if (
            !target ||
            !target.name
        ) {
            return;
        }

        const name =
            target.name;


        /* ----------------------------------
           COLLECTIONS AND TAGS
        ---------------------------------- */

        if (
            name === "collections" ||
            name === "tags"
        ) {

            this.state[name] =
                target.value
                    .split(",")
                    .map(
                        (item) =>
                            item.trim()
                    )
                    .filter(Boolean);

            this.updateInterface();
            this.showSavedStatus();

            return;
        }


        /* ----------------------------------
           CHECKBOXES
        ---------------------------------- */

        if (
            target.type ===
            "checkbox"
        ) {

            this.state[name] =
                target.checked;

            this.updateInterface();
            this.showSavedStatus();

            return;
        }


        /* ----------------------------------
           NORMAL INPUT
        ---------------------------------- */

        this.state[name] =
            target.value;


        /* ----------------------------------
           AUTO SLUG
        ---------------------------------- */

        if (
            name === "productName"
        ) {

            this.state.slug =
                this.createSlugFromName(
                    target.value
                );

            const slugInput =
                this.elements.content
                    .querySelector(
                        '[name="slug"]'
                    );

            if (
                slugInput
            ) {

                slugInput.value =
                    this.state.slug;
            }


            /*
             * Use product name as SEO title
             * only while SEO title is empty.
             */

            if (
                !this.state.seoTitle
            ) {

                this.state.seoTitle =
                    target.value;
            }
        }


        /* ----------------------------------
           SEO FALLBACK DESCRIPTION
        ---------------------------------- */

        if (
            name === "shortDescription" &&
            !this.state.seoDescription
        ) {

            this.state.seoDescription =
                target.value;
        }


        this.updateCharacterCount(
            target
        );

        this.updateInterface();

        this.showSavedStatus();
    },


    /* ======================================
       SLUG
    ====================================== */

    createSlugFromName(
        value = ""
    ) {

        return String(value)

            .toLowerCase()

            .trim()

            .normalize("NFD")

            .replace(
                /[\u0300-\u036f]/g,
                ""
            )

            .replace(
                /[^a-z0-9]+/g,
                "-"
            )

            .replace(
                /^-+|-+$/g,
                ""
            );
    },


    /* ======================================
       CHARACTER COUNT
    ====================================== */

    updateCharacterCount(
        target
    ) {

        if (
            !target.id
        ) {
            return;
        }

        const counter =
            this.elements.content
                .querySelector(
                    `[data-character-count="${target.id}"]`
                );

        if (
            !counter
        ) {
            return;
        }

        counter.textContent =
            target.value.length;
    },


    /* ======================================
       STEP 3 — IMAGES
    ====================================== */

    addImages(
        fileList
    ) {

        if (
            !fileList ||
            fileList.length === 0
        ) {
            return;
        }

        const newImages =
            Array.from(fileList)

                .filter(
                    (file) =>
                        file.type.startsWith(
                            "image/"
                        )
                )

                .map(
                    (file) => {

                        const id =
                            crypto.randomUUID();

                        return {
                            id,

                            name:
                                file.name,

                            type:
                                file.type,

                            size:
                                file.size,

                            sizeLabel:
                                this.formatFileSize(
                                    file.size
                                ),

                            alt:
                                "",

                            url:
                                URL.createObjectURL(
                                    file
                                ),

                            file
                        };
                    }
                );

        if (
            newImages.length === 0
        ) {
            return;
        }

        this.state.images.push(
            ...newImages
        );


        if (
            !this.state.mainImageId
        ) {

            this.state.mainImageId =
                newImages[0].id;
        }


        this.renderCurrentStep(
            false
        );

        this.updateInterface();

        this.showSavedStatus();
    },


    removeImage(
        imageId
    ) {

        if (
            !imageId
        ) {
            return;
        }

        const image =
            this.state.images.find(
                (item) =>
                    item.id === imageId
            );

        if (
            image?.url
        ) {

            URL.revokeObjectURL(
                image.url
            );
        }


        this.state.images =
            this.state.images.filter(
                (item) =>
                    item.id !== imageId
            );


        if (
            this.state.mainImageId ===
            imageId
        ) {

            this.state.mainImageId =
                this.state.images[0]?.id ??
                null;
        }


        this.renderCurrentStep(
            false
        );

        this.updateInterface();

        this.showSavedStatus();
    },


    setMainImage(
        imageId
    ) {

        const exists =
            this.state.images.some(
                (image) =>
                    image.id === imageId
            );

        if (
            !exists
        ) {
            return;
        }

        this.state.mainImageId =
            imageId;

        this.renderCurrentStep(
            false
        );

        this.updateInterface();

        this.showSavedStatus();
    },


    updateImageAlt(
        imageId,
        value
    ) {

        const image =
            this.state.images.find(
                (item) =>
                    item.id === imageId
            );

        if (
            !image
        ) {
            return;
        }

        image.alt =
            value;

        this.showSavedStatus();
    },


    /* ======================================
       STEP 4 — DIGITAL FILES
    ====================================== */

    addFiles(
        fileList
    ) {

        const newFiles =
            FileService.createFiles(
                fileList
            );

        if (
            newFiles.length === 0
        ) {
            return;
        }

        this.state.files.push(
            ...newFiles
        );

        this.renderCurrentStep(
            false
        );

        this.updateInterface();

        this.showSavedStatus();
    },


    removeFile(
        fileId
    ) {

        if (
            !fileId
        ) {
            return;
        }

        this.state.files =
            FileService.removeFile(
                this.state.files,
                fileId
            );

        this.renderCurrentStep(
            false
        );

        this.updateInterface();

        this.showSavedStatus();
    },


    handleFileTextInput(
        target
    ) {

        if (
            !(
                target instanceof
                HTMLInputElement
            )
        ) {
            return false;
        }


        /* VERSION */

        const versionId =
            target.dataset.fileVersion;

        if (
            versionId
        ) {

            this.state.files =
                FileService.updateFile(
                    this.state.files,
                    versionId,
                    {
                        version:
                            target.value
                    }
                );

            this.showSavedStatus();

            return true;
        }


        /* MAXIMUM DOWNLOADS */

        const maxDownloadsId =
            target.dataset.fileMaxDownloads;

        if (
            maxDownloadsId
        ) {

            this.state.files =
                FileService.updateFile(
                    this.state.files,
                    maxDownloadsId,
                    {
                        maxDownloads:
                            target.value
                    }
                );

            this.showSavedStatus();

            return true;
        }


        return false;
    },


    handleFileSettingChange(
        target
    ) {

        if (
            !(
                target instanceof
                HTMLInputElement
            )
        ) {
            return false;
        }


        /* CUSTOMER DOWNLOAD */

        const customerDownloadId =
            target.dataset.fileCustomerDownload;

        if (
            customerDownloadId
        ) {

            this.state.files =
                FileService.updateFile(
                    this.state.files,
                    customerDownloadId,
                    {
                        customerDownload:
                            target.checked
                    }
                );

            this.updateInterface();

            this.showSavedStatus();

            return true;
        }


        /* UNLIMITED DOWNLOADS */

        const unlimitedId =
            target.dataset.fileUnlimited;

        if (
            unlimitedId
        ) {

            const currentFile =
                this.state.files.find(
                    (file) =>
                        file.id ===
                        unlimitedId
                );

            this.state.files =
                FileService.updateFile(
                    this.state.files,
                    unlimitedId,
                    {
                        unlimitedDownloads:
                            target.checked,

                        maxDownloads:
                            target.checked
                                ? ""
                                : currentFile
                                    ?.maxDownloads ??
                                  ""
                    }
                );

            this.renderCurrentStep(
                false
            );

            this.updateInterface();

            this.showSavedStatus();

            return true;
        }


        return false;
    },


    /* ======================================
       NAVIGATION
    ====================================== */

    goToNextStep() {

        if (
            !this.canLeaveCurrentStep()
        ) {
            return;
        }

        if (
            this.currentStep >=
            this.totalSteps
        ) {
            return;
        }

        this.currentStep += 1;

        this.renderCurrentStep();
    },


    goToPreviousStep() {

        if (
            this.currentStep <= 1
        ) {
            return;
        }

        this.currentStep -= 1;

        this.renderCurrentStep();
    },


    /* ======================================
       STEP VALIDATION
    ====================================== */

    canLeaveCurrentStep() {

        this.clearStepError();


        /* ----------------------------------
           STEP 1 — PRODUCT TYPE
        ---------------------------------- */

        if (
            this.currentStep === 1 &&
            !ValidationService
                .isProductTypeComplete(
                    this.state
                )
        ) {

            this.showStepError(
                "Choose a product type before continuing."
            );

            return false;
        }


        /* ----------------------------------
           STEP 2 — INFORMATION
        ---------------------------------- */

        if (
            this.currentStep === 2 &&
            !ValidationService
                .isInformationComplete(
                    this.state
                )
        ) {

            this.showStepError(
                "Enter a product name and short description before continuing."
            );

            return false;
        }


        /* ----------------------------------
           STEP 3 — IMAGES
        ---------------------------------- */

        if (
            this.currentStep === 3 &&
            !ValidationService
                .isImagesComplete(
                    this.state
                )
        ) {

            this.showStepError(
                "Upload at least one product image before continuing."
            );

            return false;
        }


        /* ----------------------------------
           STEP 4 — DIGITAL FILES
        ---------------------------------- */

        if (
            this.currentStep === 4 &&
            !ValidationService
                .isFilesComplete(
                    this.state
                )
        ) {

            this.showStepError(
                "Upload at least one customer download file before continuing."
            );

            return false;
        }


        /* ----------------------------------
           STEP 5 — PRICING
        ---------------------------------- */

        if (
            this.currentStep === 5 &&
            !ValidationService
                .isPricingComplete(
                    this.state
                )
        ) {

            if (
                this.state.regularPrice ===
                ""
            ) {

                this.showStepError(
                    "Enter a regular price before continuing."
                );

                return false;
            }


            if (
                this.state.salePrice !==
                    "" &&
                Number(
                    this.state.salePrice
                ) >=
                    Number(
                        this.state.regularPrice
                    )
            ) {

                this.showStepError(
                    "Sale price must be lower than the regular price."
                );

                return false;
            }


            this.showStepError(
                "Check the pricing information before continuing."
            );

            return false;
        }


        /* ----------------------------------
           STEP 6 — ORGANIZATION
        ---------------------------------- */

        if (
            this.currentStep === 6 &&
            !ValidationService
                .isOrganizationComplete(
                    this.state
                )
        ) {

            this.showStepError(
                "Choose a category before continuing."
            );

            return false;
        }


        /* ----------------------------------
           STEP 7 — SEO
        ---------------------------------- */

        if (
            this.currentStep === 7 &&
            !ValidationService
                .isSeoComplete(
                    this.state
                )
        ) {

            this.showStepError(
                "Enter an SEO title and SEO description before continuing."
            );

            return false;
        }


        /* ----------------------------------
           STEP 8 — PREVIEW
        ---------------------------------- */

        if (
            this.currentStep === 8 &&
            !ValidationService
                .isPreviewComplete(
                    this.state
                )
        ) {

            this.showStepError(
                "Review the product and approve the preview before continuing."
            );

            return false;
        }


        return true;
    },


    /* ======================================
       STEP ERROR
    ====================================== */

    showStepError(
        message
    ) {

        this.clearStepError();

        const error =
            document.createElement(
                "div"
            );

        error.className =
            "wizard-step-error";

        error.setAttribute(
            "role",
            "alert"
        );

        error.textContent =
            message;

        this.elements.content.prepend(
            error
        );
    },


    clearStepError() {

        const error =
            this.elements.content
                ?.querySelector(
                    ".wizard-step-error"
                );

        if (
            error
        ) {
            error.remove();
        }
    },


    /* ======================================
       STEP 9 — PUBLISH
    ====================================== */

    async publishProduct() {

    this.clearStepError();


    /*
     * Check whether all required
     * product sections are complete.
     */

    if (
    !ValidationService.isProductReady(
        this.state
    )
) {

        this.showStepError(
            "The product is not ready to publish yet. Check the incomplete sections first."
        );

        return;
    }


    /*
     * Store the previous statuses.
     * If publishing fails, we can
     * safely restore them.
     */

    const previousPublishStatus =
        this.state.publishStatus;

    const previousProductStatus =
        this.state.productStatus;


    /*
     * Mark the product as published.
     */

    this.state.publishStatus =
        "published";

    this.state.productStatus =
        "published";


    /*
     * saveDraft() now writes to Supabase.
     * Because state.id already contains
     * the product UUID, the existing
     * database row will be updated.
     */

    const saved =
        await this.saveDraft();


    /*
     * Publishing failed.
     */

    if (!saved) {

        this.state.publishStatus =
            previousPublishStatus;

        this.state.productStatus =
            previousProductStatus;

        this.updateInterface();

        return;
    }


    /*
     * Publishing succeeded.
     */

    this.renderCurrentStep(
        false
    );

    this.updateInterface();

    this.showSavedStatus(
        "Product published"
    );
},


    /* ======================================
       RENDER
    ====================================== */

    renderCurrentStep(
        scrollToTop = true
    ) {

        this.elements.content.innerHTML =
            renderWizardStep(
                this.currentStep,
                this.state
            );


        this.updateInterface();

        this.updateCurrencySymbols();

        this.updateAllCharacterCounters();


        if (
            scrollToTop
        ) {

            this.elements.content.scrollIntoView(
                {
                    behavior:
                        "smooth",

                    block:
                        "start"
                }
            );
        }
    },


    /* ======================================
       INTERFACE
    ====================================== */

    updateInterface() {

        this.updateNavigationButtons();

        this.updateProgress();

        this.updateChecklist();
    },


    /* ======================================
       BUTTONS
    ====================================== */

    updateNavigationButtons() {

        if (
            this.elements.previousButton
        ) {

            this.elements.previousButton.disabled =
                this.currentStep === 1;
        }


        if (
            this.elements.nextButton
        ) {

            if (
                this.currentStep ===
                this.totalSteps
            ) {

                this.elements.nextButton.style.display =
                    "none";
            }

            else {

                this.elements.nextButton.style.display =
                    "";
            }
        }
    },


    /* ======================================
       PROGRESS
    ====================================== */

    updateProgress() {

        this.elements.progressSteps.forEach(
            (stepElement) => {

                const step =
                    Number(
                        stepElement.dataset.wizardStep
                    );

                stepElement.classList.toggle(
                    "is-active",
                    step ===
                        this.currentStep
                );

                stepElement.classList.toggle(
                    "is-complete",
                    step <
                        this.currentStep
                );
            }
        );
    },


    /* ======================================
       CHECKLIST
    ====================================== */

    updateChecklist() {

    const completionStates = {

        1:
            ValidationService
                .isProductTypeComplete(
                    this.state
                ),

        2:
            ValidationService
                .isInformationComplete(
                    this.state
                ),

        3:
            ValidationService
                .isImagesComplete(
                    this.state
                ),

        4:
            ValidationService
                .isFilesComplete(
                    this.state
                ),

        5:
            ValidationService
                .isPricingComplete(
                    this.state
                ),

        6:
            ValidationService
                .isOrganizationComplete(
                    this.state
                ),

        7:
            ValidationService
                .isSeoComplete(
                    this.state
                ),

        8:
            ValidationService
                .isPreviewComplete(
                    this.state
                ),

        9:
            this.state.publishStatus ===
            "published"
    };


    let completedCount = 0;


    this.elements.checklistItems.forEach(
        (item) => {

            const step =
                Number(
                    item.dataset.checklistStep
                );


            const complete =
                completionStates[step] === true;


            item.classList.toggle(
                "completed",
                complete
            );


            const icon =
                item.querySelector("span");


            if (icon) {

                icon.textContent =
                    complete
                        ? "✓"
                        : "";
            }


            if (complete) {

                completedCount += 1;
            }
        }
    );


    const percentage =
        Math.round(
            (
                completedCount /
                this.totalSteps
            ) * 100
        );


    const percentageElement =
        document.querySelector(
            "[data-completion-percentage]"
        );


    if (percentageElement) {

        percentageElement.textContent =
            `${percentage}%`;
    }


    const progressRing =
        document.querySelector(
            "[data-completion-ring]"
        );


    if (progressRing) {

        progressRing.setAttribute(
            "aria-label",
            `${percentage} percent complete`
        );
    }
},


    /* ======================================
       CHARACTER COUNTERS
    ====================================== */

    updateAllCharacterCounters() {

        const fields =
            this.elements.content
                ?.querySelectorAll(
                    "[data-character-field]"
                );

        if (
            !fields
        ) {
            return;
        }

        fields.forEach(
            (field) => {

                const targetId =
                    field.dataset.characterField;

                const input =
                    this.elements.content
                        .querySelector(
                            `#${targetId}`
                        );

                if (
                    input
                ) {

                    field.textContent =
                        input.value.length;
                }
            }
        );
    },


    /* ======================================
       CURRENCY SYMBOL
    ====================================== */

    updateCurrencySymbols() {

        const symbols = {
            EUR: "€",
            USD: "$",
            GBP: "£"
        };

        const symbol =
            symbols[
                this.state.currency
            ] ?? "€";


        this.elements.content
            ?.querySelectorAll(
                "[data-currency-symbol]"
            )
            .forEach(
                (element) => {

                    element.textContent =
                        symbol;
                }
            );
    },


    /* ======================================
       MAIN IMAGE
    ====================================== */

    getMainImage() {

        if (
            !this.state.mainImageId
        ) {

            return (
                this.state.images[0] ??
                null
            );
        }


        return (
            this.state.images.find(
                (image) =>
                    image.id ===
                    this.state.mainImageId
            ) ??
            this.state.images[0] ??
            null
        );
    },


    /* ======================================
       DISPLAY PRICE
    ====================================== */

    getDisplayPrice() {

        const symbols = {
            EUR: "€",
            USD: "$",
            GBP: "£"
        };

        const symbol =
            symbols[
                this.state.currency
            ] ?? "€";


        if (
            this.state.salePrice !==
            ""
        ) {

            return {
                symbol,

                regular:
                    this.formatPrice(
                        this.state.regularPrice
                    ),

                sale:
                    this.formatPrice(
                        this.state.salePrice
                    ),

                onSale: true
            };
        }


        return {
            symbol,

            regular:
                this.formatPrice(
                    this.state.regularPrice
                ),

            sale: "",

            onSale: false
        };
    },


    formatPrice(
        value
    ) {

        const number =
            Number(value);

        if (
            Number.isNaN(number)
        ) {
            return "0.00";
        }

        return number.toFixed(2);
    },


    /* ======================================
       FILE SIZE
    ====================================== */

    formatFileSize(
        bytes
    ) {

        if (
            bytes < 1024
        ) {

            return `${bytes} B`;
        }


        if (
            bytes <
            1024 * 1024
        ) {

            return `${(
                bytes / 1024
            ).toFixed(1)} KB`;
        }


        return `${(
            bytes /
            (1024 * 1024)
        ).toFixed(1)} MB`;
    },


    /* ======================================
       SAVE DRAFT
    ====================================== */

    async saveDraft() {

    this.clearStepError();

    const session = await requireAuth();

    if (!session) {
        return false;
    }


    const user = await getCurrentUser();

    if (!user) {

        this.showStepError(
            "Your user account could not be loaded."
        );

        return false;
    }


    const productName =
        this.state.productName.trim() ||
        "Untitled product";


    const images =
        this.state.images.map(
            (image) => ({
                id: image.id,
                name: image.name,
                type: image.type,
                size: image.size,
                sizeLabel: image.sizeLabel,
                alt: image.alt,
                isMain:
                    image.id ===
                    this.state.mainImageId
            })
        );


    const files =
        this.state.files.map(
            (file) => ({
                id: file.id,
                name: file.name,
                type: file.type,
                extension: file.extension,
                size: file.size,
                sizeLabel: file.sizeLabel,
                version: file.version,
                customerDownload:
                    file.customerDownload,
                maxDownloads:
                    file.maxDownloads,
                unlimitedDownloads:
                    file.unlimitedDownloads
            })
        );


    if (!this.state.catalogLoaded) { this.showStepError("Organization data could not be loaded. Please reload before saving."); return false; }
    this.syncOrganizationNames();

    const productData = {

        product_type:
            this.state.selectedProductType,

        product_name:
            productName,

        slug:
            this.state.slug || null,

        short_description:
            this.state.shortDescription || null,

        full_description:
            this.state.fullDescription || null,

        internal_notes:
            this.state.internalNotes || null,

        sku:
            this.state.sku || null,

        brand:
            this.state.brand || "MoreThanOneDesign",

        author:
            this.state.author || null,

        language:
            this.state.language || "English",

        product_status:
            this.state.productStatus || "draft",

        publish_status:
            this.state.publishStatus || "draft",

        visibility:
            this.state.visibility || "public",

        featured_product:
            Boolean(
                this.state.featuredProduct
            ),

        release_date:
            this.state.releaseDate || null,

        regular_price:
            this.state.regularPrice === ""
                ? null
                : Number(
                    this.state.regularPrice
                ),

        sale_price:
            this.state.salePrice === ""
                ? null
                : Number(
                    this.state.salePrice
                ),

        currency:
            this.state.currency || "EUR",

        taxable:
            Boolean(
                this.state.taxable
            ),

        vat_rate:
            this.state.vatRate === ""
                ? null
                : Number(
                    this.state.vatRate
                ),

        category:
            this.state.category || null,
        category_id: this.state.categoryId,
        subcategory_id: this.state.subcategoryId,
        collection_ids: this.state.collectionIds,
        tag_ids: this.state.tagIds,

        subcategory:
            this.state.subcategory || null,

        collections:
            this.state.collections,

        tags:
            this.state.tags,

        seo_title:
            this.state.seoTitle || null,

        seo_description:
            this.state.seoDescription || null,

        preview_approved:
            Boolean(
                this.state.previewApproved
            ),

        images,

        files,

        updated_at:
            new Date().toISOString()
    };


    try {

        let result;


        /*
         * Existing product:
         * update the same database row.
         */

        if (this.state.id) {

            result =
                await supabase
                    .from("products")
                    .update(productData)
                    .eq(
                        "id",
                        this.state.id
                    )
                    .select()
                    .single();
        }


        /*
         * New product:
         * create a new database row.
         */

        else {

            result =
                await supabase
                    .from("products")
                    .insert({
                        ...productData,

                        created_by:
                            user.id
                    })
                    .select()
                    .single();
        }


        if (result.error) {

            console.error(
                "Could not save product draft:",
                result.error
            );

            this.showStepError(
                "The draft could not be saved. Please try again."
            );

            return false;
        }


        /*
         * Keep the database UUID in the wizard.
         * Future saves will now UPDATE this product
         * instead of creating another one.
         */

        this.state.id =
            result.data.id;


        this.showSavedStatus(
            this.state.publishStatus ===
                "published"
                ? "Product published"
                : "Draft saved"
        );


        console.log(
            "Product saved to Supabase:",
            result.data
        );


        return true;

    } catch (error) {

        console.error(
            "Unexpected product save error:",
            error
        );

        this.showStepError(
            "Something went wrong while saving the draft."
        );

        return false;
    }
},


    /* ======================================
       SAVED STATUS
    ====================================== */

    showSavedStatus(
        message = "Changes saved"
    ) {

        if (
            !this.elements.savedStatus
        ) {
            return;
        }


        this.elements.savedStatus.textContent =
            message;


        this.elements.savedStatus.classList.add(
            "is-visible"
        );


        clearTimeout(
            this.savedStatusTimer
        );


        this.savedStatusTimer =
            setTimeout(
                () => {

                    this.elements.savedStatus
                        ?.classList.remove(
                            "is-visible"
                        );
                },

                1800
            );
    }
};


/* ==========================================
   START PRODUCT EDITOR
========================================== */

document.addEventListener(
    "DOMContentLoaded",
    async () => {

        const session =
            await requireAuth();

        if (!session) {
            return;
        }

        ProductEditor.init();
    }
);