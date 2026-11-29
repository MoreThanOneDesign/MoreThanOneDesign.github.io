import { supabase } from "./services/supabase-client.js";

import {
    requireAuth
} from "./services/auth-guard.js";


/* ==========================================
   MORETHANONE PLATFORM
   PRODUCTS PAGE
========================================== */

const ProductsPage = {

    elements: {},

    products: [],

    activeFilter: "all",

    searchQuery: "",


    /* ======================================
       INITIALIZE
    ====================================== */

    async init() {

        const session =
            await requireAuth();

        if (!session) {
            return;
        }

        this.cacheElements();

        await this.loadProducts();

        this.bindFilterEvents();

        this.bindSearchEvents();

        this.renderProducts();
    },


    /* ======================================
       CACHE ELEMENTS
    ====================================== */

    cacheElements() {

        this.elements.productsContainer =
            document.querySelector(
                "[data-products-list]"
            );

        this.elements.emptyState =
            document.querySelector(
                "[data-products-empty]"
            );

        this.elements.productCount =
            document.querySelector(
                "[data-product-count]"
            );


        /*
         * Search input.
         *
         * We support several possible selectors
         * so your existing HTML does not need
         * to be changed immediately.
         */

        this.elements.searchInput =
            document.querySelector(
                "[data-products-search]"
            ) ||
            document.querySelector(
                'input[type="search"]'
            ) ||
            document.querySelector(
                '.admin-search input'
            );
    },


    /* ======================================
       LOAD PRODUCTS FROM SUPABASE
    ====================================== */

    async loadProducts() {

        try {

            const {
                data,
                error
            } = await supabase
                .from("products")
                .select("*")
                .order(
                    "updated_at",
                    {
                        ascending: false
                    }
                );


            if (error) {

                console.error(
                    "Could not load products:",
                    error
                );

                this.products = [];

                return;
            }


            this.products =
                Array.isArray(data)
                    ? data
                    : [];


            console.log(
                "Products loaded:",
                this.products
            );

        } catch (error) {

            console.error(
                "Unexpected products error:",
                error
            );

            this.products = [];
        }
    },


    /* ======================================
       FILTER EVENTS
    ====================================== */

    bindFilterEvents() {

        const filterButtons =
            document.querySelectorAll(
                ".admin-filter-tabs button"
            );


        filterButtons.forEach(
            (button) => {

                button.addEventListener(
                    "click",
                    () => {

                        const buttonText =
                            button.textContent
                                .trim()
                                .toLowerCase();


                        let filter =
                            "all";


                        if (
                            buttonText.startsWith(
                                "published"
                            )
                        ) {

                            filter =
                                "published";
                        }

                        else if (
                            buttonText.startsWith(
                                "draft"
                            )
                        ) {

                            filter =
                                "draft";
                        }

                        else if (
                            buttonText.startsWith(
                                "review"
                            )
                        ) {

                            filter =
                                "review";
                        }

                        else if (
                            buttonText.startsWith(
                                "archived"
                            )
                        ) {

                            filter =
                                "archived";
                        }


                        this.activeFilter =
                            filter;


                        filterButtons.forEach(
                            (filterButton) => {

                                filterButton.classList.remove(
                                    "active"
                                );
                            }
                        );


                        button.classList.add(
                            "active"
                        );


                        this.renderProducts();
                    }
                );
            }
        );
    },


    /* ======================================
       SEARCH EVENTS
    ====================================== */

    bindSearchEvents() {

        if (
            !this.elements.searchInput
        ) {
            return;
        }


        this.elements.searchInput.addEventListener(
            "input",
            (event) => {

                this.searchQuery =
                    event.target.value
                        .trim()
                        .toLowerCase();


                this.renderProducts();
            }
        );
    },


    /* ======================================
       GET FILTERED PRODUCTS
    ====================================== */

    getFilteredProducts() {

        let products =
            [...this.products];


        /*
         * Status filter
         */

        if (
            this.activeFilter !== "all"
        ) {

            products =
                products.filter(
                    (product) => {

                        const status =
                            product.publish_status ||
                            product.product_status ||
                            "draft";


                        return (
                            status ===
                            this.activeFilter
                        );
                    }
                );
        }


        /*
         * Search
         */

        if (
            this.searchQuery
        ) {

            products =
                products.filter(
                    (product) => {

                        const searchableText = [
                            product.product_name,
                            product.product_type,
                            product.category,
                            product.subcategory,
                            product.sku,
                            product.brand,
                            product.author
                        ]
                            .filter(Boolean)
                            .join(" ")
                            .toLowerCase();


                        return searchableText.includes(
                            this.searchQuery
                        );
                    }
                );
        }


        /*
         * Newest updated products first
         */

        products.sort(
            (a, b) => {

                const dateA =
                    new Date(
                        a.updated_at ||
                        a.created_at ||
                        0
                    );

                const dateB =
                    new Date(
                        b.updated_at ||
                        b.created_at ||
                        0
                    );


                return (
                    dateB - dateA
                );
            }
        );


        return products;
    },


    /* ======================================
       RENDER PRODUCTS
    ====================================== */

    renderProducts() {

        if (
            !this.elements.productsContainer
        ) {

            console.error(
                "Products container not found."
            );

            return;
        }


        this.updateProductCount();


        const filteredProducts =
            this.getFilteredProducts();


        /*
         * Nothing found
         */

        if (
            filteredProducts.length === 0
        ) {

            this.elements.productsContainer.innerHTML =
                "";


            if (
                this.elements.emptyState
            ) {

                this.elements.emptyState.hidden =
                    false;
            }


            return;
        }


        /*
         * Products found
         */

        if (
            this.elements.emptyState
        ) {

            this.elements.emptyState.hidden =
                true;
        }


        this.elements.productsContainer.innerHTML =
            filteredProducts
                .map(
                    (product) =>
                        this.createProductRow(
                            product
                        )
                )
                .join("");
    },


    /* ======================================
       PRODUCT ROW
    ====================================== */

    createProductRow(product) {

        const price =
            this.getDisplayPrice(
                product
            );


        const status =
            product.publish_status ||
            product.product_status ||
            "draft";


        const category =
            product.category ||
            "Uncategorized";


        const productName =
            product.product_name ||
            "Untitled product";


        const productType =
            product.product_type ||
            "Product";


        const updatedDate =
            product.updated_at ||
            product.created_at;


        return `
            <tr
                class="admin-table-row"
                data-product-id="${this.escapeValue(
                    product.id || ""
                )}"
            >

                <td>
                    <input
                        type="checkbox"
                        aria-label="Select ${this.escapeValue(
                            productName
                        )}"
                    >
                </td>


                <td>
                    <div class="product-table-product">

                        <div class="product-table-placeholder">
                            ${this.getInitials(
                                productName
                            )}
                        </div>

                        <div>

                            <strong>
                                ${this.escapeValue(
                                    productName
                                )}
                            </strong>

                            <span>
                                ${this.escapeValue(
                                    productType
                                )}
                            </span>

                        </div>

                    </div>
                </td>


                <td>
                    ${this.escapeValue(
                        category
                    )}
                </td>


                <td>

                    ${
                        price.onSale
                            ? `
                                <strong>
                                    ${price.symbol}${price.sale}
                                </strong>

                                <small class="product-old-price">
                                    ${price.symbol}${price.regular}
                                </small>
                            `
                            : `
                                <strong>
                                    ${price.symbol}${price.regular}
                                </strong>
                            `
                    }

                </td>


                <td>

                    <span
                        class="product-status-badge ${
                            status === "published"
                                ? "is-published"
                                : "is-draft"
                        }"
                    >
                        ${this.formatStatus(
                            status
                        )}
                    </span>

                </td>


                <td>
                    ${this.formatDate(
                        updatedDate
                    )}
                </td>


                <td>

                    <a href="product-preview.html?id=${encodeURIComponent(product.id)}" class="admin-button admin-button-secondary" target="_blank" rel="noopener">Preview</a>

                    <a
                        href="product-editor.html?id=${encodeURIComponent(
                            product.id
                        )}"
                        class="admin-button admin-button-secondary"
                    >
                        Edit
                    </a>

                </td>

            </tr>
        `;
    },


    /* ======================================
       PRODUCT COUNTS
    ====================================== */

    updateProductCount() {

        const all =
            this.products.length;


        const published =
            this.products.filter(
                (product) =>
                    (
                        product.publish_status ||
                        product.product_status
                    ) === "published"
            ).length;


        const drafts =
            this.products.filter(
                (product) =>
                    (
                        product.publish_status ||
                        product.product_status
                    ) === "draft"
            ).length;


        const review =
            this.products.filter(
                (product) =>
                    (
                        product.publish_status ||
                        product.product_status
                    ) === "review"
            ).length;


        const archived =
            this.products.filter(
                (product) =>
                    (
                        product.publish_status ||
                        product.product_status
                    ) === "archived"
            ).length;


        this.setCount(
            "[data-count-all]",
            all
        );

        this.setCount(
            "[data-count-published]",
            published
        );

        this.setCount(
            "[data-count-drafts]",
            drafts
        );

        this.setCount(
            "[data-count-review]",
            review
        );

        this.setCount(
            "[data-count-archived]",
            archived
        );


        if (
            this.elements.productCount
        ) {

            this.elements.productCount.textContent =
                all;
        }
    },


    setCount(
        selector,
        value
    ) {

        const element =
            document.querySelector(
                selector
            );


        if (
            element
        ) {

            element.textContent =
                value;
        }
    },


    /* ======================================
       PRICE
    ====================================== */

    getDisplayPrice(product) {

        const symbols = {
            EUR: "€",
            USD: "$",
            GBP: "£"
        };


        const symbol =
            symbols[
                product.currency
            ] ?? "€";


        const regular =
            this.formatPrice(
                product.regular_price
            );


        if (
            product.sale_price !== "" &&
            product.sale_price !== null &&
            product.sale_price !== undefined
        ) {

            return {
                symbol,

                regular,

                sale:
                    this.formatPrice(
                        product.sale_price
                    ),

                onSale: true
            };
        }


        return {
            symbol,
            regular,
            sale: "",
            onSale: false
        };
    },


    formatPrice(value) {

        const number =
            Number(value);


        if (
            Number.isNaN(
                number
            )
        ) {

            return "0.00";
        }


        return number.toFixed(
            2
        );
    },


    /* ======================================
       DATE
    ====================================== */

    formatDate(value) {

        if (
            !value
        ) {

            return "—";
        }


        const date =
            new Date(
                value
            );


        if (
            Number.isNaN(
                date.getTime()
            )
        ) {

            return "—";
        }


        return new Intl.DateTimeFormat(
            "en-GB",
            {
                day:
                    "2-digit",

                month:
                    "short",

                year:
                    "numeric"
            }
        ).format(
            date
        );
    },


    /* ======================================
       STATUS
    ====================================== */

    formatStatus(
        value = ""
    ) {

        const text =
            String(value)
                .replaceAll(
                    "-",
                    " "
                );


        return (
            text.charAt(0)
                .toUpperCase() +
            text.slice(1)
        );
    },


    /* ======================================
       INITIALS
    ====================================== */

    getInitials(
        productName = ""
    ) {

        const words =
            String(
                productName
            )
                .trim()
                .split(/\s+/)
                .filter(Boolean);


        if (
            words.length === 0
        ) {

            return "P";
        }


        return words
            .slice(
                0,
                2
            )
            .map(
                (word) =>
                    word.charAt(0)
                        .toUpperCase()
            )
            .join("");
    },


    /* ======================================
       ESCAPE HTML
    ====================================== */

    escapeValue(
        value = ""
    ) {

        return String(value)
            .replaceAll(
                "&",
                "&amp;"
            )
            .replaceAll(
                '"',
                "&quot;"
            )
            .replaceAll(
                "'",
                "&#039;"
            )
            .replaceAll(
                "<",
                "&lt;"
            )
            .replaceAll(
                ">",
                "&gt;"
            );
    }
};


/* ==========================================
   START PRODUCTS PAGE
========================================== */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        ProductsPage.init();
    }
);