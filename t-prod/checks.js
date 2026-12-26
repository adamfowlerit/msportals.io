window.__checks = async (arg) => {
  const q = (s, r = document) => [...r.querySelectorAll(s)], r = {}, wait = ms => new Promise(f => setTimeout(f, ms));
  const vis = e => e.getClientRects().length > 0;
  const list = () => q("#list .card h2").map(h => h.textContent);
  r.at = location.pathname.split("/").slice(-2).join("/") + location.search; r.hist = history.length;
  r.count = document.getElementById("count")?.textContent; r.cards = q("#list .card").length;
  const picks = () => document.getElementById("picks") ? { shown: vis(document.getElementById("picks")), label: document.getElementById("picks-label").textContent, names: q("#picks-row .card").filter(vis).map(c => c.querySelector("h2").textContent), tops: new Set(q("#picks-row .card").filter(vis).map(c => Math.round(c.getBoundingClientRect().top))).size } : null;
  r.picks = picks();
  if (typeof state !== "undefined") { r.box = document.getElementById("q").value; r.sel = selects.map(s => s.value).join("|"); r.on = [...picked]; }
  if (arg === "phone" || arg === "phoneprod") r.overflowX = document.documentElement.scrollWidth - innerWidth;
  if (arg === "drive") {
    const s = document.getElementById("q"), step = async (n, f) => { await f(); await wait(260); r[n] = [location.search, document.getElementById("count").textContent, history.length, picks()?.shown]; };
    const first = JSON.stringify(picks());
    await step("type", () => { s.value = "Conditional Access"; s.oninput(); });
    await step("pill", () => q("#tags .chip").find(b => b.value === "Entra").click());
    await step("pill2", () => q("#tags .chip").find(b => b.value === "Intune").click());
    await step("type&", () => { s.value = "c# & \"é\"/50%"; s.oninput(); });
    await step("sel", () => { s.value = ""; s.oninput(); const t = document.getElementById("type"); t.value = "PowerShell"; t.onchange(); const a = document.getElementById("access"); a.value = "i"; a.onchange(); });
    await step("maker", () => { const m = document.getElementById("maker"); m.value = "community"; m.onchange(); const p = document.getElementById("price"); p.value = "free"; p.onchange(); });
    await step("clear", () => document.getElementById("clear").click());
    r.samePicks = first === JSON.stringify(picks()); r.focus = document.activeElement.id; r.azList = JSON.stringify(list()) === JSON.stringify(tools.map(t => t.n));
  }
  if (arg === "dist") { // 3000 draws with the page's own rule
    const src = q("script").map(s => s.textContent).find(t => t.includes("const picks = [];")); const line = src.split("\n").find(l => l.startsWith("for (const pool")).trim();
    const f = new Function("tools", "NOT_UPDATED", "const picks = []; " + line + " return picks;"); const seen = new Set(); let dup = 0, bad = 0;
    for (let i = 0; i < 3000; i++) { const p = f(tools, NOT_UPDATED); if (new Set(p).size !== 3) dup++; p.forEach(t => { seen.add(t.n); if (NOT_UPDATED.test(t.x)) bad++; }); }
    r.dist = { distinct: seen.size, dup, bad, leftOut: tools.filter(t => NOT_UPDATED.test(t.x)).map(t => t.n) };
  }
  if (arg === "compare") { // every product page against what the script draws for the same product
    const norm = c => { c.querySelectorAll("mark").forEach(m => m.replaceWith(m.textContent)); c.normalize(); return [...c.querySelectorAll("*")].map(e => e.tagName + "." + e.className + ":" + (e.children.length ? "" : e.textContent) + (e.href ? e.href + e.target + e.rel : "") + (e.tabIndex === 0 && e.tagName === "DIV" ? "tab" : "")).join("\n") + c.textContent; };
    r.compare = {};
    for (const p of [...new Set(tools.flatMap(t => t.t))].filter(p => p !== "Bundles")) {
      const html = await (await fetch("products/" + p.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".html")).text(), doc = new DOMParser().parseFromString(html, "text/html");
      picked.clear(); picked.add(p); render();
      const a = q("#list .card").map(norm), b = [...doc.querySelectorAll("#list .card")].map(norm), bad = a.findIndex((x, i) => x !== b[i]);
      r.compare[p] = a.length === b.length && bad < 0 ? a.length : ["DIFF", a.length, b.length, a[bad], b[bad]];
    }
  }
  return r;
};
