/**
 * The project list shown in the Projects window's sidebar.
 *
 * Each project is a markdown page in src/pages/projects/. Its frontmatter
 * `category` picks the sidebar group and `summary` is the short line under
 * the name. The glob is lazy because the project pages' own layout uses this
 * list too; loading the modules eagerly would create an import cycle.
 */

export type Project = {
  slug: string;
  url: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  tags: string[];
  pubDate: string;
  image?: { url: string; alt: string };
};

export type ProjectGroup = { category: string; projects: Project[] };

/** Sidebar group order; any other category is listed after these. */
const CATEGORY_ORDER = ["Apps", "Tools"];

const pages = import.meta.glob<{ frontmatter: Record<string, any> }>("./pages/projects/*.md");

export async function getProjects(): Promise<Project[]> {
  const projects = await Promise.all(
    Object.entries(pages).map(async ([path, load]) => {
      const { frontmatter: fm } = await load();
      const slug = path.split("/").pop()!.replace(/\.md$/, "");
      return {
        slug,
        url: `/projects/${slug}`,
        title: fm.title,
        summary: fm.summary ?? fm.description ?? "",
        description: fm.description ?? "",
        category: fm.category ?? "Other",
        tags: fm.tags ?? [],
        pubDate: fm.pubDate ?? "",
        image: fm.image,
      } satisfies Project;
    }),
  );
  // Newest first within each group.
  return projects.sort((a, b) => new Date(b.pubDate).valueOf() - new Date(a.pubDate).valueOf());
}

export async function getProjectGroups(): Promise<ProjectGroup[]> {
  const projects = await getProjects();
  const categories = [...new Set(projects.map((p) => p.category))].sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a);
    const ib = CATEGORY_ORDER.indexOf(b);
    return (ia === -1 ? Infinity : ia) - (ib === -1 ? Infinity : ib) || a.localeCompare(b);
  });
  return categories.map((category) => ({
    category,
    projects: projects.filter((p) => p.category === category),
  }));
}
