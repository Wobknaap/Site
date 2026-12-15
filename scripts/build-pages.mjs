import { existsSync } from "node:fs";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const projectRoot = process.cwd();
const outputRoot = path.join(projectRoot, "docs");
const rawBasePath = process.env.PAGES_BASE_PATH ?? "/Site";
const basePath = rawBasePath === "/" ? "" : rawBasePath.replace(/\/$/, "");
const content = JSON.parse(await readFile(path.join(projectRoot, "app/content-data.json"), "utf8"));
const articles = content.articles.filter((article) => article.status === "published" || (article.status === "external" && article.sourceUrl));
const titleImages = JSON.parse(await readFile(path.join(projectRoot, "app/article-title-images.json"), "utf8"));
const projectTitleImages = JSON.parse(await readFile(path.join(projectRoot, "app/project-title-images.json"), "utf8"));

const bep = JSON.parse(await readFile(path.join(projectRoot, "app/bep-case-study.json"), "utf8"));
const study = JSON.parse(await readFile(path.join(projectRoot, "app/appie-case-study.json"), "utf8"));
const projects = JSON.parse(await readFile(path.join(projectRoot, "app/projects-data.json"), "utf8"));
const umamiScriptUrl = "https://cloud.umami.is/script.js";
const umamiEndpoint = "https://gateway.umami.is/api/send";
const umamiScript = `<script defer src="${umamiScriptUrl}" data-website-id="9904f791-798b-40d4-bd19-f4a3e87aec40"></script>`;

const href = (value = "/") => `${basePath}${value === "/" ? "/" : value}`;
const escapeHtml = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#39;");

function inlineMarkdown(value) {
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*([^\s*](?:[^*\n]*[^\s*])?)\*/g;
  let result = "";
  let cursor = 0;
  for (const match of value.matchAll(pattern)) {
    result += escapeHtml(value.slice(cursor, match.index));
    result += match[3] === undefined
      ? `<a href="${escapeHtml(match[2])}" target="_blank" rel="noreferrer">${escapeHtml(match[1])}</a>`
      : `<em>${escapeHtml(match[3])}</em>`;
    cursor = match.index + match[0].length;
  }
  return result + escapeHtml(value.slice(cursor));
}

function markdown(value) {
  return value.trim().split(/\n{2,}/).map((block) => {
    if (block.startsWith("## ")) return `<h2>${inlineMarkdown(block.slice(3))}</h2>`;
    if (block.startsWith("### ")) return `<h3>${inlineMarkdown(block.slice(4))}</h3>`;
    if (block.startsWith("> ")) return `<blockquote><p>${inlineMarkdown(block.replace(/^> ?/gm, ""))}</p></blockquote>`;
    if (/^- /m.test(block)) return `<ul>${block.split("\n").map((line) => `<li>${inlineMarkdown(line.replace(/^- /, ""))}</li>`).join("")}</ul>`;
    return `<p>${inlineMarkdown(block).replaceAll("\n", "<br>")}</p>`;
  }).join("\n");
}

function header(active) {
  const links = [
    ["artikelen", "/artikelen/", "Artikelen", "/images/nav-artikelen.webp"],
    ["projecten", "/projecten/", "Persoonlijke projecten", "/images/nav-projecten.webp"],
    ["over", "/over/", "Over mij", "/images/nav-over-mij.webp"],
  ];
  return `<header class="site-header">
    <a class="wordmark torn-paper" href="${href("/")}" aria-label="Startpagina Wob Knaap"><img src="${href("/images/wob-knaap-signature.webp")}" alt="Wob Knaap"></a>
    <nav aria-label="Hoofdnavigatie">${links.map(([key, url, label, image]) => `<a class="torn-paper${active === key ? ' active' : ""}"${active === key ? ' aria-current="page"' : ""} href="${href(url)}"><img src="${href(image)}" alt="${label}"></a>`).join("")}</nav>
  </header>`;
}

function footer() {
  return `<footer class="site-footer"><p>© 2026</p><div><a href="#top">Naar boven ↑</a></div></footer>`;
}

function layout({ title, description, active, body, embedPdf = false }) {
  return `<!doctype html>
<html lang="nl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="theme-color" content="#294578">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; object-src ${embedPdf ? "'self'" : "'none'"}; base-uri 'none'; form-action 'none'; connect-src ${umamiEndpoint}; frame-src ${embedPdf ? "'self'" : "'none'"}; script-src ${umamiScriptUrl}">
  <title>${escapeHtml(title)}</title>
  <link rel="icon" href="${href("/favicon.svg?v=wk")}">
  <link rel="stylesheet" href="${href("/assets/site-v25.css")}">
  ${umamiScript}
</head>
<body>${header(active)}${body}${footer()}</body>
</html>`;
}

function handwrittenTitle(title, image) {
  if (!image) return escapeHtml(title);
  return `<img class="article-title-image article-title-image--${image.lines}" src="${href(image.src)}" width="${image.width}" height="${image.height}" alt="${escapeHtml(title)}" loading="lazy" decoding="async">`;
}

function articleTitle(article) {
  return handwrittenTitle(article.title, titleImages[article.slug]);
}

function articleList(items) {
  return `<div class="article-list">${items.map((article, index) => {
    const external = article.status === "external";
    const url = external ? article.sourceUrl : href(`/artikelen/${article.slug}/`);
    const externalProps = external ? ' target="_blank" rel="noreferrer"' : "";
    return `<article class="article-row">
      <span class="article-number">${String(index + 1).padStart(2, "0")}</span>
      <div class="article-copy">
        <div class="article-meta"><span>${escapeHtml(article.type)}</span><time>${escapeHtml(article.date)}</time></div>
        <h2><a href="${escapeHtml(url)}"${externalProps}>${articleTitle(article)}</a></h2>
        <p>${escapeHtml(article.excerpt)}</p>
      </div>
      <a class="article-link" href="${escapeHtml(url)}"${externalProps}>${external ? `Lees bij ${escapeHtml(article.source)} ↗` : "Lees ↗"}</a>
    </article>`;
  }).join("")}</div>`;
}

