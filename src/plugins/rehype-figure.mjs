/**
 * Turn Markdown images that have a title into captioned figures:
 *
 *   ![Alt text for screen readers](image.webp "Caption shown under the image")
 *
 * becomes
 *
 *   <figure><img alt="Alt text…" src="image.webp"><figcaption>Caption…</figcaption></figure>
 *
 * Only an image that sits alone in its paragraph is converted; images
 * without a title are left as they are.
 */
export default function rehypeFigure() {
  return (tree) => walk(tree);
}

function walk(node) {
  if (!node.children) return;
  node.children = node.children.map((child) => {
    const figure = toFigure(child);
    if (figure) return figure;
    walk(child);
    return child;
  });
}

function toFigure(node) {
  if (node.type !== "element" || node.tagName !== "p") return null;
  const content = node.children.filter((c) => !(c.type === "text" && !c.value.trim()));
  const [img] = content;
  if (content.length !== 1 || img.type !== "element" || img.tagName !== "img") return null;
  const caption = img.properties?.title;
  if (!caption) return null;

  const { title, ...properties } = img.properties;
  return {
    type: "element",
    tagName: "figure",
    properties: {},
    children: [
      { ...img, properties },
      { type: "element", tagName: "figcaption", properties: {}, children: [{ type: "text", value: String(caption) }] },
    ],
  };
}
