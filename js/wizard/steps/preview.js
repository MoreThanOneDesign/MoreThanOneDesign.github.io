/* ==========================================
   MORETHANONE PLATFORM
   STEP 8 — PREVIEW
========================================== */

function escapeValue(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}


function getCurrencySymbol(currency = "EUR") {
    const symbols = {
        EUR: "€",
        USD: "$",
        GBP: "£"
    };

    return symbols[currency] ?? "€";
}


function formatPrice(value = "") {
    const number = Number(value);

    if (
        value === "" ||
        Number.isNaN(number)
    ) {
        return "0.00";
    }

    return number.toFixed(2);
}


export function renderPreviewStep(state) {

    const mainImage =
        state.images.find(
            (image) =>
                image.id === state.mainImageId
        ) ??
        state.images[0] ??
        null;


    const currencySymbol =
        getCurrencySymbol(
            state.currency
        );


    const regularPrice =
        formatPrice(
            state.regularPrice
        );


    const salePrice =
        state.salePrice !== ""
            ? formatPrice(
                state.salePrice
            )
            : "";


    const hasSale =
        salePrice !== "";


    const category =
        state.category ||
        "No category";


    const subcategory =
        state.subcategory ||
        "";


    const collections =
        Array.isArray(
            state.collections
        )
            ? state.collections
            : [];


    const tags =
        Array.isArray(
            state.tags
        )
            ? state.tags
            : [];


    const customerFiles =
        Array.isArray(
            state.files
        )
            ? state.files.filter(
                (file) =>
                    file.customerDownload ===
                    true
            )
            : [];


    return `
        <div class="editor-form-heading">

            <p class="admin-eyebrow">
                STEP 8 OF 9
            </p>

            <h2>Preview</h2>

            <p>
                Review the complete product before
                moving to the publish step.
            </p>

        </div>


        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>Product preview</h3>

                <p>
                    This is a summary of the product
                    information entered in the wizard.
                </p>

            </div>


            <div class="product-preview-card">

                <div class="product-preview-media">

                    ${
                        mainImage
                            ? `
                                <img
                                    src="${mainImage.url}"
                                    alt="${escapeValue(
                                        mainImage.alt ||
                                        state.productName ||
                                        "Product image"
                                    )}">
                            `
                            : `
                                <div class="product-preview-placeholder">
                                    No image available
                                </div>
                            `
                    }

                </div>


                <div class="product-preview-content">

                    <div class="product-preview-heading">

                        <p class="admin-eyebrow">
                            ${escapeValue(
                                state.selectedProductType ||
                                "Product"
                            )}
                        </p>

                        <h3>
                            ${escapeValue(
                                state.productName ||
                                "Untitled product"
                            )}
                        </h3>

                    </div>


                    <div class="product-preview-price">

                        ${
                            hasSale
                                ? `
                                    <span class="product-preview-sale-price">
                                        ${currencySymbol}${salePrice}
                                    </span>

                                    <span class="product-preview-regular-price is-sale">
                                        ${currencySymbol}${regularPrice}
                                    </span>
                                `
                                : `
                                    <span class="product-preview-regular-price">
                                        ${currencySymbol}${regularPrice}
                                    </span>
                                `
                        }

                    </div>


                    <p class="product-preview-description">

                        ${
                            escapeValue(
                                state.shortDescription ||
                                "No short description added."
                            )
                        }

                    </p>


                    <dl class="product-preview-details">

                        <div>
                            <dt>Category</dt>

                            <dd>
                                ${escapeValue(category)}
                            </dd>
                        </div>


                        ${
                            subcategory
                                ? `
                                    <div>
                                        <dt>Subcategory</dt>

                                        <dd>
                                            ${escapeValue(
                                                subcategory
                                            )}
                                        </dd>
                                    </div>
                                `
                                : ""
                        }


                        <div>
                            <dt>Brand</dt>

                            <dd>
                                ${escapeValue(
                                    state.brand ||
                                    "MoreThanOneDesign"
                                )}
                            </dd>
                        </div>


                        <div>
                            <dt>SKU</dt>

                            <dd>
                                ${escapeValue(
                                    state.sku ||
                                    "Not set"
                                )}
                            </dd>
                        </div>


                        <div>
                            <dt>Language</dt>

                            <dd>
                                ${escapeValue(
                                    state.language ||
                                    "Not set"
                                )}
                            </dd>
                        </div>

                    </dl>

                </div>

            </div>

        </section>


        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>Organization</h3>

                <p>
                    Check the collections and tags
                    connected to this product.
                </p>

            </div>


            <div class="preview-meta-grid">

                <div class="preview-meta-card">

                    <strong>
                        Collections
                    </strong>

                    ${
                        collections.length > 0
                            ? `
                                <div class="preview-chip-list">

                                    ${collections
                                        .map(
                                            (collection) => `
                                                <span class="preview-chip">
                                                    ${escapeValue(
                                                        collection
                                                    )}
                                                </span>
                                            `
                                        )
                                        .join("")}

                                </div>
                            `
                            : `
                                <p>
                                    No collections added.
                                </p>
                            `
                    }

                </div>


                <div class="preview-meta-card">

                    <strong>
                        Tags
                    </strong>

                    ${
                        tags.length > 0
                            ? `
                                <div class="preview-chip-list">

                                    ${tags
                                        .map(
                                            (tag) => `
                                                <span class="preview-chip">
                                                    ${escapeValue(
                                                        tag
                                                    )}
                                                </span>
                                            `
                                        )
                                        .join("")}

                                </div>
                            `
                            : `
                                <p>
                                    No tags added.
                                </p>
                            `
                    }

                </div>

            </div>

        </section>


        ${
            state.selectedProductType ===
            "digital"
                ? `
                    <section class="wizard-form-section">

                        <div class="wizard-form-section-heading">

                            <h3>Customer downloads</h3>

                            <p>
                                These files will be available
                                to customers after purchase.
                            </p>

                        </div>


                        ${
                            customerFiles.length > 0
                                ? `
                                    <div class="preview-download-list">

                                        ${customerFiles
                                            .map(
                                                (file) => `
                                                    <article class="preview-download-item">

                                                        <div>

                                                            <strong>
                                                                ${escapeValue(
                                                                    file.name
                                                                )}
                                                            </strong>

                                                            <small>
                                                                ${escapeValue(
                                                                    file.sizeLabel ||
                                                                    ""
                                                                )}
                                                                ${
                                                                    file.version
                                                                        ? ` · Version ${escapeValue(
                                                                            file.version
                                                                        )}`
                                                                        : ""
                                                                }
                                                            </small>

                                                        </div>

                                                    </article>
                                                `
                                            )
                                            .join("")}

                                    </div>
                                `
                                : `
                                    <div class="wizard-step-error">
                                        No customer download files available.
                                    </div>
                                `
                        }

                    </section>
                `
                : ""
        }


        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>SEO preview</h3>

                <p>
                    Check the search information before
                    approving the product.
                </p>

            </div>


            <article class="seo-preview-card">

                <p class="seo-preview-url">
                    morethanonedesign.com/product/${escapeValue(
                        state.slug ||
                        ""
                    )}
                </p>

                <h3 class="seo-preview-title">
                    ${escapeValue(
                        state.seoTitle ||
                        state.productName ||
                        "Product title"
                    )}
                </h3>

                <p class="seo-preview-description">
                    ${escapeValue(
                        state.seoDescription ||
                        state.shortDescription ||
                        "No SEO description added."
                    )}
                </p>

            </article>

        </section>


        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>Final review</h3>

                <p>
                    Confirm that the product information
                    has been reviewed.
                </p>

            </div>


            ${
                state.previewApproved
                    ? `
                        <div class="preview-approval-card is-approved">

                            <div>
                                <strong>
                                    Preview approved
                                </strong>

                                <p>
                                    The product has been reviewed
                                    and is ready for the publish step.
                                </p>
                            </div>


                            <button
                                class="admin-button admin-button-secondary"
                                type="button"
                                data-unapprove-preview>

                                Undo approval

                            </button>

                        </div>
                    `
                    : `
                        <div class="preview-approval-card">

                            <div>
                                <strong>
                                    Ready to continue?
                                </strong>

                                <p>
                                    Review the product information above,
                                    then approve the preview.
                                </p>
                            </div>


                            <button
                                class="admin-button admin-button-primary"
                                type="button"
                                data-approve-preview>

                                Approve preview

                            </button>

                        </div>
                    `
            }

        </section>
    `;
}