const cases = [];
for (const v of ["t-base", "t-picks", "t-all"]) for (const w of [1440, 390]) cases.push({ name: `${v} slow ${w}`, url: `${v}/index.html`, w, stream: 3, checks: false });
for (let i = 0; i < 3; i++) cases.push({ name: `picks ${i}`, url: "t-picks/index.html", settle: 600 });
