// Run before publishing: node scripts/generate-assets-index.js
const fs = require("node:fs");
const path = require("node:path");

const siteRoot = path.resolve(__dirname, "..");
const assetRoot = path.join(siteRoot, "root");
const outputFile = path.join(siteRoot, "assets-index.json");

function readDirectory(directory, relativeDirectory, entries) {
  const children = fs.readdirSync(directory, { withFileTypes: true });
  children.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }));

  children.forEach((child) => {
    const relativePath = relativeDirectory ? relativeDirectory + "/" + child.name : child.name;
    const absolutePath = path.join(directory, child.name);

    if (child.isDirectory()) {
      entries.push({ path: relativePath, type: "directory" });
      readDirectory(absolutePath, relativePath, entries);
    } else if (child.isFile()) {
      const stats = fs.statSync(absolutePath);
      entries.push({ path: relativePath, type: "file", size: stats.size });
    }
  });
}

if (!fs.existsSync(assetRoot) || !fs.statSync(assetRoot).isDirectory()) {
  throw new Error("Expected the site's root/ asset directory at " + assetRoot);
}

const entries = [];
readDirectory(assetRoot, "", entries);
fs.writeFileSync(outputFile, JSON.stringify({ entries }, null, 2) + "\n", "utf8");
process.stdout.write("Wrote " + entries.length + " entries to " + path.relative(siteRoot, outputFile) + "\n");
