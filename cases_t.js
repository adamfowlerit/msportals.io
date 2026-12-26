const cases = [
  { name: "share drive", url: "t-share/index.html?utm_source=x", arg: "drive", settle: 600 },
  ...["?q=Conditional+Access&product=entra&product=intune", "?product=copilot-and-ai&type=ai-agent-tool&access=i&maker=ms", "?price=tier&product=AI%2FMCP", "?product=nope&type=zzz&access=toString", "?q=%3Cimg+src%3Dx+onerror%3Dalert(1)%3E", "?product=bundles"].map(u => ({ name: "share open " + u, url: "t-share/index.html" + u, settle: 600 })),
  { name: "picks desktop", url: "t-picks/index.html", arg: "drive", settle: 600 }, { name: "picks again", url: "t-picks/index.html", arg: "dist", settle: 600 },
  { name: "picks tablet", url: "t-picks/index.html", w: 800, settle: 600 }, { name: "picks phone", url: "t-picks/index.html", w: 390, h: 800, arg: "phone", settle: 600 },
  { name: "all drive", url: "t-all/index.html", arg: "drive", settle: 600 }, { name: "all filtered link", url: "t-all/index.html?product=intune", settle: 600 }, { name: "all phone", url: "t-all/index.html", w: 390, h: 800, arg: "phone", settle: 600 },
  { name: "prod compare", url: "t-prod/index.html", arg: "compare", settle: 600 }, { name: "prod entra", url: "t-prod/products/entra.html", settle: 600 }, { name: "prod entra phone", url: "t-prod/products/entra.html", w: 390, h: 800, arg: "phoneprod", settle: 600 },
  { name: "prod hub", url: "t-prod/products/index.html", settle: 600 }, { name: "base", url: "t-base/index.html", settle: 600 },
];
