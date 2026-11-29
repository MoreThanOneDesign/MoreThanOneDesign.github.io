export function createPlaceholderStep(
    stepNumber,
    totalSteps,
    title,
    description
) {
    return `
        <div class="editor-form-heading">

            <p class="admin-eyebrow">
                STEP ${stepNumber} OF ${totalSteps}
            </p>

            <h2>
                ${title}
            </h2>

            <p>
                ${description}
            </p>

        </div>

        <div class="wizard-placeholder">

            <h3>
                This step is ready to build
            </h3>

            <p>
                We will add the fields and functionality
                after the complete wizard flow has been tested.
            </p>

        </div>
    `;
}