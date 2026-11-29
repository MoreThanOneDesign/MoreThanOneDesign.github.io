const esc = (v='') => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderOrganizationStep(state) {
  const catalog = state.catalog || {categories:[],collections:[],tags:[]};
  const active = items => (items||[]).filter(x=>x.is_active);
  const mains = active(catalog.categories).filter(x=>!x.parent_id);
  const subs = active(catalog.categories).filter(x=>x.parent_id===state.categoryId);
  const select = (name,items,value,label) => `<label class="admin-label" for="org-${name}">${label}</label><select class="admin-select" id="org-${name}" data-org-select="${name}"><option value="">Select ${label.toLowerCase()}</option>${items.map(x=>`<option value="${esc(x.id)}" ${value===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`;
  const checks = (kind,ids) => `<div class="org-choice-list">${active(catalog[kind]).map(x=>`<label style="display:block;margin:9px 0"><input type="checkbox" data-org-check="${kind}" value="${esc(x.id)}" ${ids.includes(x.id)?'checked':''}> ${esc(x.name)}</label>`).join('') || '<p class="admin-field-help">No items yet.</p>'}</div>`;
  return `<div class="editor-form-heading"><p class="admin-eyebrow">STEP 6 OF 9</p><h2>Organization</h2><p>Organize the product using categories, collections and tags.</p></div>
    ${!state.catalogLoaded?'<p class="wizard-step-error">Unable to load organization options. Refresh the page and check Supabase.</p>':''}
    <section class="wizard-form-section"><div class="wizard-form-section-heading"><h3>Category</h3></div>
    <div class="wizard-form-grid"><div>${select('category',mains,state.categoryId,'Category')}</div><div>${select('subcategory',subs,state.subcategoryId,'Subcategory')}</div></div>
    <p class="admin-field-help">To add a main category, clear the category selection first. With a category selected, Create New adds a subcategory.</p><button type="button" class="admin-button" data-org-create="categories">+ Create New Category / Subcategory</button></section>
    <section class="wizard-form-section"><div class="wizard-form-section-heading"><h3>Collections</h3></div>${checks('collections',state.collectionIds||[])}<button type="button" class="admin-button" data-org-create="collections">+ Create New Collection</button></section>
    <section class="wizard-form-section"><div class="wizard-form-section-heading"><h3>Tags</h3></div>${checks('tags',state.tagIds||[])}<button type="button" class="admin-button" data-org-create="tags">+ Create New Tag</button></section>`;
}
