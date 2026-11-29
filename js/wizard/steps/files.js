function escapeValue(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}

function renderFileItem(file) {
    return `
        <article class="wizard-file-item">

            <div class="wizard-file-icon">
                ${escapeValue(file.extension)}
            </div>

            <div class="wizard-file-content">

                <div class="wizard-file-heading">

                    <div>

                        <strong>
                            ${escapeValue(file.name)}
                        </strong>

                        <small>
                            ${escapeValue(file.sizeLabel)}
                        </small>

                    </div>

                    <button
                        type="button"
                        class="admin-button admin-button-danger"
                        data-remove-file="${file.id}">

                        Remove

                    </button>

                </div>

                <div class="wizard-file-settings">

                    <div>

                        <label
                            class="admin-label"
                            for="version-${file.id}">

                            Version

                        </label>

                        <input
                            class="admin-input"
                            id="version-${file.id}"
                            type="text"
                            value="${escapeValue(file.version)}"
                            data-file-version="${file.id}">

                    </div>

                    <label class="admin-checkbox-card">

                        <input
                            type="checkbox"
                            data-file-customer-download="${file.id}"
                            ${file.customerDownload ? "checked" : ""}>

                        <span class="admin-checkbox-control"></span>

                        <span>

                            <strong>
                                Customer download
                            </strong>

                            <small>
                                Include this file in the customer download.
                            </small>

                        </span>

                    </label>

                </div>

                <div class="wizard-file-download-settings">

                    <label class="admin-checkbox-card">

                        <input
                            type="checkbox"
                            data-file-unlimited="${file.id}"
                            ${file.unlimitedDownloads ? "checked" : ""}>

                        <span class="admin-checkbox-control"></span>

                        <span>

                            <strong>
                                Unlimited downloads
                            </strong>

                            <small>
                                Allow the customer to download this file
                                without a download limit.
                            </small>

                        </span>

                    </label>

                    <div>

                        <label
                            class="admin-label"
                            for="max-downloads-${file.id}">

                            Maximum downloads

                        </label>

                        <input
                            class="admin-input"
                            id="max-downloads-${file.id}"
                            type="number"
                            min="1"
                            value="${escapeValue(file.maxDownloads)}"
                            data-file-max-downloads="${file.id}"
                            ${file.unlimitedDownloads ? "disabled" : ""}
                            placeholder="5">

                    </div>

                </div>

            </div>

        </article>
    `;
}

export function renderFilesStep(state) {
    const isDigital =
        state.selectedProductType === "digital";

    const hasFiles =
        Array.isArray(state.files) &&
        state.files.length > 0;

    if (!isDigital) {
        return `
            <div class="editor-form-heading">

                <p class="admin-eyebrow">
                    STEP 4 OF 9
                </p>

                <h2>
                    Files
                </h2>

                <p>
                    No digital download files are required for this
                    product type.
                </p>

            </div>

            <div class="wizard-placeholder">

                <h3>
                    Nothing to upload
                </h3>

                <p>
                    This step is only required for digital products.
                </p>

            </div>
        `;
    }

    return `
        <div class="editor-form-heading">

            <p class="admin-eyebrow">
                STEP 4 OF 9
            </p>

            <h2>
                Digital files
            </h2>

            <p>
                Upload the files customers receive after purchasing
                this product.
            </p>

        </div>

        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>
                    Upload files
                </h3>

                <p>
                    Add one or more product files.
                </p>

            </div>

            <label class="wizard-upload-zone wizard-file-upload-zone">

                <input
                    type="file"
                    id="product-files"
                    multiple>

                <span class="wizard-upload-icon">
                    +
                </span>

                <strong>
                    Drag and drop files here
                </strong>

                <p>
                    Or click to choose files from your computer.
                </p>

                <small>
                    PDF, ZIP and other downloadable files are supported.
                </small>

            </label>

        </section>

        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>
                    Product files
                </h3>

                <p>
                    Choose which files customers receive and configure
                    download limits.
                </p>

            </div>

            ${
                hasFiles
                    ? `
                        <div class="wizard-file-list">

                            ${state.files
                                .map((file) =>
                                    renderFileItem(file)
                                )
                                .join("")}

                        </div>
                    `
                    : `
                        <div class="wizard-placeholder wizard-files-empty">

                            <h3>
                                No files uploaded
                            </h3>

                            <p>
                                Uploaded product files will appear here.
                            </p>

                        </div>
                    `
            }

        </section>
    `;
}