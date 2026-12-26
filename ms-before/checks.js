window.__checks = async (arg) => {
  const q = (s, r = document) => [...r.querySelectorAll(s)], r = {};
  const wait = ms => new Promise(f => setTimeout(f, ms)), P = new URLSearchParams(location.search);
  const vis = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility === "visible";
  const groups = q("div.portal-group");
  r.groupsShown = groups.filter(vis).length + "/" + groups.length;
  r.rowsShown = q("div.portal").filter(vis).length;
  r.collapsed = groups.filter(g => g.classList.contains("collapsed")).map(g => g.dataset.groupName);
  const ids = groups.map(g => g.querySelector("h2").id).join(","); let hh = 0; for (const c of ids) hh = (hh * 31 + c.charCodeAt(0)) | 0;
  r.ids = groups[1] && groups[1].querySelector("h2").id + " hash " + hh + " blank " + groups.filter(g => !g.querySelector("h2").id).length;
  r.badges = groups.slice(0, 4).map(g => g.querySelector(".group-count").textContent || getComputedStyle(g.querySelector(".group-count"), "::before").content).join(",");
  r.count = document.getElementById("filter-count")?.textContent;
  r.jump = document.querySelector(".group-nav summary")?.textContent + " / visible items " + q(".group-nav-list li").filter(l => !l.hidden).length;
  r.focus = document.activeElement.id;
  const hash = location.hash && document.querySelector(location.hash);
  if (hash) r.hash = { y: Math.round(hash.getBoundingClientRect().top), collapsed: hash.closest(".portal-group").classList.contains("collapsed") };
  if (arg === "full") {
    const s = document.getElementById("search"), g = groups.find(g => /Entra Admin Center Pages/.test(g.textContent)) || groups[0];
    const type = async v => { s.value = v; s.dispatchEvent(new Event("input")); await wait(120); };
    await type("entra conditional"); r.f1 = [document.getElementById("filter-count").textContent, q("div.portal").filter(vis).length, q(".group-nav-list li").filter(l => !l.hidden).length];
    await type("zzzqq"); r.f2 = [document.getElementById("filter-count").textContent, vis(q(".nomatches")[0])];
    await type(""); r.f3 = [q("div.portal").filter(vis).length, vis(q(".nomatches")[0])];
    const before = g.classList.contains("collapsed"); g.querySelector(".group-toggle").click();
    r.toggle = [before, g.classList.contains("collapsed"), g.querySelector(".group-toggle").getAttribute("aria-expanded"), localStorage.collapsedGroups];
    g.querySelector(".group-toggle").click();
    q(".group-collapse-all")[0]?.click(); r.collapseAll = q("div.portal").filter(vis).length;
    q(".group-expand-all")[0]?.click(); r.expandAll = q("div.portal").filter(vis).length;
    const t = document.getElementById("tenant_id"); t.value = "11111111-2222-3333-4444-555555555555"; t.dispatchEvent(new Event("change")); await wait(150);
    const b = document.getElementById("b2b_only"); r.b2b = [vis(document.getElementById("b2b_only_label")), q(".btn-B2B")[0]?.href]; b.click(); await wait(100);
    r.b2bOnly = [q("div.portal").filter(vis).length, document.getElementById("filter-count").textContent]; t.value = ""; t.dispatchEvent(new Event("change")); await wait(150);
    r.b2bOff = [q("div.portal").filter(vis).length, location.search];
    localStorage.removeItem("savedLinks"); q(".portal-add")[0].click(); await wait(1500); r.fav = localStorage.savedLinks?.slice(0, 120); localStorage.removeItem("savedLinks");
    const m = q(".menu-toggle")[0]; m.click(); r.menu = [m.getAttribute("aria-expanded"), q(".site-nav")[0].classList.contains("open")]; m.click();
    localStorage.removeItem("collapsedGroups");
  }
  if (arg === "save") { groups[0].querySelector(".group-toggle").click(); groups[2].querySelector(".group-toggle").click(); r.saved = localStorage.collapsedGroups; }
  if (arg === "clear") localStorage.clear();
  return r;
};
