(function () {
  "use strict";

  const browser = document.getElementById("asset-browser");
  const treeElement = document.getElementById("folder-tree");
  const listBody = document.getElementById("file-list-body");
  const titleElement = document.getElementById("folder-title");
  const descriptionElement = document.getElementById("folder-description");
  const statusElement = document.getElementById("explorer-status");
  const breadcrumbElement = document.getElementById("breadcrumbs");
  const searchInput = document.getElementById("asset-search");
  const upButton = document.getElementById("up-button");
  const backButton = document.getElementById("back-button");
  const forwardButton = document.getElementById("forward-button");
  const retryButton = document.getElementById("retry-button");
  const selectionMode = new URLSearchParams(window.location.search).get("select") === "image";
  const actionHeading = document.getElementById("asset-action-heading");
  if (selectionMode) {
    document.body.classList.add("is-asset-picker");
    actionHeading.hidden = false;
  }

  const iconRoot = new URL("/root/.internal/icons/ui/", document.baseURI);
  const folderIconFiles = {
    generic: "folder.svg",
    home: "folder-house.svg",
    document: "folder-document.svg",
    image: "folder-picture.svg",
    music: "folder-music.svg",
    video: "folder-video.svg",
  };
  const extensionIcons = {
    ".7z": "file-zip.svg", ".bz2": "file-zip.svg", ".gz": "file-zip.svg",
    ".rar": "file-zip.svg", ".tar": "file-zip.svg", ".zip": "file-zip.svg",
    ".ai": "file-illustrator.svg", ".eps": "file-illustrator.svg",
    ".indd": "file-indesign.svg", ".idml": "file-indesign.svg",
    ".log": "file-note.svg", ".yaml": "file-note.svg", ".yml": "file-note.svg",
    ".pdf": "file-pdf.svg", ".psd": "file-photoshop.svg",
    ".prproj": "file-premiere.svg", ".aep": "file-premiere.svg",
    ".doc": "file-word.svg", ".docx": "file-word.svg", ".odt": "file-word.svg",
    ".xls": "file-excel.svg", ".xlsx": "file-excel.svg", ".ods": "file-excel.svg",
    ".ppt": "file-powerpoint.svg", ".pptx": "file-powerpoint.svg", ".odp": "file-powerpoint.svg",
    ".ttf": "file-font.svg", ".otf": "file-font.svg", ".woff": "file-font.svg", ".woff2": "file-font.svg",
    ".exe": "file-exe.svg", ".msi": "file-exe.svg", ".bat": "file-exe.svg",
    ".mp3": "file-sound.svg", ".ogg": "file-sound.svg", ".wav": "file-sound.svg", ".flac": "file-sound.svg", ".m4a": "file-sound.svg",
    ".mp4": "file-video.svg", ".mov": "file-video.svg", ".webm": "file-video.svg", ".mkv": "file-video.svg", ".avi": "file-video.svg",
    ".jpg": "file-picture.svg", ".jpeg": "file-picture.svg", ".png": "file-picture.svg", ".gif": "file-picture.svg", ".webp": "file-picture.svg", ".avif": "file-picture.svg", ".svg": "file-picture.svg",
    ".html": "file-code.svg", ".htm": "file-code.svg", ".css": "file-code.svg", ".js": "file-code.svg", ".mjs": "file-code.svg", ".cjs": "file-code.svg", ".ts": "file-code.svg", ".json": "file-code.svg", ".xml": "file-code.svg", ".py": "file-code.svg", ".java": "file-code.svg", ".c": "file-code.svg", ".h": "file-code.svg", ".cpp": "file-code.svg", ".rs": "file-code.svg",
    ".txt": "file-text.svg", ".md": "file-text.svg", ".csv": "file-text.svg",
    ".url": "file-link.svg", ".webloc": "file-link.svg",
  };

  const imageExtensions = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif", ".svg"]);
  const audioExtensions = new Set([".mp3", ".ogg", ".wav", ".flac", ".m4a"]);
  const videoExtensions = new Set([".mp4", ".mov", ".webm", ".mkv", ".avi"]);
  const documentExtensions = new Set([".pdf", ".doc", ".docx", ".odt", ".xls", ".xlsx", ".ods", ".ppt", ".pptx", ".odp", ".txt", ".md", ".csv"]);
  const extensionCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

  let rootNode = null;
  let currentPath = "";
  let visibleEntries = [];
  let pathHistory = [""];
  let historyIndex = 0;
  let expandedPaths = new Set([""]);

  function assetIcon(fileName) {
    const extension = getExtension(fileName);
    return extensionIcons[extension] || "file-empty.svg";
  }

  function getExtension(fileName) {
    const dotIndex = fileName.lastIndexOf(".");
    return dotIndex > 0 ? fileName.slice(dotIndex).toLowerCase() : "";
  }

  function iconUrl(iconFile) {
    return new URL(iconFile, iconRoot).href;
  }

  function safePath(rawPath) {
    if (typeof rawPath !== "string") return "";
    const normalized = rawPath.replace(/\\/g, "/");
    const parts = normalized.split("/");
    if (!normalized || normalized.startsWith("/") || parts.some((part) => !part || part === "." || part === "..")) return "";
    return parts.join("/");
  }

  function buildTree(entries) {
    const root = { name: "root", path: "", type: "directory", children: new Map() };

    function ensureDirectory(parent, name, path) {
      let node = parent.children.get(name);
      if (!node) {
        node = { name, path, type: "directory", children: new Map() };
        parent.children.set(name, node);
      }
      return node;
    }

    entries.forEach((entry) => {
      const path = safePath(entry.path);
      if (!path) return;

      const parts = path.split("/");
      let parent = root;
      let parentPath = "";
      parts.forEach((part, index) => {
        parentPath = parentPath ? parentPath + "/" + part : part;
        const isFile = index === parts.length - 1 && entry.type === "file";
        if (isFile) {
          parent.children.set(part, {
            name: part,
            path: parentPath,
            type: "file",
            size: Number.isFinite(Number(entry.size)) ? Number(entry.size) : 0,
            children: null,
          });
        } else {
          parent = ensureDirectory(parent, part, parentPath);
        }
      });
    });

    return root;
  }

  function sortedChildren(node) {
    return Array.from(node.children.values()).sort((a, b) => {
      if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
      return extensionCollator.compare(a.name, b.name);
    });
  }

  function findNode(path) {
    if (!path) return rootNode;
    return path.split("/").reduce((parent, part) => {
      return parent && parent.children ? parent.children.get(part) : null;
    }, rootNode);
  }

  function getFolderIcon(node) {
    if (!node.path) return folderIconFiles.home;
    const types = new Set();

    function collect(current) {
      current.children.forEach((child) => {
        if (child.type === "directory") {
          collect(child);
        } else {
          const extension = getExtension(child.name);
          if (imageExtensions.has(extension)) types.add("image");
          if (audioExtensions.has(extension)) types.add("music");
          if (videoExtensions.has(extension)) types.add("video");
          if (documentExtensions.has(extension)) types.add("document");
        }
      });
    }

    collect(node);
    if (types.has("video")) return folderIconFiles.video;
    if (types.has("music")) return folderIconFiles.music;
    if (types.has("image")) return folderIconFiles.image;
    if (types.has("document")) return folderIconFiles.document;
    return folderIconFiles.generic;
  }

  function countEntries(node) {
    let files = 0;
    let folders = 0;
    node.children.forEach((child) => {
      if (child.type === "directory") {
        folders += 1;
        const nested = countEntries(child);
        files += nested.files;
        folders += nested.folders;
      } else {
        files += 1;
      }
    });
    return { files, folders };
  }

  function setIcon(image, iconFile, alt) {
    image.src = iconUrl(iconFile);
    image.alt = alt || "";
    image.width = 20;
    image.height = 20;
    image.loading = "lazy";
    image.decoding = "async";
  }

  function renderTreeNode(node, parentList, depth) {
    const item = document.createElement("li");
    item.setAttribute("role", "treeitem");
    item.dataset.path = node.path;

    const row = document.createElement("div");
    row.className = "tree-row";
    row.dataset.path = node.path;

    const children = sortedChildren(node).filter((child) => child.type === "directory");
    const disclosure = document.createElement("button");
    disclosure.type = "button";
    disclosure.className = "tree-disclosure" + (children.length ? "" : " is-empty");
    disclosure.setAttribute("aria-label", (expandedPaths.has(node.path) ? "Collapse " : "Expand ") + node.name);
    disclosure.setAttribute("aria-expanded", expandedPaths.has(node.path) ? "true" : "false");
    disclosure.textContent = expandedPaths.has(node.path) ? "▾" : "▸";

    const label = document.createElement("button");
    label.type = "button";
    label.className = "tree-label";
    label.setAttribute("aria-label", "Open folder " + node.name);

    const icon = document.createElement("img");
    setIcon(icon, getFolderIcon(node));
    const name = document.createElement("span");
    name.textContent = node.name;
    label.append(icon, name);
    row.append(disclosure, label);
    item.appendChild(row);

    const nestedList = document.createElement("ul");
    nestedList.setAttribute("role", "group");
    nestedList.hidden = !expandedPaths.has(node.path);

    if (children.length) {
      disclosure.addEventListener("click", () => {
        if (expandedPaths.has(node.path)) expandedPaths.delete(node.path);
        else expandedPaths.add(node.path);
        renderTree();
      });
    }

    label.addEventListener("click", () => navigateTo(node.path));
    children.forEach((child) => renderTreeNode(child, nestedList, depth + 1));
    item.appendChild(nestedList);
    parentList.appendChild(item);
  }

  function renderTree() {
    treeElement.replaceChildren();
    if (rootNode) renderTreeNode(rootNode, treeElement, 0);
    treeElement.querySelectorAll(".tree-row").forEach((row) => {
      row.classList.toggle("is-active", row.dataset.path === currentPath);
    });
  }

  function updateExpandedPath(path) {
    const parts = path ? path.split("/") : [];
    let current = "";
    expandedPaths.add("");
    parts.slice(0, -1).forEach((part) => {
      current = current ? current + "/" + part : part;
      expandedPaths.add(current);
    });
  }

  function makeBreadcrumb(path, label, targetPath, isCurrent) {
    const segment = document.createElement("span");
    segment.className = "breadcrumb-segment";

    const button = document.createElement("button");
    button.className = "breadcrumb-button";
    button.type = "button";
    button.textContent = label;
    if (isCurrent) button.setAttribute("aria-current", "location");
    button.addEventListener("click", () => navigateTo(targetPath));
    segment.appendChild(button);

    if (!isCurrent) {
      const separator = document.createElement("span");
      separator.className = "breadcrumb-separator";
      separator.setAttribute("aria-hidden", "true");
      separator.textContent = "›";
      segment.appendChild(separator);
    }
    return segment;
  }

  function renderBreadcrumbs() {
    breadcrumbElement.replaceChildren();
    const segments = [{ label: "root", path: "" }];
    let path = "";
    currentPath.split("/").filter(Boolean).forEach((part) => {
      path = path ? path + "/" + part : part;
      segments.push({ label: part, path });
    });
    segments.forEach((segment, index) => {
      breadcrumbElement.appendChild(makeBreadcrumb(segment.path, segment.label, segment.path, index === segments.length - 1));
    });
  }

  function friendlyType(node) {
    if (node.type === "directory") return "File folder";
    const extension = getExtension(node.name);
    const labels = {
      ".gif": "GIF image", ".jpg": "JPEG image", ".jpeg": "JPEG image", ".png": "PNG image", ".webp": "WEBP image", ".avif": "AVIF image", ".svg": "SVG image",
      ".mp3": "MP3 audio", ".ogg": "OGG audio", ".wav": "WAV audio", ".flac": "FLAC audio", ".m4a": "M4A audio",
      ".mp4": "MP4 video", ".mov": "MOV video", ".webm": "WEBM video", ".mkv": "MKV video", ".avi": "AVI video",
      ".txt": "Text document", ".md": "Markdown document", ".pdf": "PDF document", ".json": "JSON file", ".zip": "ZIP archive",
    };
    return labels[extension] || (extension ? extension.slice(1).toUpperCase() + " file" : "File");
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    const units = ["KB", "MB", "GB", "TB"];
    let value = bytes / 1024;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit += 1;
    }
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: value < 10 ? 1 : 0 }).format(value) + " " + units[unit];
  }

  function fileUrl(path) {
    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    return new URL("./root/" + encodedPath, document.baseURI).href;
  }

  function createNameControl(node) {
    const isFolder = node.type === "directory";
    const control = isFolder ? document.createElement("button") : document.createElement("a");
    control.className = "asset-name " + (isFolder ? "is-folder" : "is-file");

    if (isFolder) {
      control.type = "button";
      control.setAttribute("aria-label", "Open folder " + node.name);
      control.addEventListener("click", () => navigateTo(node.path));
    } else {
      control.href = fileUrl(node.path);
      control.target = "_blank";
      control.rel = "noopener";
      control.setAttribute("aria-label", "Open " + node.name + " in a new tab");
    }

    const icon = document.createElement("img");
    setIcon(icon, isFolder ? getFolderIcon(node) : assetIcon(node.name));
    const name = document.createElement("span");
    name.textContent = node.name;
    control.append(icon, name);
    return control;
  }

  function collectDirectEntries(node) {
    return sortedChildren(node);
  }

  function renderFileList() {
    const folder = findNode(currentPath);
    if (!folder || folder.type !== "directory") {
      currentPath = "";
      return renderFileList();
    }

    const query = searchInput.value.trim().toLocaleLowerCase();
    let entries = collectDirectEntries(folder);
    if (query) entries = entries.filter((entry) => entry.name.toLocaleLowerCase().includes(query));
    visibleEntries = entries;
    listBody.replaceChildren();

    if (!entries.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = selectionMode ? 4 : 3;
      cell.className = "list-message";
      cell.textContent = query ? "No matching items in this folder." : "This folder is empty.";
      row.appendChild(cell);
      listBody.appendChild(row);
    } else {
      entries.forEach((entry) => {
        const row = document.createElement("tr");
        row.dataset.path = entry.path;
        const nameCell = document.createElement("td");
        nameCell.appendChild(createNameControl(entry));
        const typeCell = document.createElement("td");
        typeCell.textContent = friendlyType(entry);
        const sizeCell = document.createElement("td");
        sizeCell.className = "size-cell";
        sizeCell.textContent = entry.type === "directory" ? "—" : formatBytes(entry.size);
        row.append(nameCell, typeCell, sizeCell);
        if (selectionMode) {
          const actionCell = document.createElement("td");
          actionCell.className = "asset-action-cell";
          const extension = getExtension(entry.name);
          if (entry.type === "file" && imageExtensions.has(extension) && extension !== ".svg") {
            const choose = document.createElement("button");
            choose.type = "button";
            choose.className = "asset-choose-button";
            choose.textContent = "Choose";
            choose.setAttribute("aria-label", "Add " + entry.name + " to the post");
            choose.addEventListener("click", (event) => {
              event.stopPropagation();
              window.parent.postMessage({
                type: "azurr-asset-selected",
                path: entry.path,
                size: entry.size,
                name: entry.name,
              }, window.location.origin);
            });
            actionCell.appendChild(choose);
          } else {
            actionCell.textContent = "—";
          }
          row.appendChild(actionCell);
        }
        row.addEventListener("click", (event) => {
          if (entry.type === "file" && event.target.closest("a")) {
            row.classList.add("is-selected");
            return;
          }
          if (entry.type === "directory" && !event.target.closest("button")) navigateTo(entry.path);
        });
        listBody.appendChild(row);
      });
    }

    const counts = countEntries(folder);
    titleElement.textContent = folder.name;
    descriptionElement.textContent = counts.files + " files · " + counts.folders + " folders" + (selectionMode ? " · Choose an image to add it to the post" : "");
    const totalLabel = entries.length === 1 ? "1 item" : entries.length + " items";
    statusElement.textContent = query ? totalLabel + " matching this folder" : totalLabel;
    renderBreadcrumbs();
    renderTree();
    upButton.disabled = !currentPath;
    backButton.disabled = historyIndex === 0;
    forwardButton.disabled = historyIndex >= pathHistory.length - 1;
    document.title = (selectionMode ? "Choose an image — " : "") + folder.name + " — AzureInkArts assets";

    const address = new URL(window.location.href);
    if (currentPath) address.searchParams.set("path", currentPath);
    else address.searchParams.delete("path");
    window.history.replaceState({ assetBrowserPath: currentPath }, "", address);
  }

  function navigateTo(path, addToHistory) {
    const target = findNode(path);
    if (!target || target.type !== "directory") return;
    const shouldAdd = addToHistory !== false;
    if (shouldAdd && path !== currentPath) {
      pathHistory = pathHistory.slice(0, historyIndex + 1);
      pathHistory.push(path);
      historyIndex = pathHistory.length - 1;
    }
    currentPath = path;
    searchInput.value = "";
    updateExpandedPath(path);
    renderFileList();
  }

  function showError(message) {
    browser.setAttribute("aria-busy", "false");
    retryButton.hidden = false;
    titleElement.textContent = "Couldn’t load assets";
    descriptionElement.textContent = message;
    statusElement.textContent = "The file list could not be loaded.";
    listBody.replaceChildren();
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = selectionMode ? 4 : 3;
    cell.className = "list-message";
    cell.textContent = "Check that assets-index.json was generated and published with the site, then try again.";
    row.appendChild(cell);
    listBody.appendChild(row);
  }

  async function loadAssets() {
    browser.setAttribute("aria-busy", "true");
    retryButton.hidden = true;
    statusElement.textContent = "Loading file list…";
    const manifestUrl = new URL("./assets-index.json", document.baseURI);
    manifestUrl.searchParams.set("visit", Date.now().toString());

    try {
      const response = await fetch(manifestUrl.href, { cache: "no-store" });
      if (!response.ok) throw new Error("The asset index returned HTTP " + response.status + ".");
      const manifest = await response.json();
      if (!manifest || !Array.isArray(manifest.entries)) throw new Error("The asset index has an invalid format.");

      rootNode = buildTree(manifest.entries);
      browser.setAttribute("aria-busy", "false");
      const pathParam = new URL(window.location.href).searchParams.get("path") || "";
      const requestedPath = pathParam.replace(/\\/g, "/");
      currentPath = findNode(requestedPath) && findNode(requestedPath).type === "directory" ? requestedPath : "";
      pathHistory = [currentPath];
      historyIndex = 0;
      expandedPaths = new Set([""]);
      updateExpandedPath(currentPath);
      renderFileList();
    } catch (error) {
      showError(error instanceof Error ? error.message : "An unexpected error occurred.");
    }
  }

  searchInput.addEventListener("input", renderFileList);
  upButton.addEventListener("click", () => {
    const parts = currentPath.split("/").filter(Boolean);
    parts.pop();
    navigateTo(parts.join("/"));
  });
  backButton.addEventListener("click", () => {
    if (historyIndex > 0) {
      historyIndex -= 1;
      navigateTo(pathHistory[historyIndex], false);
    }
  });
  forwardButton.addEventListener("click", () => {
    if (historyIndex < pathHistory.length - 1) {
      historyIndex += 1;
      navigateTo(pathHistory[historyIndex], false);
    }
  });
  document.getElementById("refresh-button").addEventListener("click", loadAssets);
  retryButton.addEventListener("click", loadAssets);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) loadAssets();
  });

  loadAssets();
})();