async function writeRoute(route, html) {
  const directory = route === "/" ? outputRoot : path.join(outputRoot, route.replace(/^\//, ""));
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, "index.html"), html);
}

await rm(outputRoot, { recursive: true, force: true });
await mkdir(path.join(outputRoot, "assets"), { recursive: true });
await cp(path.join(projectRoot, "public/images"), path.join(outputRoot, "images"), { recursive: true });
await cp(path.join(projectRoot, "public/documents"), path.join(outputRoot, "documents"), { recursive: true });
await cp(path.join(projectRoot, "public/favicon.svg"), path.join(outputRoot, "favicon.svg"));

const sourceCss = await readFile(path.join(projectRoot, "app/globals.css"), "utf8");
const staticCss = sourceCss
  .replace(/\/\* manager:start \*\/[\s\S]*?\/\* manager:end \*\//g, "")
  .replaceAll("var(--font-geist-sans)", "Arial, sans-serif")
  .replaceAll("var(--font-geist-mono)", '"Courier New", monospace')
  .replaceAll('url("/images/', 'url("../images/');
await writeFile(path.join(outputRoot, "assets/site-v25.css"), staticCss);
await writeFile(path.join(outputRoot, ".nojekyll"), "");
await writeFile(path.join(outputRoot, "robots.txt"), `User-agent: *\nAllow: ${href("/")}\nDisallow: ${href("/beheer/")}\n`);

const featuredArticles = [articles.find(a => a.source === "De AI Workshop"), articles.find(a => a.source === "Cursor")].filter(Boolean);
await writeRoute("/", layout({
  title: "Wob Knaap · data, AI en de wereld daaromheen",
  description: "Ik ben Wob Knaap. Ik schrijf, bouw en onderzoek op het snijvlak van data, AI en maatschappij.",
  active: "start",
  body: `<main id="top"><section class="personal-intro page-wrap" aria-labelledby="intro-title">
  <div class="personal-copy">
    <p class="eyebrow">Data, AI en de wereld daaromheen</p>
    <h1 id="intro-title">Hoi, ik ben Wob.</h1>
    <p class="personal-lead">Ik schrijf, bouw en onderzoek om beter te begrijpen hoe technologie ons leven verandert.</p>
    <p>Ik studeer Data Science aan de TU/e en Tilburg University. Bij De AI Workshop maak ik AI praktisch voor organisaties; voor Cursor schrijf ik over het studentenleven, onderwijs en de wereld daarbuiten.</p>
    <a class="underlined-link" href="${href("/over/")}">Meer over mij en mijn ervaring →</a>
  </div>
  <figure class="personal-portrait"><img src="${href("/images/wob-knaap.jpg")}" alt="Portret van Wob Knaap" width="600" height="750" /><figcaption>Wob Knaap · Eindhoven</figcaption></figure>
</section>
<section class="selected-work page-wrap" aria-labelledby="work-title">
  <div class="personal-section-heading"><div><h2 id="work-title">Projecten</h2></div><a class="underlined-link" href="${href("/projecten/")}">Alle projecten →</a></div>
  <div class="selected-grid">
    <article class="selected-card"><a class="work-image" href="${href("/projecten/appie-sniper/")}" aria-label="Bekijk Appie Sniper"><img src="${href("/images/appie/dashboard.webp")}" alt="Het Appie Sniper-dashboard met aanbiedingen van Albert Heijn" loading="lazy" /></a><p class="eyebrow">Persoonlijk project · Data &amp; web</p><h3><a href="${href("/projecten/appie-sniper/")}">Appie Sniper</a></h3><p>Wanneer vind je de beste supermarktkoopjes? Ik bouwde een datapipeline en dashboard om patronen in het Laatste Kans-aanbod van Albert Heijn zichtbaar te maken.</p><a class="underlined-link" href="${href("/projecten/appie-sniper/")}">Bekijk het project →</a></article>
    <article class="selected-card"><a class="work-image research-image" href="${href("/projecten/thematic-structures-of-deception/")}" aria-label="Bekijk mijn onderzoek naar taal en misleiding"><img src="${href("/images/project-titles/thematic-structures-of-deception.webp")}" alt="Thematic Structures of Deception" loading="lazy" /></a><p class="eyebrow">Bacheloronderzoek · Taal &amp; AI</p><h3><a href="${href("/projecten/thematic-structures-of-deception/")}">Wat taal over leugens vertelt</a></h3><p>Voor mijn bacheloronderzoek gebruikte ik NLP en topic modeling om te onderzoeken hoe de context van een leugen samenhangt met de onderwerpen waarover mensen schrijven.</p><a class="underlined-link" href="${href("/projecten/thematic-structures-of-deception/")}">Bekijk het onderzoek →</a></article>
  </div>
</section><section class="home-writing page-wrap" aria-labelledby="writing-title"><div class="personal-section-heading"><div><p class="eyebrow">Ideeën op papier</p><h2 id="writing-title">Wat ik schrijf</h2></div><a class="underlined-link" href="${href("/artikelen/")}">Alle artikelen →</a></div><p class="section-description">Ik schrijf over AI voor De AI Workshop en columns voor Cursor. Bij elk stuk staat waar je het kunt lezen.</p>${articleList(featuredArticles)}</section></main>`,
}));

await writeRoute("/artikelen", layout({
  title: "Artikelen · Wob Knaap",
  description: "Columns, essays en analyses over technologie, onderwijs, beleid, studentenleven en andere onderwerpen.",
  active: "artikelen",
  body: `<main id="top"><header class="page-intro page-wrap"><p class="eyebrow archive-eyebrow">Archief · ${articles.length} publicaties</p><h1 class="handwritten-heading archive-handwritten-heading"><img class="torn-paper" src="${href("/images/nav-artikelen.webp")}" alt="Artikelen"></h1><p>Artikelen over technologie, onderwijs, beleid, studentenleven en Eindhoven.</p></header><section class="archive-page page-wrap">${articleList(articles)}</section></main>`,
}));

await writeRoute("/projecten", layout({
  title: "Persoonlijke projecten · Wob Knaap",
  description: "Eigen projecten en onderzoek met data, taal en technologie.",
  active: "projecten",
  body: `<main id="top"><header class="page-intro projects-intro page-wrap"><h1 class="handwritten-heading projects-handwritten-heading"><img class="torn-paper" src="${href("/images/nav-projecten.webp")}" alt="Persoonlijke projecten"></h1></header><section class="project-grid page-wrap" aria-label="Projecten">${projects.map(project => `<article class="project-card"><h2><a href="${escapeHtml(project.href.startsWith("https:") ? project.href : href(project.href + "/"))}">${handwrittenTitle(project.title, projectTitleImages[project.href])}</a></h2><p>${escapeHtml(project.description)}</p><div class="article-tags">${project.tags.map(tag => `<span class="article-tag">${escapeHtml(tag)}</span>`).join("")}</div><a class="underlined-link archive-link" href="${escapeHtml(project.href.startsWith("https:") ? project.href : href(project.href + "/"))}">${project.href.startsWith("https:") ? "Bekijk op GitHub ↗" : "Bekijk het project ↗"}</a></article>`).join("")}</section></main>`,
}));

await writeRoute("/projecten/appie-sniper", layout({
 title: `${study.title} · Wob Knaap`, description: study.intro, active: "projecten",
 body: `<main id="top"><article class="case-study page-wrap">
 <a class="back-link" href="${href("/projecten/")}">← Persoonlijke projecten</a>
 <header class="case-intro"><p class="eyebrow">Appie Sniper · Persoonlijk project · 2026</p><h1>${escapeHtml(study.title)}</h1><p class="article-deck">${escapeHtml(study.intro)}</p></header>
 <div class="case-stats"><div><strong>72.836</strong><span>waarnemingen</span></div><div><strong>315</strong><span>meetmomenten</span></div><div><strong>1.324</strong><span>productnamen</span></div><div><strong>22</strong><span>dagen</span></div></div>
 <section class="case-copy"><h2>${escapeHtml(study.buildTitle)}</h2>${study.build.map((p,index)=>`<p>${index===0?`Ik bouwde voort op bestaande reverse-engineering van de AH-app-API, waaronder <a href="${escapeHtml(study.apiSources[0].url)}" target="_blank" rel="noreferrer">de documentatie van jabbink</a> en <a href="${escapeHtml(study.apiSources[1].url)}" target="_blank" rel="noreferrer">appie-go van gwillem</a>. `:""}${escapeHtml(p)}</p>`).join("")}<div class="article-tags">${study.stack.map(tag=>`<span class="article-tag">${escapeHtml(tag)}</span>`).join("")}</div></section>
 <div class="case-screens"><figure><a href="${href("/images/appie/dashboard.webp")}"><img src="${href("/images/appie/dashboard.webp")}" alt="Appie Sniper-dashboard met winkelkeuze en een ranglijst van koopjes" loading="lazy"></a><figcaption>Het dashboard: aanbiedingen voor de gekozen winkel.</figcaption></figure><figure><a href="${href("/images/appie/verspakketten.webp")}"><img src="${href("/images/appie/verspakketten.webp")}" alt="Verspakketten met voorgestelde aanvullende ingrediënten in Appie Sniper" loading="lazy"></a><figcaption>Verspakketten met matches op basis van trefwoordregels.</figcaption></figure></div>
 ${study.figures.map(f=>`<section class="case-figure"><div class="case-copy"><h2>${escapeHtml(f.title)}</h2><p>${escapeHtml(f.text)}</p></div><figure><a href="${href(`/images/appie/${f.image}.svg`)}" aria-label="Vergroot: ${escapeHtml(f.title)}"><img src="${href(`/images/appie/${f.image}.svg`)}" alt="${escapeHtml(f.alt)}" loading="lazy"></a><figcaption>Klik op de grafiek om deze te vergroten.</figcaption></figure></section>`).join("")}
 <aside class="case-method"><h2>Over de data</h2><p>${escapeHtml(study.method)}</p><div class="case-links"><a class="underlined-link" href="${escapeHtml(study.sourceUrl)}">Code op GitHub ↗</a><a class="underlined-link" href="${escapeHtml(study.dataUrl)}">Bekijk de brondata ↗</a></div></aside>
 </article></main>`,
}));

await writeRoute("/projecten/thematic-structures-of-deception", layout({
 title: `${bep.title} · Wob Knaap`, description: bep.intro, active: "projecten", embedPdf: true,
 body: `<main id="top"><article class="case-study page-wrap">
 <a class="back-link" href="${href("/projecten/")}">← Persoonlijke projecten</a>
 <header class="case-intro"><p class="eyebrow">Bacheloronderzoek · TU/e · Data Science</p><h1>${escapeHtml(bep.title)}</h1><p class="bep-subtitle">${escapeHtml(bep.subtitle)}</p><p class="article-deck">${escapeHtml(bep.intro)}</p></header>
 <section class="case-copy bep-summary" aria-label="Over het onderzoek">${bep.paragraphs.map(p=>`<p>${escapeHtml(p)}</p>`).join("")}</section>
 <section class="bep-document" aria-labelledby="document-title"><h2 id="document-title">Lees de volledige scriptie</h2><p>Engelstalig · ${bep.pages} pagina’s · Inclusief alle figuren en bijlagen</p><div class="case-links"><a class="underlined-link" href="${href(bep.pdf)}" target="_blank" rel="noreferrer">Open de PDF ↗</a><a class="underlined-link" href="${href(bep.pdf)}" download="Wob-Knaap-BEP.pdf">Download de scriptie ↓</a><a class="underlined-link" href="${escapeHtml(bep.codeUrl)}">Code op GitHub ↗</a></div><p class="pdf-help">Wordt de PDF niet weergegeven? Open of download de scriptie via de links hierboven.</p><iframe class="pdf-viewer" src="${href(bep.pdf)}#view=FitH" title="Volledige bachelorscriptie van Wob Knaap, inclusief figuren en bijlagen" loading="lazy"></iframe></section>
 </article></main>`,
}));

await writeRoute("/over", layout({
  title: "Over mij · Wob Knaap",
  description: "Over mijn achtergrond in Data Science, mijn werk met AI, schrijven en bestuurlijke ervaring.",
  active: "over",
  body: `<main id="top"><section class="about-page page-wrap">
  <div class="about-copy"><h1 class="handwritten-heading"><img class="torn-paper" src="${href("/images/nav-over-mij.webp")}" alt="Over mij" /></h1>
  <div class="prose"><p>Ik ben Wob Knaap. Ik ben geïnteresseerd in wat technologie mogelijk maakt, maar ook in de keuzes die mensen en organisaties ermee maken. Daarom combineer ik Data Science met AI-workshops, schrijven en bestuurlijke ervaring.</p><p>Ik studeer Data Science aan de TU/e en Tilburg University. In mijn bacheloronderzoek onderzocht ik met NLP en topic modeling hoe de context van misleiding samenhangt met de thema’s in taal. Daarnaast bouw ik eigen projecten, zoals een dashboard voor supermarktkoopjes.</p><p>Bij <a href="https://deaiworkshop.nl/">De AI Workshop</a> werk ik sinds 2023 aan commercie, organisatie en training. Als eerste medewerker hielp ik de organisatie groeien. Ik onderhoud klantcontact, coördineer trainers en geef workshops aan bedrijven, overheden en onderwijsinstellingen.</p><p>Schrijven is een andere manier waarop ik mijn interesses volg. Voor Cursor schrijf ik columns over studentenleven, onderwijs en maatschappelijke onderwerpen. Voor De AI Workshop schrijf ik over ontwikkelingen in AI en wat die in de praktijk betekenen.</p></div></div>
  <figure><img src="${href("/images/wob-knaap.jpg")}" alt="Portret van Wob Knaap" /><figcaption>Wob Knaap · 2024</figcaption></figure>
</section>
<section class="experience-section page-wrap" aria-labelledby="experience-title"><div class="personal-section-heading"><div><p class="eyebrow">Naast studie en werk</p><h2 id="experience-title">Organiseren en verantwoordelijkheid nemen</h2></div></div>
  <div class="experience-grid"><article><p class="eyebrow">2023–2024</p><h3>President Eindhovens Studenten Corps</h3><p>Ik leidde het fulltime bestuur van een vereniging met ruim 400 leden. Ik droeg de eindverantwoordelijkheid voor strategie, dagelijkse organisatie, financiën en externe vertegenwoordiging.</p></article><article><p class="eyebrow">2021–2022</p><h3>Voorzitter van Business Core Eindhoven</h3><p>Ik leidde de commissie die twee grote carrière-evenementen organiseerde, naast bedrijfslunches en case-avonden. Daarbij bracht ik studenten en bedrijven bij elkaar.</p></article><article><p class="eyebrow">2023–2025</p><h3>Voorzitter en Raad van Advies bij DAS</h3><p>Bij universiteitsraadpartij De Ambitieuze Student was ik eerst voorzitter en vervolgens lid van de Raad van Advies. Ik werkte mee aan de strategie en continuïteit van de organisatie.</p></article><article><p class="eyebrow">2022–2023</p><h3>Vrijwilligerscoördinator bij Oma’s Soep</h3><p>Ik ontwikkelde samenwerkingen met studentenorganisaties om meer vrijwilligers te betrekken bij het tegengaan van eenzaamheid onder ouderen in Eindhoven.</p></article></div>
</section>
<section class="cv-section page-wrap" aria-labelledby="cv-title"><div><p class="eyebrow">Mijn achtergrond op een rij</p><h2 id="cv-title">Mijn cv</h2><p>Meer over mijn opleiding, werkervaring en vaardigheden. Engelstalig · september 2026 · 2 pagina’s.</p></div><div class="cv-actions"><a class="cv-button" href="${href("/documents/wob-knaap-cv.pdf")}" target="_blank" rel="noreferrer">Bekijk mijn cv (pdf) ↗</a><a class="underlined-link" href="${href("/documents/wob-knaap-cv.pdf")}" download="Wob-Knaap-CV.pdf">Download mijn cv ↓</a></div></section></main>`,
}));

for (const article of articles.filter((item) => item.status === "published" && item.source !== "Eigen site")) {
  await writeRoute(`/artikelen/${article.slug}`, layout({
    title: `${article.title} · Wob Knaap`,
    description: article.excerpt,
    active: "artikelen",
    body: `<main id="top" class="article-page page-wrap"><a class="back-link" href="${href("/artikelen/")}">← Terug naar artikelen</a><article><header><p class="eyebrow">${escapeHtml(article.type)} · ${escapeHtml(article.date)}${article.reading ? ` · ${escapeHtml(article.reading)}` : ""}</p><div class="article-tags article-page-tags" aria-label="Onderwerpen">${article.tags.map((tag) => `<span class="article-tag">${escapeHtml(tag)}</span>`).join("")}</div><h1>${articleTitle(article)}</h1><p class="article-deck">${escapeHtml(article.excerpt)}</p>${article.coverImage ? `<img class="article-cover" src="${href(article.coverImage)}" alt="">` : ""}</header><div class="article-body">${markdown(article.body)}</div><footer class="article-end"><span>${escapeHtml(article.type)}</span><span>${escapeHtml(article.date)}</span></footer></article></main>`,
  }));
}

await writeFile(path.join(outputRoot, "404.html"), layout({
  title: "Pagina niet gevonden · Wob Knaap",
  description: "Deze pagina bestaat niet.",
  active: "",
  body: `<main id="top"><section class="home-hero page-wrap"><div class="hero-copy"><p class="eyebrow">404</p><h1>Pagina niet gevonden.</h1><a class="underlined-link" href="${href("/")}">Terug naar start</a></div></section></main>`,
}));

console.log(`GitHub Pages-site gebouwd in ${outputRoot} met basispad ${basePath || "/"}.`);

const favicon = `<link rel="icon" type="image/svg+xml" href="${href("/favicon.svg?v=wk")}">`;
const template = "<!doctype html><html lang=\"nl\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Wob Knaap</title><style>\n*{box-sizing:border-box}html{background:#f8f6f1;color:#282924;font:16px/1.6 system-ui,sans-serif}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 50% 0%,#efddc4aa,transparent 380px)}header{text-align:center;padding:clamp(35px,8vh,85px) 16px 0}header img{width:85px;height:85px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 4px #fff9}header p{margin:6px 0 22px;font-weight:550}.dock{display:inline-flex;gap:7px;padding:7px;border-radius:16px;background:#fffc;border:1px solid white;box-shadow:0 4px 14px #4c443c18}.dock a{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;color:white;text-decoration:none;font:bold 20px system-ui}.gh{background:#323740}.ai{background:#315ab2}.cu{background:#ad422d}nav{display:flex;justify-content:center;gap:3px;margin:27px auto 0}nav a{font-size:15px;text-decoration:none;padding:6px 10px;border-radius:20px}a{color:inherit;text-underline-offset:4px}a:hover{text-decoration:underline}nav a[aria-current]{background:#e8e4da}main{width:min(590px,calc(100% - 44px));margin:30px auto 90px}section>p{font:21px/1.6 Georgia,serif}.more{font-size:14px;color:#625b50}section div{padding:17px 0;border-top:1px solid #dcd7ca}section div a{font-weight:550}section div p{margin:5px 0;color:#57584f}details{margin-top:32px}summary{cursor:pointer}a:focus-visible,summary:focus-visible{outline:2px solid #366b91;outline-offset:3px}\nhtml{background:#f0f3e7;color:#233c30;font-family:\"Segoe UI\",sans-serif}body{display:flow-root;background:radial-gradient(ellipse 500px 320px at 50% 2%,#dae5be 0%,transparent 100%)}header p,.name{font:500 27px/1.2 Constantia,Palatino,serif;letter-spacing:-.04em}header img{box-shadow:0 0 0 4px #f6f7ec}.dock{background:#e5ead7;border-color:#f9faef}.gh{background:#254f41}.ai{background:#5b713b}.cu{background:#317668}nav{flex-wrap:wrap}nav a{font:14px/1.5 Consolas,monospace;padding:7px 10px}nav a[aria-current]{background:#d6e3bc;color:#233d28}section>p{font:22px/1.56 Constantia,\"Palatino Linotype\",Palatino,serif}main{max-width:570px}ul{list-style:none;padding:0}li{border-top:1px solid #cdd8bc;padding:14px 0}li a{font:20px/1.4 Constantia,Palatino,serif}li p{margin:4px 0}.more,.back,small,summary{font:14px/1.6 \"Segoe UI\",sans-serif;color:#426046}a{text-decoration-color:#8ba37e}.back{display:inline-block;margin-bottom:8px}nav a:hover,.dock a:hover{filter:brightness(.93)}@media(max-width:400px){nav a{font-size:13px;padding:7px}section>p{font-size:20px}}main a{color:#355840;text-decoration:none}\nli>a{display:flex;align-items:baseline;justify-content:space-between;gap:1em}\nli>a::after{content:\"→\";color:#607958;font:16px/1 system-ui}\nmain a:hover,main a:focus-visible{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.23em}\n.more,.back{display:inline-block;padding:4px 0}.dock{gap:4px;padding:5px;border-radius:22px;background:#dfe9d2aa;box-shadow:0 6px 20px #34543a14}\n.dock a{width:auto;height:32px;padding:0 14px;border-radius:17px;font:500 12px/1 \"Segoe UI\",sans-serif;letter-spacing:.01em;background:#f8faf2;color:#385341}\nheader img{width:96px;height:96px}\nmain ul{margin:0}\nmain li{padding:18px 4px;border-color:#c3d2b8}\nmain li a{transition:color .18s ease,transform .18s ease}\nmain li a:hover{color:#648653;transform:translateX(3px);text-decoration:none}.dock{flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 32px)}li time{display:block;margin-top:3px;color:#6b7b68;font:12px/1.5 \"Segoe UI\",sans-serif}li p{margin-top:5px}</style><header><img src=\"__PORTRAIT__\" alt=\"Wob Knaap\"><p>Wob Knaap</p><div class=\"dock\"><a href=\"https://nl.linkedin.com/in/wob-knaap-a62a04204\" aria-label=\"LinkedIn\" title=\"LinkedIn\">LinkedIn</a><a class=\"gh\" href=\"https://github.com/Wobknaap\" aria-label=\"GitHub\" title=\"GitHub\">GitHub</a><a class=\"ai\" href=\"https://deaiworkshop.nl/\" aria-label=\"De AI Workshop\" title=\"De AI Workshop\">daw</a><a class=\"cu\" href=\"https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/het-sterretje-op-de-poster\" aria-label=\"Cursor\" title=\"Cursor\">cursor</a></div></header><nav aria-label=\"Snelmenu\"><a href=\"#all\">all</a><a href=\"#daw\">daw</a><a href=\"#personal\">personal</a><a href=\"#cursor\">cursor</a><a href=\"#projecten\">projecten</a><a href=\"#bio\">bio</a></nav><main><section id=\"all\" hidden><ul><li><a href='https://www.deaiworkshop.nl/blog/ai-geletterdheid-4/wie-vertelt-ons-waar-ai-naartoe-gaat-22'>Wie vertelt ons waar AI naartoe gaat?</a><time>31 augustus 2026</time></li><li><a href='https://www.deaiworkshop.nl/blog/ai-geletterdheid-4/van-typen-naar-denken-hoe-praat-jij-straks-met-ai-16'>Van typen naar denken: Hoe praat jij straks met AI?</a><time>1 juni 2026</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/het-sterretje-op-de-poster'>Het sterretje op de poster</a><time>26 mei 2026</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/expeditie-roermond'>Expeditie Roermond</a><time>14 april 2026</time></li><li><a href='https://www.deaiworkshop.nl/blog/ai-geletterdheid-4/worden-we-werkloos-door-ai-de-o-ring-paradox-en-de-toekomst-van-werk-10'>Worden we werkloos door AI? De O-ring paradox en de toekomst van werk</a><time>23 maart 2026</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/werken-tussen-de-colleges-door'>Werken tussen de colleges door</a><time>21 januari 2026</time></li><li><a href='https://www.deaiworkshop.nl/blog/ai-geletterdheid-4/stappenplan-naar-ai-geletterdheid-1'>AI-geletterdheid: verplichting voor organisaties en de AI Act</a><time>29 december 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/als-eindhoven-aangaat'>Als Eindhoven aangaat</a><time>26 november 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/het-model-dat-niet-convergeert'>Het model dat niet convergeert</a><time>28 oktober 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/afhakers'>Afhakers</a><time>3 september 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/geen-college-wel-collegegeld'>Geen college, wel collegegeld</a><time>13 mei 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/het-ongemakkelijke-tabblad'>Het ongemakkelijke tabblad</a><time>28 maart 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/een-stad-een-intro'>&#201;&#233;n stad, &#233;&#233;n intro</a><time>19 februari 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/vijf-fases-van-paniek-en-hoe-alles-toch-goedkwam'>Vijf fases van paniek (en hoe alles toch goedkwam)</a><time>22 januari 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/studenten-worden-slimmer-met-ai'>Studenten worden slimmer met AI</a><time>27 november 2024</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/tussen-flyers-en-studiepunten'>Tussen flyers en studiepunten</a><time>30 oktober 2024</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/studentenleven-gaat-verloren-in-flats-zonder-ziel'>Studentenleven gaat verloren in flats zonder ziel</a><time>2 oktober 2024</time></li></ul></section><section id='cursor' hidden><ul><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/het-sterretje-op-de-poster'>Het sterretje op de poster</a><time>26 mei 2026</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/expeditie-roermond'>Expeditie Roermond</a><time>14 april 2026</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/werken-tussen-de-colleges-door'>Werken tussen de colleges door</a><time>21 januari 2026</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/als-eindhoven-aangaat'>Als Eindhoven aangaat</a><time>26 november 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/het-model-dat-niet-convergeert'>Het model dat niet convergeert</a><time>28 oktober 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/afhakers'>Afhakers</a><time>3 september 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/geen-college-wel-collegegeld'>Geen college, wel collegegeld</a><time>13 mei 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/het-ongemakkelijke-tabblad'>Het ongemakkelijke tabblad</a><time>28 maart 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/een-stad-een-intro'>&#201;&#233;n stad, &#233;&#233;n intro</a><time>19 februari 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/vijf-fases-van-paniek-en-hoe-alles-toch-goedkwam'>Vijf fases van paniek (en hoe alles toch goedkwam)</a><time>22 januari 2025</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/studenten-worden-slimmer-met-ai'>Studenten worden slimmer met AI</a><time>27 november 2024</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/tussen-flyers-en-studiepunten'>Tussen flyers en studiepunten</a><time>30 oktober 2024</time></li><li><a href='https://www.cursor.tue.nl/opinie/columnisten-nieuw/wob-knaap/studentenleven-gaat-verloren-in-flats-zonder-ziel'>Studentenleven gaat verloren in flats zonder ziel</a><time>2 oktober 2024</time></li></ul></section><section id='daw' hidden><ul><li><a href='https://www.deaiworkshop.nl/blog/ai-geletterdheid-4/wie-vertelt-ons-waar-ai-naartoe-gaat-22'>Wie vertelt ons waar AI naartoe gaat?</a><time>31 augustus 2026</time></li><li><a href='https://www.deaiworkshop.nl/blog/ai-geletterdheid-4/van-typen-naar-denken-hoe-praat-jij-straks-met-ai-16'>Van typen naar denken: Hoe praat jij straks met AI?</a><time>1 juni 2026</time></li><li><a href='https://www.deaiworkshop.nl/blog/ai-geletterdheid-4/worden-we-werkloos-door-ai-de-o-ring-paradox-en-de-toekomst-van-werk-10'>Worden we werkloos door AI? De O-ring paradox en de toekomst van werk</a><time>23 maart 2026</time></li><li><a href='https://www.deaiworkshop.nl/blog/ai-geletterdheid-4/stappenplan-naar-ai-geletterdheid-1'>AI-geletterdheid: verplichting voor organisaties en de AI Act</a><time>29 december 2025</time></li></ul></section><section id='bio' hidden><p>Ik ben geïnteresseerd in NLP, taal en hoe mensen technologie gebruiken. Ik werk bij De AI Workshop, waar ik ook columns voor schrijf. Voor universiteitskrant Cursor schrijf ik op persoonlijke titel.</p></section><section id='personal' hidden><p>Er zijn nog geen persoonlijke stukken.</p></section><section id='appie-sniper' data-parent='projecten' hidden><a class='back' href='#projecten'>← projecten</a><p class='name'>Appie Sniper</p><p>Time series data fascineert me. Voor dit project volgde ik hoe het Laatste Kans-aanbod bij Albert Heijn door de tijd verandert.</p><p>Met Python en Requests vraag ik het Laatste Kans-aanbod per winkel op. Pandas zet de API-antwoorden om naar productgegevens; elke meting krijgt een tijdstempel en gaat naar een CSV-bestand.</p><p>GitHub Actions start het script iedere dertig minuten. De werkelijke meetmomenten verschillen. Voor de Woenselse Markt in Eindhoven bevat de dataset van 4 tot en met 25 februari 2026 315 momentopnames, 72.836 waarnemingen en 1.324 productnamen.</p><p>Met Flask, Jinja, HTML en CSS maakte ik een dashboard om winkels, aanbiedingen en mogelijke combinaties met Bonusacties te bekijken. Trefwoordregels koppelen verspakketten aan aanvullende aanbiedingen. Voor de historische data bouwde ik een apart dashboard met Streamlit en Altair.</p></section><section id='thematic-structures-of-deception' data-parent='projecten' hidden><a class='back' href='#projecten'>← projecten</a><p class='name'>Thematic Structures of Deception</p><p>Wat vertelt de inhoud van een leugen over de reden om te liegen? In mijn bacheloronderzoek Data Science aan de TU/e onderzocht ik hoe motivatie samenhangt met de thema’s in leugens.</p><p>Met een BERTopic-pipeline analyseerde ik 3.256 leugens uit 657 verhalen. Transformer-embeddings, UMAP en HDBSCAN vormen de basis voor het clusteren van semantisch verwante teksten. Met Optuna optimaliseerde ik de modellen op samenhang en diversiteit van de topics.</p><p>Vervolgens koppelde ik de gevonden thema’s aan een bestaande inhoudelijke taxonomie. Zo vergeleek ik leugens waarmee iemand iets wil bereiken met leugens waarmee iemand een negatieve uitkomst probeert te vermijden.</p></section><section id='projecten' hidden><ul><li><a href='#appie-sniper'>Appie Sniper</a><p>Een Python-script verzamelt het Laatste Kans-aanbod bij Albert Heijn. Een dashboard laat zien welke producten verschijnen en terugkeren.</p></li><li><a href='#thematic-structures-of-deception'>Thematic Structures of Deception</a><p>Bacheloronderzoek naar thematische patronen in leugens, met BERTopic, UMAP, HDBSCAN en Optuna.</p></li></ul></section></main><script>\nfunction showSection(){\n const sections=[...document.querySelectorAll('main section')];\n const current=sections.find(section=>'#'+section.id===location.hash)||document.getElementById('all');\n for(const section of sections)section.hidden=section!==current;\n for(const link of document.querySelectorAll('nav a')){\n if(link.hash==='#'+(current.dataset.parent||current.id))link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');\n }\n}\nwindow.addEventListener('hashchange',showSection);\nshowSection();\n</script></html>\r\n\r\n\r\n\r\n\r\n\r\n\r\n\r\n";
const visibleArticles = articles.filter(article => article.slug !== "de-incognito-knop-de-geheime-superpower-van-llms");
function articleRows(items) {
  return items.map(article => {
    const url = article.status === "external" ? article.sourceUrl : href("/artikelen/" + article.slug + "/");
    return `<li><a href="${escapeHtml(url)}">${escapeHtml(article.title)}</a><time>${escapeHtml(article.date)}</time></li>`;
  }).join("");
}
function replaceSection(html, id, body) {
  const pattern = new RegExp("<section id=['\\x22]" + id + "['\\x22][^>]*>[\\s\\S]*?</section>");
  return html.replace(pattern, `<section id="${id}" hidden>${body}</section>`);
}
let newHome = template
  .replace("<style>", `${favicon}${umamiScript}<style>`)
  .replace("__PORTRAIT__", href("/images/profielfoto-tijdelijk.png"));
newHome = replaceSection(newHome, "all", `<ul>${articleRows(visibleArticles)}</ul>`);
newHome = replaceSection(newHome, "cursor", `<ul>${articleRows(visibleArticles.filter(article => article.source === "Cursor"))}</ul>`);
newHome = replaceSection(newHome, "daw", `<ul>${articleRows(visibleArticles.filter(article => article.source === "De AI Workshop"))}</ul>`);
const ownArticles = visibleArticles.filter(article => article.source === "Eigen site");
newHome = replaceSection(newHome, "personal", ownArticles.length ? `<ul>${articleRows(ownArticles)}</ul>` : "<p>Er zijn nog geen persoonlijke stukken.</p>");
await writeFile(path.join(outputRoot, "index.html"), newHome);

const cleanSupermarket = text => String(text)
  .replace(/Laatste Kans-aanbod bij Albert Heijn/gi, "afgeprijsde producten bij een supermarkt")
  .replace(/Laatste Kans-aanbod/gi, "aanbod van afgeprijsde producten")
  .replace(/Woenselse Markt in Eindhoven/gi, "een supermarkt")
  .replace(/Bonusacties/gi, "andere aanbiedingen");
const supermarket = `<a class="back" href="#projecten">← projecten</a>
<p class="name">${escapeHtml(study.title)}</p>
<p>Voor dit project verzamelde en analyseerde ik gegevens over afgeprijsde producten in een supermarkt.</p>
<h2>${escapeHtml(study.buildTitle)}</h2>
${study.build.map(text => `<p>${escapeHtml(cleanSupermarket(text))}</p>`).join("")}
${study.figures.map(figure => `<h2>${escapeHtml(figure.title)}</h2><p>${escapeHtml(figure.text)}</p><img class="project-figure" src="${href("/assets/grafieken/" + figure.image + ".svg")}" alt="${escapeHtml(figure.alt)}">`).join("")}
<h2>Over de analyse</h2><p>${escapeHtml(study.method)}</p>
`;
const research = `<a class="back" href="#projecten">← projecten</a>
<p class="name">${escapeHtml(bep.title)}</p>
<p>${escapeHtml(bep.intro)}</p>
${bep.paragraphs.map(text => `<p>${escapeHtml(text)}</p>`).join("")}
<p><a href="${href(bep.pdf)}">Lees de volledige scriptie (pdf) ↗</a></p>
<p><a href="${escapeHtml(bep.codeUrl)}">Bekijk de code ↗</a></p>
`;
newHome = replaceSection(newHome, "appie-sniper", supermarket);
newHome = replaceSection(newHome, "thematic-structures-of-deception", research);
newHome = replaceSection(newHome, "projecten", `<ul>
<li><a href="#appie-sniper">Supermarktaanbod</a><p>Ik verzamelde gegevens over afgeprijsde producten en onderzocht hoe het aanbod per dag veranderde.</p></li>
<li><a href="#thematic-structures-of-deception">${escapeHtml(bep.title)}</a><p>${escapeHtml(projects[1].description)}</p></li>
</ul>`);
newHome = newHome.replace("</style>", ".project-figure{display:block;width:100%;height:auto;margin:1.5rem 0}.project-tags{font:13px/1.6 system-ui;color:#607958}section h2{font:20px/1.3 Constantia,serif;margin:2rem 0 .4rem}</style>");
await mkdir(path.join(outputRoot, "assets/grafieken"), { recursive: true });
for (const figure of study.figures) {
  let svg = await readFile(path.join(projectRoot, "public/images/appie", figure.image + ".svg"), "utf8");
  svg = cleanSupermarket(svg).replace(/Albert Heijn/gi, "supermarkt").replace(/Laatste Kans/gi, "afgeprijsde producten").replace(/Woenselse Markt/gi, "supermarkt").replace(/Appie Sniper/gi, "Supermarktaanbod").replace(/Alle productnamen beginnen met AH\./gi, "").replace(/\bAH\b\s*/g, "");
  await writeFile(path.join(outputRoot, "assets/grafieken", figure.image + ".svg"), svg);
}
await writeFile(path.join(outputRoot, "index.html"), newHome);
await writeRoute("/projecten", newHome);
await writeRoute("/projecten/appie-sniper", newHome.replace('<script>', '<script>if (!location.hash) location.replace("' + href("/") + '#appie-sniper");'));
await writeRoute("/projecten/thematic-structures-of-deception", newHome.replace('<script>', '<script>if (!location.hash) location.replace("' + href("/") + '#thematic-structures-of-deception");'));

// Personal essays share the typography and palette of the home page.
function personalBlock(block) {
  if (block === "* * *") {
    return '<div class="break" role="separator"><span aria-hidden="true">* * *</span></div>';
  }
  if (block.startsWith("![")) {
    const figures = block.split("\n").map(line => {
      const match = /^!\[([^\]]+)\]\((\/images\/[a-z0-9/-]+\.(?:png|webp|jpg))\)$/.exec(line);
      if (!match) throw new Error("Ongeldige afbeelding: " + line);
      const caption = escapeHtml(match[1]);
      const alt = escapeHtml(match[1].split(":")[0]);
      return `<figure><button type="button" aria-label="Vergroot ${alt}"><img width="295" height="639" src="${href(match[2])}" alt="${alt}"></button><figcaption>${caption}</figcaption></figure>`;
    });
    return `<div class="shots" role="group" aria-label="Afbeeldingen">${figures.join("")}</div>`;
  }
  return markdown(block);
}

