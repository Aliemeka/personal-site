import rss from "@astrojs/rss";
import { SITE_TITLE, SITE_DESCRIPTION } from "../config";

/**
 * The RSS feed at /rss.xml: every published blog post (drafts start with
 * "_"), plus the projects whose frontmatter sets `rss: true`, newest first.
 */
export function GET(context) {
  const posts = Object.values(import.meta.glob(["./blog/*.{md,mdx}", "!./blog/_*"], { eager: true }));
  const projects = Object.values(import.meta.glob("./projects/*.md", { eager: true })).filter(
    (page) => page.frontmatter?.rss === true,
  );

  const items = [
    ...posts.map((page) => toItem(page)),
    ...projects.map((page) => toItem(page, "Project")),
  ]
    .filter(Boolean)
    .sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());

  return rss({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    site: context.site,
    items,
    customData: "<language>en</language>",
  });
}

/** A page's frontmatter as a feed item; `kind` is added as the first category. */
function toItem({ url, frontmatter: fm }, kind) {
  if (!url || !fm?.title || !fm?.pubDate) return null;
  return {
    title: fm.title,
    description: fm.description,
    pubDate: new Date(fm.pubDate),
    link: url,
    categories: [...(kind ? [kind] : []), ...(fm.tags ?? [])],
  };
}
