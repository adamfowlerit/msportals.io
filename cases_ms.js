const cases = [];
for (const v of ["ms-before", "ms-after"]) {
  for (const p of ["index", "admin", "ai", "training"]) cases.push({ name: `${v} ${p} slow`, url: `${v}/${p}.html`, stream: 4, checks: false });
  cases.push({ name: `${v} index phone slow`, url: `${v}/index.html`, stream: 4, checks: false, w: 390, h: 800 });
  cases.push({ name: `${v} index normal`, url: `${v}/index.html` });
  cases.push({ name: `${v} search link`, url: `${v}/index.html?search=entra+conditional` });
  cases.push({ name: `${v} tenant link`, url: `${v}/admin.html?tenant_id=11111111-2222-3333-4444-555555555555` });
  cases.push({ name: `${v} hash link`, url: `${v}/admin.html#admin-entra-admin-center-pages`, settle: 3500 });
  cases.push({ name: `${v} full`, url: `${v}/admin.html`, arg: "full" });
  cases.push({ name: `${v} save`, url: `${v}/admin.html`, arg: "save" });
  cases.push({ name: `${v} remembered slow`, url: `${v}/admin.html`, stream: 4, arg: "clear" });
}

cases.push({ name: "ms-after 2nd hash (saved collapsed)", url: "ms-after/index.html#us-gov-gcc-high-portal-pages", settle: 3500 });
cases.push({ name: "ms-after 2nd plain hash", url: "ms-after/index.html#azure-admin-portals", settle: 3500 });
cases.push({ name: "ms-before 2nd plain hash", url: "ms-before/index.html#azure-admin-portals", settle: 3500 });
cases.push({ name: "ms-after 2nd hash x tall", url: "ms-after/admin.html", h: 1440, stream: 4, checks: false });
