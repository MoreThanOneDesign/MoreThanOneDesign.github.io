/* ==========================================
   MORETHANONE PLATFORM
   SHARED INTERFACE BEHAVIOUR
========================================== */

const PlatformUI = {
    init() {
        this.setupMobileSidebar();
    },

    setupMobileSidebar() {
        const menuButton = document.querySelector(".admin-menu-button");
        const sidebar = document.querySelector(".admin-sidebar");

        if (!menuButton || !sidebar) {
            return;
        }

        menuButton.addEventListener("click", () => {
            const isOpen = sidebar.classList.toggle("open");

            menuButton.setAttribute(
                "aria-expanded",
                String(isOpen)
            );
        });
    }
};