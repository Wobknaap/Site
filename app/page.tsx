import { SiteFooter, SiteHeader } from "./components/site-chrome";
import { ArticleList } from "./components/article-list";
import { featuredArticles } from "./content";

export default function Home() {
  return <main id="top"><SiteHeader active="start" />
<section className="personal-intro page-wrap" aria-labelledby="intro-title">
  <div className="personal-copy">
    <p className="eyebrow">Data, AI en de wereld daaromheen</p>
    <h1 id="intro-title">Hoi, ik ben Wob.</h1>
    <p className="personal-lead">Ik schrijf, bouw en onderzoek om beter te begrijpen hoe technologie ons leven verandert.</p>
    <p>Ik studeer Data Science aan de TU/e en Tilburg University. Bij De AI Workshop maak ik AI praktisch voor organisaties; voor Cursor schrijf ik over het studentenleven, onderwijs en de wereld daarbuiten.</p>
    <p>Hier komen die interesses samen: in artikelen, eigen projecten en onderzoek. Van taalmodellen tot de aanbiedingen bij de supermarkt.</p>
    <a className="underlined-link" href="/over/">Meer over mij en mijn ervaring →</a>
  </div>
  <figure className="personal-portrait"><img src="/images/wob-knaap.jpg" alt="Portret van Wob Knaap" width="600" height="750" /><figcaption>Wob Knaap · Eindhoven</figcaption></figure>
</section>
<section className="selected-work page-wrap" aria-labelledby="work-title">
  <div className="personal-section-heading"><div><p className="eyebrow">Van nieuwsgierigheid naar een project</p><h2 id="work-title">Wat ik maak en onderzoek</h2></div><a className="underlined-link" href="/projecten/">Alle projecten →</a></div>
  <div className="selected-grid">
    <article className="selected-card"><a className="work-image" href="/projecten/appie-sniper/" aria-label="Bekijk Appie Sniper"><img src="/images/appie/dashboard.webp" alt="Het Appie Sniper-dashboard met aanbiedingen van Albert Heijn" loading="lazy" /></a><p className="eyebrow">Persoonlijk project · Data &amp; web</p><h3><a href="/projecten/appie-sniper/">Appie Sniper</a></h3><p>Wanneer vind je de beste supermarktkoopjes? Ik bouwde een datapipeline en dashboard om patronen in het Laatste Kans-aanbod van Albert Heijn zichtbaar te maken.</p><a className="underlined-link" href="/projecten/appie-sniper/">Bekijk het project →</a></article>
    <article className="selected-card"><a className="work-image research-image" href="/projecten/thematic-structures-of-deception/" aria-label="Bekijk mijn onderzoek naar taal en misleiding"><img src="/images/project-titles/thematic-structures-of-deception.webp" alt="Thematic Structures of Deception" loading="lazy" /></a><p className="eyebrow">Bacheloronderzoek · Taal &amp; AI</p><h3><a href="/projecten/thematic-structures-of-deception/">Wat taal over leugens vertelt</a></h3><p>Voor mijn bacheloronderzoek gebruikte ik NLP en topic modeling om te onderzoeken hoe de context van een leugen samenhangt met de onderwerpen waarover mensen schrijven.</p><a className="underlined-link" href="/projecten/thematic-structures-of-deception/">Bekijk het onderzoek →</a></article>
  </div>
</section><section className="home-writing page-wrap" aria-labelledby="writing-title"><div className="personal-section-heading"><div><p className="eyebrow">Ideeën op papier</p><h2 id="writing-title">Wat ik schrijf</h2></div><a className="underlined-link" href="/artikelen/">Alle artikelen →</a></div><p className="section-description">Ik schrijf over AI voor De AI Workshop en columns voor Cursor. Bij elk stuk staat waar je het kunt lezen.</p><ArticleList items={featuredArticles.slice(0, 2)} /></section>
<SiteFooter /></main>;
}
