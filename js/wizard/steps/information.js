function escapeValue(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}

export function renderInformationStep(state) {
    return `
        <div class="editor-form-heading">

            <p class="admin-eyebrow">
                STEP 2 OF 9
            </p>

            <h2>
                Product information
            </h2>

            <p>
                Add the information customers will see
                on the product page.
            </p>

        </div>

        <div class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>
                    Basic information
                </h3>

                <p>
                    Give the product a clear name and description.
                </p>

            </div>

            <div class="wizard-form-grid">

                <div class="wizard-form-full">

                    <label
                        class="admin-label"
                        for="product-name">

                        Product name
                        <span aria-hidden="true">*</span>

                    </label>

                    <input
                        class="admin-input"
                        id="product-name"
                        name="productName"
                        type="text"
                        value="${escapeValue(state.productName)}"
                        placeholder="Website Planner"
                        required>

                    <small class="admin-field-help">
                        Use a clear and recognizable product name.
                    </small>

                </div>

                <div class="wizard-form-full">

                    <label
                        class="admin-label"
                        for="product-slug">

                        URL slug

                    </label>

                    <div class="slug-field">

                        <span>
                            /products/
                        </span>

                        <input
                            class="admin-input"
                            id="product-slug"
                            name="slug"
                            type="text"
                            value="${escapeValue(state.slug)}"
                            placeholder="website-planner">

                    </div>

                    <small class="admin-field-help">
                        This becomes part of the product page URL.
                    </small>

                </div>

                <div class="wizard-form-full">

                    <label
                        class="admin-label"
                        for="short-description">

                        Short description
                        <span aria-hidden="true">*</span>

                    </label>

                    <textarea
                        class="admin-textarea wizard-short-textarea"
                        id="short-description"
                        name="shortDescription"
                        maxlength="240"
                        placeholder="Describe the product in one or two sentences."
                        required>${escapeValue(state.shortDescription)}</textarea>

                    <div class="admin-field-meta">

                        <small class="admin-field-help">
                            Used on product cards and near the product title.
                        </small>

                        <small data-character-count="shortDescription">
                            ${state.shortDescription.length}/240
                        </small>

                    </div>

                </div>

                <div class="wizard-form-full">

                    <label
                        class="admin-label"
                        for="full-description">

                        Full description

                    </label>

                    <textarea
                        class="admin-textarea wizard-large-textarea"
                        id="full-description"
                        name="fullDescription"
                        placeholder="Explain what the product contains, who it is for and how it can be used.">${escapeValue(state.fullDescription)}</textarea>

                </div>

            </div>

        </div>

        <div class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>
                    Product details
                </h3>

                <p>
                    Add internal and organizational information.
                </p>

            </div>

            <div class="wizard-form-grid">

                <div>

                    <label
                        class="admin-label"
                        for="product-sku">

                        SKU

                    </label>

                    <input
                        class="admin-input"
                        id="product-sku"
                        name="sku"
                        type="text"
                        value="${escapeValue(state.sku)}"
                        placeholder="MTOD-001">

                </div>

                <div>

                    <label
                        class="admin-label"
                        for="product-brand">

                        Brand

                    </label>

                    <input
                        class="admin-input"
                        id="product-brand"
                        name="brand"
                        type="text"
                        value="${escapeValue(state.brand)}">

                </div>

                <div>

                    <label
                        class="admin-label"
                        for="product-author">

                        Author or creator

                    </label>

                    <input
                        class="admin-input"
                        id="product-author"
                        name="author"
                        type="text"
                        value="${escapeValue(state.author)}"
                        placeholder="MoreThanOneDesign">

                </div>

                <div>

                    <label
                        class="admin-label"
                        for="product-language">

                        Language

                    </label>

                    <select
                        class="admin-select"
                        id="product-language"
                        name="language">

                        <option
                            value="English"
                            ${state.language === "English" ? "selected" : ""}>

                            English

                        </option>

                        <option
                            value="Dutch"
                            ${state.language === "Dutch" ? "selected" : ""}>

                            Dutch

                        </option>

                        <option
                            value="German"
                            ${state.language === "German" ? "selected" : ""}>

                            German

                        </option>

                        <option
                            value="French"
                            ${state.language === "French" ? "selected" : ""}>

                            French

                        </option>

                    </select>

                </div>

                <div class="wizard-form-full">

                    <label
                        class="admin-label"
                        for="internal-notes">

                        Internal notes

                    </label>

                    <textarea
                        class="admin-textarea wizard-short-textarea"
                        id="internal-notes"
                        name="internalNotes"
                        placeholder="Notes for us. These are never shown to customers.">${escapeValue(state.internalNotes)}</textarea>

                </div>

            </div>

        </div>

        <div class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>
                    Publishing settings
                </h3>

                <p>
                    Choose the current status and visibility.
                </p>

            </div>

            <div class="wizard-form-grid">

                <div>

                    <label
                        class="admin-label"
                        for="product-status">

                        Status

                    </label>

                    <select
                        class="admin-select"
                        id="product-status"
                        name="productStatus">

                        <option
                            value="draft"
                            ${state.productStatus === "draft" ? "selected" : ""}>

                            Draft

                        </option>

                        <option
                            value="review"
                            ${state.productStatus === "review" ? "selected" : ""}>

                            Needs Review

                        </option>

                        <option
                            value="published"
                            ${state.productStatus === "published" ? "selected" : ""}>

                            Published

                        </option>

                        <option
                            value="archived"
                            ${state.productStatus === "archived" ? "selected" : ""}>

                            Archived

                        </option>

                    </select>

                </div>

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
                            ${state.visibility === "public" ? "selected" : ""}>

                            Public

                        </option>

                        <option
                            value="hidden"
                            ${state.visibility === "hidden" ? "selected" : ""}>

                            Hidden

                        </option>

                        <option
                            value="private"
                            ${state.visibility === "private" ? "selected" : ""}>

                            Private

                        </option>

                    </select>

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
                        type="date"
                        value="${escapeValue(state.releaseDate)}">

                </div>

                <label class="admin-checkbox-card">

                    <input
                        type="checkbox"
                        name="featuredProduct"
                        ${state.featuredProduct ? "checked" : ""}>

                    <span class="admin-checkbox-control"></span>

                    <span>

                        <strong>
                            Featured product
                        </strong>

                        <small>
                            Highlight this product in selected areas
                            of the shop.
                        </small>

                    </span>

                </label>

            </div>

        </div>
    `;
}