// A 1200 × 627 preview.png beside the article images is only used when sharing.
function articlePreview(article) {
  const imagePath = `/images/${article.slug}/preview.png`;
  if (!existsSync(path.join(outputRoot, imagePath))) return "";

  const absoluteUrl = (route) => escapeHtml(new URL(href(route), "https://wobknaap.github.io").href);
  const image = absoluteUrl(imagePath);
  const alt = escapeHtml(`${article.title} · Wob Knaap`);
  return `<meta property="og:type" content="article">
<meta property="og:locale" content="nl_NL">
<meta property="og:site_name" content="Wob Knaap">
<meta property="og:url" content="${absoluteUrl(`/artikelen/${article.slug}/`)}">
<meta property="og:title" content="${escapeHtml(article.title)}">
<meta property="og:description" content="${escapeHtml(article.excerpt)}">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="627">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="${alt}">`;
}

function personalPage(article) {
  const articleBody = article.body.replace(
    "Gebruikers van die functie luisteren volgens Spotify bijna tien procent meer. Meer zeggenschap jaagt mensen dus niet per se weg. ([Spotify Engineering](https://engineering.atspotify.com/2023/10/exclude-from-your-taste-profile)).",
    "Gebruikers van die functie luisteren volgens [Spotify](https://engineering.atspotify.com/2023/10/exclude-from-your-taste-profile) bijna tien procent meer. Meer zeggenschap jaagt mensen dus niet per se weg.",
  );
  const [body, sources] = articleBody.split("\n\n## Bronnen\n\n");
  const back = `<a class="back" href="${href("/#personal")}">← personal</a>`;
  const baseStyle = template.split("<style>")[1].split("</style>")[0];
  return `<!doctype html>
<html lang="nl"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(article.title)} · Wob Knaap</title>
<meta name="description" content="${escapeHtml(article.excerpt)}">
${articlePreview(article)}
<style>${baseStyle}</style>
${favicon}
<link rel="stylesheet" href="${href("/assets/personal.css")}">
${umamiScript}
</head>
<body class="reading" id="top"><main><article>
<div class="byline"><a class="author" href="${href("/#all")}"><img src="${href("/images/profielfoto-tijdelijk.png")}" alt="">Wob Knaap</a>${back}</div>
<h1>${escapeHtml(article.title)}</h1><time>${escapeHtml(article.date)}</time>
${body.trim().split(/\n{2,}/).map(personalBlock).join("\n")}
${sources ? '<div class="refs"><h2>Bronnen</h2>' + markdown(sources) + '</div>' : ''}
<footer>${back}<a class="back" href="#top">Naar boven ↑</a></footer>
</article></main>
<dialog aria-label="Vergrote afbeelding"><button><img alt="">Sluiten ×</button></dialog>
<script>
const box = document.querySelector("dialog");
for (const button of document.querySelectorAll("figure button")) {
  button.onclick = () => {
    const img = button.querySelector("img");
    box.querySelector("img").src = img.src;
    box.querySelector("img").alt = img.alt;
    box.showModal();
  };
}
box.onclick = () => box.close();
</script>
</body></html>`;
}

await cp(path.join(projectRoot, "app/personal.css"), path.join(outputRoot, "assets/personal.css"));
for (const article of ownArticles.filter(item => item.status === "published")) {
  await writeRoute("/artikelen/" + article.slug, personalPage(article));
}
