import {supabase} from "./services/supabase-client.js";
import {requireAuth} from "./services/auth-guard.js";
import {renderProduct} from "./product-renderer.js";
async function init() {
  const state = document.getElementById("preview-state");
  const session = await requireAuth();
  if (!session) return;
  const id = new URLSearchParams(location.search).get("id");
  if (!id) { state.textContent = "No product selected."; return; }
  const {data, error} = await supabase.from("products").select("*").eq("id", id).maybeSingle();
  if (error || !data) { state.textContent = "Product not found or access denied."; return; }
  renderProduct(data);
  document.getElementById("preview-status").textContent = `Status: ${data.publish_status || "draft"} · Preview only`;
  const buy = document.getElementById("detail-buy");
  if (buy) { buy.textContent = "Preview only"; buy.removeAttribute("href"); buy.setAttribute("aria-disabled", "true"); buy.style.pointerEvents = "none"; }
  state.hidden = true;
  document.getElementById("preview-page").hidden = false;
}
init();
