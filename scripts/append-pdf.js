import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument } from "pdf-lib";

async function loadPdf(filePath, label) {
  let fileBytes;

  try {
    fileBytes = await fs.readFile(filePath);
  } catch (error) {
    throw new Error(
      `Could not read ${label} PDF "${filePath}": ${error.message}`,
      { cause: error },
    );
  }

  try {
    return await PDFDocument.load(fileBytes);
  } catch (error) {
    throw new Error(
      `Could not load ${label} PDF "${filePath}": ${error.message}`,
      { cause: error },
    );
  }
}

export async function appendPdfPages(originalPath, additionalPath, outputPath) {
  for (const [label, filePath] of [
    ["original", originalPath],
    ["additional", additionalPath],
    ["output", outputPath],
  ]) {
    if (typeof filePath !== "string" || filePath.trim() === "") {
      throw new Error(`The ${label} PDF path must be a non-empty string.`);
    }
  }

  const resolvedOutputPath = path.resolve(outputPath);
  const comparisonPath = (filePath) => {
    const resolvedPath = path.resolve(filePath);
    return process.platform === "win32"
      ? resolvedPath.toLowerCase()
      : resolvedPath;
  };

  if (
    comparisonPath(resolvedOutputPath) === comparisonPath(originalPath) ||
    comparisonPath(resolvedOutputPath) === comparisonPath(additionalPath)
  ) {
    throw new Error("The output path must be different from both input paths.");
  }

  const originalPdf = await loadPdf(originalPath, "original");
  const additionalPdf = await loadPdf(additionalPath, "additional");
  const copiedPages = await originalPdf.copyPages(
    additionalPdf,
    additionalPdf.getPageIndices(),
  );

  for (const [index, page] of copiedPages.entries()) {
    originalPdf.insertPage(index, page);
  }

  const outputBytes = await originalPdf.save();

  try {
    await fs.writeFile(resolvedOutputPath, outputBytes, { flag: "wx" });
  } catch (error) {
    throw new Error(
      `Could not write output PDF "${resolvedOutputPath}": ${error.message}`,
      { cause: error },
    );
  }

  return resolvedOutputPath;
}

async function main() {
  const [, , originalPath, additionalPath, outputPath, ...extraArgs] =
    process.argv;

  if (!originalPath || !additionalPath || !outputPath || extraArgs.length > 0) {
    console.error(
      "Usage: node append-pdf.js <original.pdf> <additional.pdf> <output.pdf>",
    );
    process.exitCode = 1;
    return;
  }

  const savedPath = await appendPdfPages(
    originalPath,
    additionalPath,
    outputPath,
  );
  console.log(`Appended PDF saved to ${savedPath}`);
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
