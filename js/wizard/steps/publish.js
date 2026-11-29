/* ==========================================
   MORETHANONE PLATFORM
   STEP 9 — PUBLISH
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


export function renderPublishStep(state) {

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


    const displayPrice =
        salePrice
            ? `${currencySymbol}${salePrice}`
            : `${currencySymbol}${regularPrice}`;


    const customerFiles =
        Array.isArray(
            state.files
        )
            ? state.files.filter(
                (file) =>
                    file.customerDownload === true
            )
            : [];


    const isPublished =
        state.publishStatus ===
        "published";


    return `
        <div class="editor-form-heading">

            <p class="admin-eyebrow">
                STEP 9 OF 9
            </p>

            <h2>Publish</h2>

            <p>
                Review the final settings and
                publish the product when everything
                is ready.
            </p>

        </div>


        ${
            isPublished
                ? `
                    <section class="wizard-form-section">

                        <div class="publish-success-card">

                            <div class="publish-success-icon">
                                ✓
                            </div>

                            <div>

                                <p class="admin-eyebrow">
                                    PUBLISHED
                                </p>

                                <h3>
                                    Product published successfully
                                </h3>

                                <p>
                                    ${escapeValue(
                                        state.productName ||
                                        "This product"
                                    )}
                                    is marked as published.
                                </p>

                            </div>

                        </div>

                    </section>
                `
                : ""
        }


        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>Final product summary</h3>

                <p>
                    Check the most important product
                    information before publishing.
                </p>

            </div>


            <div class="publish-summary-grid">

                <article class="publish-summary-card">

                    <span class="publish-summary-label">
                        Product
                    </span>

                    <strong>
                        ${escapeValue(
                            state.productName ||
                            "Untitled product"
                        )}
                    </strong>

                    <small>
                        ${escapeValue(
                            state.selectedProductType ||
                            "Not set"
                        )}
                    </small>

                </article>


                <article class="publish-summary-card">

                    <span class="publish-summary-label">
                        Price
                    </span>

                    <strong>
                        ${displayPrice}
                    </strong>

                    ${
                        salePrice
                            ? `
                                <small>
                                    Regular price:
                                    ${currencySymbol}${regularPrice}
                                </small>
                            `
                            : `
                                <small>
                                    ${escapeValue(
                                        state.currency ||
                                        "EUR"
                                    )}
                                </small>
                            `
                    }

                </article>


                <article class="publish-summary-card">

                    <span class="publish-summary-label">
                        Category
                    </span>

                    <strong>
                        ${escapeValue(
                            state.category ||
                            "Not set"
                        )}
                    </strong>

                    ${
                        state.subcategory
                            ? `
                                <small>
                                    ${escapeValue(
                                        state.subcategory
                                    )}
                                </small>
                            `
                            : `
                                <small>
                                    No subcategory
                                </small>
                            `
                    }

                </article>


                <article class="publish-summary-card">

                    <span class="publish-summary-label">
                        Customer files
                    </span>

                    <strong>
                        ${customerFiles.length}
                    </strong>

                    <small>
                        ${
                            customerFiles.length === 1
                                ? "download file"
                                : "download files"
                        }
                    </small>

                </article>

            </div>

        </section>


        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>Publishing settings</h3>

                <p>
                    Choose how the product should
                    appear after publication.
                </p>

            </div>


            <div class="wizard-form-grid">

                <div>

                    <label
                        class="admin-label"
                        for="product-visibility">

                        Visibility

                    </label>


                    <select
                        class="admin-select"
                        id="product-visibility"
                        name="visibility">

                        <option
                            value="public"
                            ${
                                state.visibility ===
                                "public"
                                    ? "selected"
                                    : ""
                            }>

                            Public

                        </option>

                        <option
                            value="private"
                            ${
                                state.visibility ===
                                "private"
                                    ? "selected"
                                    : ""
                            }>

                            Private

                        </option>

                        <option
                            value="unlisted"
                            ${
                                state.visibility ===
                                "unlisted"
                                    ? "selected"
                                    : ""
                            }>

                            Unlisted

                        </option>

                    </select>


                    <small class="admin-field-help">
                        Public products can appear in
                        the shop. Private products are
                        only visible internally.
                    </small>

                </div>


                <div>

                    <label
                        class="admin-label"
                        for="release-date">

                        Release date

                    </label>


                    <input
                        class="admin-input"
                        id="release-date"
                        name="releaseDate"
                        type="datetime-local"
                        value="${escapeValue(
                            state.releaseDate ||
                            ""
                        )}">


                    <small class="admin-field-help">
                        Leave empty to make the product
                        available immediately after
                        publishing.
                    </small>

                </div>

            </div>


            <label class="admin-checkbox-card">

                <input
                    type="checkbox"
                    name="featuredProduct"
                    ${
                        state.featuredProduct
                            ? "checked"
                            : ""
                    }>


                <span class="admin-checkbox-control"></span>


                <span>

                    <strong>
                        Featured product
                    </strong>

                    <small>
                        Highlight this product in selected
                        areas of the website.
                    </small>

                </span>

            </label>

        </section>


        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>Readiness check</h3>

                <p>
                    These sections should be complete
                    before the product is published.
                </p>

            </div>


            <div class="publish-checklist">

                <div class="publish-check-item is-complete">
                    <span>✓</span>
                    <div>
                        <strong>Product type</strong>
                        <small>
                            ${escapeValue(
                                state.selectedProductType ||
                                "Not set"
                            )}
                        </small>
                    </div>
                </div>


                <div class="publish-check-item is-complete">
                    <span>✓</span>
                    <div>
                        <strong>Product information</strong>
                        <small>
                            Name and description completed
                        </small>
                    </div>
                </div>


                <div class="publish-check-item is-complete">
                    <span>✓</span>
                    <div>
                        <strong>Images</strong>
                        <small>
                            ${
                                Array.isArray(
                                    state.images
                                )
                                    ? state.images.length
                                    : 0
                            }
                            image(s) added
                        </small>
                    </div>
                </div>


                ${
                    state.selectedProductType ===
                    "digital"
                        ? `
                            <div class="publish-check-item is-complete">
                                <span>✓</span>
                                <div>
                                    <strong>Digital files</strong>
                                    <small>
                                        ${customerFiles.length}
                                        customer download(s)
                                    </small>
                                </div>
                            </div>
                        `
                        : ""
                }


                <div class="publish-check-item is-complete">
                    <span>✓</span>
                    <div>
                        <strong>Pricing</strong>
                        <small>
                            ${displayPrice}
                        </small>
                    </div>
                </div>


                <div class="publish-check-item is-complete">
                    <span>✓</span>
                    <div>
                        <strong>Organization</strong>
                        <small>
                            ${escapeValue(
                                state.category ||
                                "Category completed"
                            )}
                        </small>
                    </div>
                </div>


                <div class="publish-check-item is-complete">
                    <span>✓</span>
                    <div>
                        <strong>SEO</strong>
                        <small>
                            Search information completed
                        </small>
                    </div>
                </div>


                <div class="publish-check-item is-complete">
                    <span>✓</span>
                    <div>
                        <strong>Preview</strong>
                        <small>
                            Product preview approved
                        </small>
                    </div>
                </div>

            </div>

        </section>


        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>Publish product</h3>

                <p>
                    Save the product as a draft or
                    publish it.
                </p>

            </div>


            <div class="publish-actions">

                <button
                    class="admin-button admin-button-secondary"
                    type="button"
                    data-save-as-draft>

                    Save as draft

                </button>


                ${
                    isPublished
                        ? `
                            <button
                                class="admin-button admin-button-primary"
                                type="button"
                                disabled>

                                Published

                            </button>
                        `
                        : `
                            <button
                                class="admin-button admin-button-primary"
                                type="button"
                                data-publish-product>

                                Publish product

                            </button>
                        `
                }

            </div>

        </section>
    `;
}