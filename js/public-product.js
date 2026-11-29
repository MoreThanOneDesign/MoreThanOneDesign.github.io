import {supabase} from "./services/supabase-client.js";
import {renderProduct} from "./product-renderer.js";
const id = new URLSearchParams(location.search).get("id");
async function init() {
  if (!id) { document.getElementById("detail-name").textContent = "Product not found"; return; }
  const {data, error} = await supabase.from("storefront_products").select("*").eq("id", id).maybeSingle();
  if (error || !data) { document.getElementById("detail-name").textContent = "Product unavailable"; return; }
  renderProduct(data);
}
init();
