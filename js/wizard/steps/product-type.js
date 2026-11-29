function createProductTypeCard(
    value,
    icon,
    title,
    description,
    selectedProductType
) {
    const isSelected = selectedProductType === value;

    return `
        <label
            class="product-type-card ${
                isSelected ? "selected" : ""
            }"
            data-product-type="${value}">

            <input
                type="radio"
                name="product-type"
                value="${value}"
                ${isSelected ? "checked" : ""}>

            <span class="product-type-check">
                ✓
            </span>

            <span class="product-type-icon">
                ${icon}
            </span>

            <strong>
                ${title}
            </strong>

            <p>
                ${description}
            </p>

        </label>
    `;
}

export function renderProductTypeStep(state) {
    return `
        <div class="editor-form-heading">

            <p class="admin-eyebrow">
                STEP 1 OF 9
            </p>

            <h2>
                Choose a product type
            </h2>

            <p>
                Select what kind of product you are creating.
                The next steps will adapt to your choice.
            </p>

        </div>

        <div class="product-type-grid">

            ${createProductTypeCard(
                "digital",
                "↓",
                "Digital Product",
                "PDFs, templates, e-books, software, ZIP files and other downloads.",
                state.selectedProductType
            )}

            ${createProductTypeCard(
                "physical",
                "□",
                "Physical Product",
                "Printed products, merchandise and items shipped to customers.",
                state.selectedProductType
            )}

            ${createProductTypeCard(
                "service",
                "◇",
                "Service",
                "Design, consulting, coaching, workshops and custom services.",
                state.selectedProductType
            )}

        </div>

        <div class="editor-information-message">

            <span aria-hidden="true">
                i
            </span>

            <p>
                You can change the product type before publishing.
            </p>

        </div>
    `;
}