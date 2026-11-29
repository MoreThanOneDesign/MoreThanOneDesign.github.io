/* ==========================================
   MORETHANONE PLATFORM
   STEP 7 — SEO
========================================== */

function escapeValue(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}


export function renderSeoStep(state) {

    const seoTitle =
        state.seoTitle || "";

    const seoDescription =
        state.seoDescription || "";

    const slug =
        state.slug || "";


    return `
        <div class="editor-form-heading">

            <p class="admin-eyebrow">
                STEP 7 OF 9
            </p>

            <h2>SEO</h2>

            <p>
                Control how this product may appear
                in search engines.
            </p>

        </div>


        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>Search information</h3>

                <p>
                    Add a clear title and description
                    for search engines.
                </p>

            </div>


            <div class="wizard-form-grid">

                <div>

                    <label
                        class="admin-label"
                        for="seo-title">

                        SEO title *

                    </label>


                    <input
                        class="admin-input"
                        id="seo-title"
                        name="seoTitle"
                        type="text"
                        maxlength="70"
                        value="${escapeValue(seoTitle)}"
                        placeholder="Enter an SEO title"
                        required>


                    <div class="admin-field-meta">

                        <small class="admin-field-help">
                            Keep the title clear and relevant.
                        </small>

                        <small>
                            <span
                                data-character-count="seo-title">
                                ${seoTitle.length}
                            </span>
                            / 70
                        </small>

                    </div>

                </div>


                <div>

                    <label
                        class="admin-label"
                        for="seo-slug">

                        URL slug

                    </label>


                    <input
                        class="admin-input"
                        id="seo-slug"
                        name="slug"
                        type="text"
                        value="${escapeValue(slug)}"
                        placeholder="product-name">


                    <small class="admin-field-help">
                        This becomes part of the product URL.
                    </small>

                </div>

            </div>


            <div>

                <label
                    class="admin-label"
                    for="seo-description">

                    SEO description *

                </label>


                <textarea
                    class="admin-textarea"
                    id="seo-description"
                    name="seoDescription"
                    maxlength="170"
                    rows="5"
                    placeholder="Write a short description for search engines."
                    required>${escapeValue(seoDescription)}</textarea>


                <div class="admin-field-meta">

                    <small class="admin-field-help">
                        Describe the product in a concise
                        and useful way.
                    </small>

                    <small>
                        <span
                            data-character-count="seo-description">
                            ${seoDescription.length}
                        </span>
                        / 170
                    </small>

                </div>

            </div>

        </section>


        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>Search preview</h3>

                <p>
                    Preview how the product information
                    could appear in search results.
                </p>

            </div>


            <article class="seo-preview-card">

                <p class="seo-preview-url">
                    morethanonedesign.com/product/${escapeValue(slug)}
                </p>

                <h3 class="seo-preview-title">
                    ${
                        seoTitle
                            ? escapeValue(seoTitle)
                            : "Product title"
                    }
                </h3>

                <p class="seo-preview-description">
                    ${
                        seoDescription
                            ? escapeValue(seoDescription)
                            : "Your SEO description will appear here."
                    }
                </p>

            </article>

        </section>
    `;
}