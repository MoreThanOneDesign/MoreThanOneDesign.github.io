/* ==========================================
   MORETHANONE PLATFORM
   APPLICATION START
========================================== */

document.addEventListener("DOMContentLoaded", () => {
    if (typeof PlatformUI !== "undefined") {
        PlatformUI.init();
    }

    if (typeof ProductWizard !== "undefined") {
        ProductWizard.init();
    }
});