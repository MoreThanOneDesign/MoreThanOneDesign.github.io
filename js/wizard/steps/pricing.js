function escapeValue(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}

export function renderPricingStep(state) {
    return `
        <div class="editor-form-heading">

            <p class="admin-eyebrow">
                STEP 5 OF 9
            </p>

            <h2>
                Pricing
            </h2>

            <p>
                Set the product price, optional sale price,
                currency and tax settings.
            </p>

        </div>

        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>
                    Product price
                </h3>

                <p>
                    Enter the regular price and optionally add
                    a temporary sale price.
                </p>

            </div>

            <div class="wizard-form-grid">

                <div>

                    <label
                        class="admin-label"
                        for="regular-price">

                        Regular price *

                    </label>

                    <div class="price-input">

                        <span data-currency-symbol>
                            €
                        </span>

                        <input
                            class="admin-input"
                            id="regular-price"
                            name="regularPrice"
                            type="number"
                            min="0"
                            step="0.01"
                            value="${escapeValue(state.regularPrice)}"
                            placeholder="19.00"
                            required>

                    </div>

                    <small class="admin-field-help">
                        The standard selling price of this product.
                    </small>

                </div>

                <div>

                    <label
                        class="admin-label"
                        for="sale-price">

                        Sale price

                    </label>

                    <div class="price-input">

                        <span data-currency-symbol>
                            €
                        </span>

                        <input
                            class="admin-input"
                            id="sale-price"
                            name="salePrice"
                            type="number"
                            min="0"
                            step="0.01"
                            value="${escapeValue(state.salePrice)}"
                            placeholder="15.00">

                    </div>

                    <small class="admin-field-help">
                        Leave empty when the product is not on sale.
                    </small>

                </div>

                <div>

                    <label
                        class="admin-label"
                        for="currency">

                        Currency

                    </label>

                    <select
                        class="admin-select"
                        id="currency"
                        name="currency">

                        <option
                            value="EUR"
                            ${state.currency === "EUR" ? "selected" : ""}>

                            EUR — Euro

                        </option>

                        <option
                            value="USD"
                            ${state.currency === "USD" ? "selected" : ""}>

                            USD — US Dollar

                        </option>

                        <option
                            value="GBP"
                            ${state.currency === "GBP" ? "selected" : ""}>

                            GBP — British Pound

                        </option>

                    </select>

                </div>

            </div>

        </section>

        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>
                    Tax
                </h3>

                <p>
                    Choose whether tax applies to this product.
                </p>

            </div>

            <div class="wizard-form-grid">

                <label class="admin-checkbox-card">

                    <input
                        type="checkbox"
                        name="taxable"
                        ${state.taxable ? "checked" : ""}>

                    <span class="admin-checkbox-control"></span>

                    <span>

                        <strong>
                            Taxable product
                        </strong>

                        <small>
                            Apply VAT or other tax rules to this product.
                        </small>

                    </span>

                </label>

                <div>

                    <label
                        class="admin-label"
                        for="vat-rate">

                        VAT rate

                    </label>

                    <select
                        class="admin-select"
                        id="vat-rate"
                        name="vatRate"
                        ${state.taxable ? "" : "disabled"}>

                        <option
                            value="21"
                            ${state.vatRate === "21" ? "selected" : ""}>

                            21%

                        </option>

                        <option
                            value="9"
                            ${state.vatRate === "9" ? "selected" : ""}>

                            9%

                        </option>

                        <option
                            value="0"
                            ${state.vatRate === "0" ? "selected" : ""}>

                            0%

                        </option>

                    </select>

                </div>

            </div>

        </section>
    `;
}