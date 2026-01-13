import fs from "fs";
import path from "path";
import { load } from "cheerio";

function normalize(text) {
  return (text || "").replace(/\s+/g, " ").trim().toLowerCase();
}

function removeSectionTitleDivs($) {
  const toRemove = $("div.section-title");
  const count = toRemove.length;
  toRemove.remove();
  console.log(`Removed section-title divs: ${count}`);
}

function removeConsecutiveDuplicateH3($) {
  let removed = 0;
  // After removing section-title divs, remove any H3 that is the same as the previous H3
  $("h3").each((i, el) => {
    const $el = $(el);
    const currentText = normalize($el.text());

    // Check immediate previous element sibling
    const prevEl = $el.prev();
    if (
      prevEl &&
      prevEl.length &&
      prevEl[0].tagName &&
      prevEl[0].tagName.toLowerCase() === "h3"
    ) {
      const prevText = normalize($(prevEl).text());
      if (prevText === currentText) {
        $el.remove();
        removed++;
        return; // continue
      }
    }

    // Fallback: nearest previous h3 ignoring non-h3 in between (safer dedup)
    const prev = $el.prevAll("h3").first();
    if (prev && prev.length) {
      const prevText = normalize($(prev).text());
      if (prevText === currentText) {
        $el.remove();
        removed++;
      }
    }
  });
  console.log(`Removed duplicate h3 titles: ${removed}`);
}

function main() {
  const htmlPath = path.resolve("output", "content.html");

  if (!fs.existsSync(htmlPath)) {
    console.error("File not found:", htmlPath);
    process.exit(1);
  }

  const html = fs.readFileSync(htmlPath, "utf8");
  const $ = load(html, { decodeEntities: true });

  removeSectionTitleDivs($);
  removeConsecutiveDuplicateH3($);

  const updated = $.html();
  fs.writeFileSync(htmlPath, updated, "utf8");
  console.log("Cleaned HTML written to", htmlPath);
}

main();
