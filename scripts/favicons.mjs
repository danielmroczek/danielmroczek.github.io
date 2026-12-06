import fs from "node:fs/promises";
import path from "node:path";
import {
  rootDir,
  defaultTmpDir,
  downloadFavicons,
  extractFaviconDataFromFiles,
  resolveStrokeNormalization,
  buildSkipNormalizationSet,
} from "./lib/favicon.mjs";

const projectsPath = path.join(rootDir, "projects.json");
const configPath = path.join(rootDir, "config.json");
const tmpDir = defaultTmpDir;

/**
 * CLI wrapper around the shared favicon logic.
 * Reads projects.json, downloads favicons to tmp/ and/or extracts
 * gradient + icon data back into projects.json.
 *
 * Flags:
 *   --download-only  download favicons to tmp/ without extracting
 *   --extract-only   extract data from existing SVGs in tmp/ without downloading
 * Without flags, does both (download then extract).
 */
async function main() {
  const args = process.argv.slice(2);
  const downloadOnly = args.includes("--download-only");
  const extractOnly = args.includes("--extract-only");

  console.log("Reading projects.json...");
  const rawProjects = await fs.readFile(projectsPath, "utf8");
  const projects = JSON.parse(rawProjects);

  // ADR 0006: the CLI honors the same strokeNormalization block as the full
  // generator, so `--extract-only` can't silently fall back to defaults.
  let config = {};
  try {
    config = JSON.parse(await fs.readFile(configPath, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    console.warn("No config.json found — using stroke normalization defaults.");
  }

  if (!extractOnly) {
    console.log("\nDownloading favicons...");
    await downloadFavicons(projects, { tmpDir });
  }

  if (!downloadOnly) {
    console.log("\nExtracting favicon data...");
    await extractFaviconDataFromFiles(projects, {
      tmpDir,
      strokeNormalization: resolveStrokeNormalization(config),
      skipNormalization: buildSkipNormalizationSet(config.overrides),
    });

    // Remove old image/imageAlt fields
    for (const project of projects) {
      delete project.image;
      delete project.imageAlt;
    }

    // Write updated projects.json
    await fs.writeFile(
      projectsPath,
      JSON.stringify(projects, null, 2) + "\n",
      "utf8"
    );
    console.log("\nUpdated projects.json");
  }

  console.log("\nDone!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
