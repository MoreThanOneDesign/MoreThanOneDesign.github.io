import { renderProductTypeStep } from "./steps/product-type.js";
import { renderInformationStep } from "./steps/information.js";
import { renderImagesStep } from "./steps/images.js";
import { renderFilesStep } from "./steps/files.js";
import { renderPricingStep } from "./steps/pricing.js";
import { renderOrganizationStep } from "./steps/organization.js";
import { renderSeoStep } from "./steps/seo.js";
import { renderPreviewStep } from "./steps/preview.js";
import { renderPublishStep } from "./steps/publish.js";

const stepRenderers = {
    1: renderProductTypeStep,
    2: renderInformationStep,
    3: renderImagesStep,
    4: renderFilesStep,
    5: renderPricingStep,
    6: renderOrganizationStep,
    7: renderSeoStep,
    8: renderPreviewStep,
    9: renderPublishStep
};

export function renderWizardStep(stepNumber, state) {
    const renderer = stepRenderers[stepNumber];

    if (!renderer) {
        throw new Error(
            `No product wizard renderer found for step ${stepNumber}.`
        );
    }

    return renderer(state);
}