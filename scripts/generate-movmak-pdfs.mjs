import { chromium } from "@playwright/test";
import { access, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(scriptDirectory, "..");
const outputDirectory = path.join(projectDirectory, "docs", "pdf");

const documents = [
  {
    source: "movmak-product-guide.md",
    output: "Movmak-Product-Guide.pdf",
    label: "Product Guide",
  },
  {
    source: "movmak-investor-brief.md",
    output: "Movmak-Early-Investor-Brief.pdf",
    label: "Early-Investor Brief",
  },
  {
    source: "movmak-angel-investment-memorandum.md",
    output: "Movmak-Angel-Investment-Memorandum.pdf",
    label: "Angel Investment Memorandum",
  },
];

async function findInstalledBrowser() {
  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];

  for (const candidate of candidates) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      // Continue to the next known installation location.
    }
  }

  return undefined;
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function renderInline(value) {
  return escapeHtml(value)
    .replace(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.+?)`/g, "<code>$1</code>");
}

function isTableDivider(line) {
  return /^\|(?:\s*:?-+:?\s*\|)+$/.test(line.trim());
}

function tableCells(line) {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());
}

function renderMarkdown(markdown) {
  const lines = markdown.replaceAll("\r\n", "\n").split("\n");
  const output = [];

  for (let index = 0; index < lines.length; ) {
    const line = lines[index].trim();

    if (!line) {
      index += 1;
      continue;
    }

    if (line === "---") {
      output.push("<hr>");
      index += 1;
      continue;
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      output.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      index += 1;
      continue;
    }

    if (line.startsWith("> ")) {
      output.push(`<blockquote>${renderInline(line.slice(2))}</blockquote>`);
      index += 1;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index].trim())) {
        items.push(`<li>${renderInline(lines[index].trim().replace(/^[-*]\s+/, ""))}</li>`);
        index += 1;
      }
      output.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^\d+\.\s+/.test(lines[index].trim())) {
        items.push(`<li>${renderInline(lines[index].trim().replace(/^\d+\.\s+/, ""))}</li>`);
        index += 1;
      }
      output.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    if (
      line.startsWith("|") &&
      index + 1 < lines.length &&
      isTableDivider(lines[index + 1])
    ) {
      const headings = tableCells(line);
      index += 2;
      const rows = [];
      while (index < lines.length && lines[index].trim().startsWith("|")) {
        rows.push(tableCells(lines[index]));
        index += 1;
      }
      output.push(
        `<table><thead><tr>${headings.map((cell) => `<th>${renderInline(cell)}</th>`).join("")}</tr></thead>` +
          `<tbody>${rows
            .map(
              (row) =>
                `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join("")}</tr>`,
            )
            .join("")}</tbody></table>`,
      );
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (index < lines.length) {
      const next = lines[index].trim();
      if (
        !next ||
        /^(#{1,3})\s+/.test(next) ||
        /^[-*]\s+/.test(next) ||
        /^\d+\.\s+/.test(next) ||
        next.startsWith("> ") ||
        next.startsWith("|") ||
        next === "---"
      ) {
        break;
      }
      paragraph.push(next);
      index += 1;
    }
    output.push(`<p>${renderInline(paragraph.join(" ")).replaceAll("  ", "<br>")}</p>`);
  }

  return output.join("\n");
}

function documentHtml(markdown, label) {
  const body = renderMarkdown(markdown);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Movmak — ${label}</title>
  <style>
    @page { size: A4; margin: 18mm 16mm 18mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      color: #17211d;
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 10.5pt;
      line-height: 1.55;
    }
    body::before {
      content: "MOVMAK  /  ${label.toUpperCase()}";
      display: block;
      margin-bottom: 18mm;
      color: #176b50;
      font-size: 8.5pt;
      font-weight: 700;
      letter-spacing: 0.16em;
    }
    h1, h2, h3 { break-after: avoid; color: #123d31; }
    h1 { margin: 0 0 4mm; font-size: 28pt; line-height: 1.08; letter-spacing: -0.03em; }
    h2 {
      margin: 8mm 0 2.5mm;
      padding-top: 2mm;
      border-top: 1px solid #d8e4de;
      font-size: 17pt;
      line-height: 1.2;
    }
    h3 { margin: 5mm 0 1.5mm; font-size: 12.5pt; }
    p { margin: 0 0 3mm; orphans: 3; widows: 3; }
    ul, ol { margin: 1mm 0 4mm 5mm; padding-left: 5mm; }
    li { margin: 0 0 1.2mm; }
    strong { color: #0e4938; }
    blockquote {
      margin: 5mm 0;
      padding: 4mm 5mm;
      border-left: 4px solid #19a974;
      background: #eff8f4;
      color: #244b3f;
      font-weight: 600;
    }
    table { width: 100%; margin: 3mm 0 6mm; border-collapse: collapse; font-size: 9.5pt; }
    th, td { padding: 2.4mm 2mm; border-bottom: 1px solid #d8e4de; text-align: left; vertical-align: top; }
    th { background: #eff8f4; color: #123d31; }
    th:last-child, td:last-child { text-align: right; white-space: nowrap; }
    hr { margin: 8mm 0 5mm; border: 0; border-top: 1px solid #d8e4de; }
    code { font-family: Consolas, monospace; font-size: 9pt; }
    a { color: #0b6b4f; text-decoration: underline; text-underline-offset: 2px; }
  </style>
</head>
<body>${body}</body>
</html>`;
}

await mkdir(outputDirectory, { recursive: true });
const executablePath = await findInstalledBrowser();
const browser = await chromium.launch({ headless: true, executablePath });

try {
  for (const document of documents) {
    const markdown = await readFile(
      path.join(projectDirectory, "docs", document.source),
      "utf8",
    );
    const page = await browser.newPage();
    await page.setContent(documentHtml(markdown, document.label), {
      waitUntil: "load",
    });
    await page.pdf({
      path: path.join(outputDirectory, document.output),
      format: "A4",
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate:
        '<div style="width:100%;font:8px Segoe UI,Arial;color:#65746e;padding:0 16mm;display:flex;justify-content:space-between"><span>Movmak by Zeerol</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
      margin: { top: "18mm", right: "16mm", bottom: "20mm", left: "16mm" },
    });
    await page.close();
    console.log(`Created docs/pdf/${document.output}`);
  }
} finally {
  await browser.close();
}
