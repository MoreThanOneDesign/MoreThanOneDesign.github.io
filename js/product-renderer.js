export function renderProduct(product) {
  const set = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value ?? "";
  };
  document.title = `${product.product_name || "Product"} | MoreThanOneDesign`;
  set("detail-name", product.product_name);
  set("detail-type", product.product_type || "DIGITAL PRODUCT");
  set("detail-summary", product.short_description);
  set("detail-description", product.full_description);
  const currency = ["EUR", "USD", "GBP"].includes(product.currency) ? product.currency : "EUR";
  set("detail-price", new Intl.NumberFormat("en-IE", {style:"currency", currency}).format(product.sale_price ?? product.regular_price ?? 0));
  const images = Array.isArray(product.images) ? product.images : [];
  const main = images.find(image => image.isMain) || images[0];
  const url = main?.publicUrl || main?.public_url || main?.url || main?.src;
  const img = document.getElementById("detail-image");
  if (img) {
    if (typeof url === "string" && /^https:\/\//i.test(url)) img.src = url;
    img.alt = product.product_name || "Product image";
  }
}
