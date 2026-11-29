function escapeValue(value = "") {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}

function renderImageItem(image, mainImageId) {
    const isMain = image.id === mainImageId;

    return `
        <article class="wizard-image-item">

            <div class="wizard-image-preview">

                <img
                    src="${escapeValue(image.previewUrl)}"
                    alt="${escapeValue(
                        image.altText || image.name
                    )}">

                ${
                    isMain
                        ? `
                            <span class="wizard-main-image-badge">
                                Main image
                            </span>
                        `
                        : ""
                }

            </div>

            <div class="wizard-image-details">

                <div>

                    <strong>
                        ${escapeValue(image.name)}
                    </strong>

                    <small>
                        ${escapeValue(image.sizeLabel)}
                    </small>

                </div>

                <label class="admin-label">

                    Alt text

                    <input
                        class="admin-input"
                        type="text"
                        data-image-alt="${image.id}"
                        value="${escapeValue(image.altText)}"
                        placeholder="Describe this image">

                </label>

                <div class="wizard-image-actions">

                    <button
                        type="button"
                        class="admin-button admin-button-secondary"
                        data-set-main-image="${image.id}"
                        ${isMain ? "disabled" : ""}>

                        ${
                            isMain
                                ? "Main image"
                                : "Set as main"
                        }

                    </button>

                    <button
                        type="button"
                        class="admin-button admin-button-danger"
                        data-remove-image="${image.id}">

                        Remove

                    </button>

                </div>

            </div>

        </article>
    `;
}

export function renderImagesStep(state) {
    const hasImages =
        Array.isArray(state.images) &&
        state.images.length > 0;

    return `
        <div class="editor-form-heading">

            <p class="admin-eyebrow">
                STEP 3 OF 9
            </p>

            <h2>
                Product images
            </h2>

            <p>
                Upload clear preview images and choose the main
                image shown throughout the shop.
            </p>

        </div>

        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>
                    Upload images
                </h3>

                <p>
                    PNG, JPG and WebP files are supported.
                </p>

            </div>

            <label class="wizard-upload-zone">

                <input
                    type="file"
                    id="product-images"
                    accept="image/png,image/jpeg,image/webp"
                    multiple>

                <span class="wizard-upload-icon">
                    +
                </span>

                <strong>
                    Drag and drop images here
                </strong>

                <p>
                    Or click to choose files from your computer.
                </p>

                <small>
                    Recommended: at least 1200 × 1200 pixels.
                </small>

            </label>

        </section>

        <section class="wizard-form-section">

            <div class="wizard-form-section-heading">

                <h3>
                    Uploaded images
                </h3>

                <p>
                    Add alt text and select the main product image.
                </p>

            </div>

            ${
                hasImages
                    ? `
                        <div class="wizard-image-list">

                            ${state.images
                                .map((image) =>
                                    renderImageItem(
                                        image,
                                        state.mainImageId
                                    )
                                )
                                .join("")}

                        </div>
                    `
                    : `
                        <div class="wizard-placeholder wizard-images-empty">

                            <h3>
                                No images uploaded
                            </h3>

                            <p>
                                Uploaded images will appear here.
                            </p>

                        </div>
                    `
            }

        </section>
    `;
}