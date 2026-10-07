import type { Article } from "../content";
import { ArticleTitle } from "./article-title";

export function ArticleList({ items, compact = false }: { items: Article[]; compact?: boolean }) {
  return (
    <div className={`article-list ${compact ? "compact" : ""}`}>
      {items.map((article, index) => {
        const external = article.status === "external";
        const href = external ? article.sourceUrl : `/artikelen/${article.slug}`;
        const linkProps = external ? { target: "_blank", rel: "noreferrer" } : {};

        return (
          <article className="article-row" key={article.slug}>
            <span className="article-number">{String(index + 1).padStart(2, "0")}</span>
            <div className="article-copy">
              <div className="article-meta">
                <span>{article.type}{article.source !== "Eigen site" ? ` · Geschreven voor ${article.source}` : ""}</span>
                <time>{article.date}</time>
                {external && <span className="external-notice">Lees op {article.source} ↗<br />Opent in een nieuw tabblad</span>}
                <div className="article-tags" aria-label="Onderwerpen">
                  {article.tags.map((tag) => <span className="article-tag" key={tag}>{tag}</span>)}
                </div>
              </div>
              <h2><a href={href} {...linkProps}><ArticleTitle article={article} /></a></h2>
              {!compact && <p>{article.excerpt}</p>}
            </div>
            <a className="article-link" href={href} aria-label={`Lees ${article.title}`} {...linkProps}>
              {external ? "Bron ↗" : "Lees ↗"}
            </a>
          </article>
        );
      })}
    </div>
  );
}
