import type { PortfolioData } from "./types";

interface PdfLink {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  url: string;
}

interface PdfPage {
  commands: string[];
  links: PdfLink[];
}

type Rgb = [number, number, number];

const PAGE_W = 595.28; // A4 width (pt)
const PAGE_H = 841.89; // A4 height (pt)
const MARGIN_X = 44;
const MARGIN_TOP = 42;
const MARGIN_BOTTOM = 42;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

// Restrained executive monochrome-slate palette (no bright link colors)
const COLOR_DARK: Rgb = [0.08, 0.1, 0.15];
const COLOR_BODY: Rgb = [0.2, 0.24, 0.3];
const COLOR_MUTED: Rgb = [0.36, 0.41, 0.48];
const COLOR_RULE: Rgb = [0.2, 0.25, 0.33];
const COLOR_SUBTLE_RULE: Rgb = [0.8, 0.84, 0.88];

function safePdfText(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E]/g, "");
}

function escapePdfString(input: string): string {
  return safePdfText(input)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

// Approximate Helvetica character width factor (in em units)
function estimateTextWidth(
  text: string,
  fontSize: number,
  bold = false,
  charSpace = 0
): number {
  const s = safePdfText(text);
  let widthEm = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ("ilIj.,:;|!'`".includes(ch)) widthEm += 0.26;
    else if ("ftr()[]{}".includes(ch)) widthEm += 0.34;
    else if ("mwMW".includes(ch)) widthEm += 0.84;
    else if (ch === " ") widthEm += 0.28;
    else if (ch >= "A" && ch <= "Z") widthEm += 0.67;
    else if (ch >= "0" && ch <= "9") widthEm += 0.56;
    else widthEm += 0.52;
  }
  const extra = s.length > 1 ? (s.length - 1) * charSpace : 0;
  return widthEm * fontSize * (bold ? 1.05 : 1) + extra;
}

function wrapText(
  text: string,
  maxWidth: number,
  fontSize: number,
  bold = false
): string[] {
  const clean = safePdfText(text).replace(/\s+/g, " ").trim();
  if (!clean) return [];

  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (estimateTextWidth(candidate, fontSize, bold) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (estimateTextWidth(word, fontSize, bold) <= maxWidth) {
        current = word;
      } else {
        let chunk = "";
        for (const ch of word) {
          if (estimateTextWidth(chunk + ch, fontSize, bold) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) return trimmed;
  if (trimmed.includes(".") && !trimmed.includes(" ")) {
    return `https://${trimmed}`;
  }
  return null;
}

function displayCleanUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export function splitExperienceBullets(description: string): string[] {
  if (!description) return [];
  return description
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*\u2022]+|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

function sortNewestFirst<T extends { id: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const numA = Number(a.id.match(/(\d+)$/)?.[1] ?? 0);
    const numB = Number(b.id.match(/(\d+)$/)?.[1] ?? 0);
    return numB - numA;
  });
}

function buildPdfBytes(pages: PdfPage[]): Uint8Array<ArrayBuffer> {
  const objects: string[] = [];

  // 1: Catalog, 2: Pages
  objects.push("");
  objects.push("");

  // 3: Regular Font, 4: Bold Font
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");

  const pageObjNums: number[] = [];

  for (const page of pages) {
    const annotObjNums: number[] = [];

    for (const link of page.links) {
      const safeUrl = escapePdfString(link.url);
      const annotObj =
        `<< /Type /Annot /Subtype /Link /Border [0 0 0] ` +
        `/Rect [${link.x1.toFixed(2)} ${link.y1.toFixed(2)} ${link.x2.toFixed(2)} ${link.y2.toFixed(2)}] ` +
        `/A << /Type /Action /S /URI /URI (${safeUrl}) >> >>`;
      objects.push(annotObj);
      annotObjNums.push(objects.length);
    }

    const stream = page.commands.join("\n");
    const contentObj = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
    objects.push(contentObj);
    const contentObjNum = objects.length;

    const annotsEntry =
      annotObjNums.length > 0
        ? ` /Annots [${annotObjNums.map((n) => `${n} 0 R`).join(" ")}]`
        : "";

    const pageObj =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> ` +
      `/Contents ${contentObjNum} 0 R${annotsEntry} >>`;
    objects.push(pageObj);
    pageObjNums.push(objects.length);
  }

  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[1] = `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${pageObjNums.length} >>`;

  const header = "%PDF-1.4\n";
  const parts: string[] = [header];
  const offsets: number[] = [0];
  let byteOffset = header.length;

  for (let i = 0; i < objects.length; i++) {
    offsets.push(byteOffset);
    const body = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    parts.push(body);
    byteOffset += body.length;
  }

  const xrefStart = byteOffset;
  let xref = `xref\n0 ${objects.length + 1}\n`;
  xref += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }

  const trailer =
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n` +
    `startxref\n${xrefStart}\n%%EOF\n`;

  parts.push(xref, trailer);

  const pdfString = parts.join("");
  const buffer = new ArrayBuffer(pdfString.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < pdfString.length; i++) {
    bytes[i] = pdfString.charCodeAt(i) & 0xff;
  }
  return bytes;
}

export function generateResumePdf(
  data: PortfolioData,
  portfolioUrl?: string
): void {
  const pages: PdfPage[] = [{ commands: [], links: [] }];
  let pageIndex = 0;
  let y = PAGE_H - MARGIN_TOP;

  const currentPage = () => pages[pageIndex];

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN_BOTTOM) {
      pages.push({ commands: [], links: [] });
      pageIndex++;
      y = PAGE_H - MARGIN_TOP;
    }
  };

  const drawText = (
    text: string,
    x: number,
    baselineY: number,
    fontSize: number,
    options?: {
      bold?: boolean;
      color?: Rgb;
      charSpace?: number;
      linkUrl?: string;
    }
  ) => {
    const bold = options?.bold ?? false;
    const [r, g, b] = options?.color ?? COLOR_DARK;
    const charSpace = options?.charSpace ?? 0;
    const fontRef = bold ? "/F2" : "/F1";
    const escaped = escapePdfString(text);
    const tcCmd = charSpace ? `${charSpace.toFixed(2)} Tc ` : "";

    currentPage().commands.push(
      `BT ${fontRef} ${fontSize.toFixed(1)} Tf ${tcCmd}${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} rg ` +
        `1 0 0 1 ${x.toFixed(2)} ${baselineY.toFixed(2)} Tm (${escaped}) Tj ${charSpace ? "0 Tc " : ""}ET`
    );

    // Invisible clickable annotation ONLY (no underline, no click color)
    if (options?.linkUrl) {
      const w = estimateTextWidth(text, fontSize, bold, charSpace);
      currentPage().links.push({
        x1: x,
        y1: baselineY - 2.5,
        x2: x + w,
        y2: baselineY + fontSize * 0.9,
        url: options.linkUrl,
      });
    }
  };

  const drawLine = (
    x1: number,
    lineY: number,
    x2: number,
    thickness = 0.75,
    color: Rgb = COLOR_RULE
  ) => {
    const [r, g, b] = color;
    currentPage().commands.push(
      `q ${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} RG ${thickness.toFixed(2)} w ` +
        `${x1.toFixed(2)} ${lineY.toFixed(2)} m ${x2.toFixed(2)} ${lineY.toFixed(2)} l S Q`
    );
  };

  const drawBulletDot = (cx: number, cy: number, radius = 1.45) => {
    const [r, g, b] = COLOR_DARK;
    const k = 0.55228475 * radius;
    currentPage().commands.push(
      `q ${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} rg ` +
        `${(cx + radius).toFixed(2)} ${cy.toFixed(2)} m ` +
        `${(cx + radius).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + radius).toFixed(2)} ${cx.toFixed(2)} ${(cy + radius).toFixed(2)} c ` +
        `${(cx - k).toFixed(2)} ${(cy + radius).toFixed(2)} ${(cx - radius).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - radius).toFixed(2)} ${cy.toFixed(2)} c ` +
        `${(cx - radius).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - radius).toFixed(2)} ${cx.toFixed(2)} ${(cy - radius).toFixed(2)} c ` +
        `${(cx + k).toFixed(2)} ${(cy - radius).toFixed(2)} ${(cx + radius).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + radius).toFixed(2)} ${cy.toFixed(2)} c f Q`
    );
  };

  const drawLabeledRow = (
    items: { prefix: string; value: string; url?: string }[],
    fontSize: number
  ) => {
    if (items.length === 0) return;
    const sep = "   |   ";
    const sepW = estimateTextWidth(sep, fontSize, false);

    // Group items onto rows so nothing overflows horizontally
    const rows: typeof items[] = [];
    let currentRow: typeof items = [];
    let currentRowW = 0;

    for (const item of items) {
      const itemW =
        estimateTextWidth(item.prefix, fontSize, true) +
        estimateTextWidth(item.value, fontSize, false);
      const needed = currentRow.length === 0 ? itemW : sepW + itemW;
      if (currentRow.length > 0 && currentRowW + needed > CONTENT_W) {
        rows.push(currentRow);
        currentRow = [item];
        currentRowW = itemW;
      } else {
        currentRow.push(item);
        currentRowW += needed;
      }
    }
    if (currentRow.length > 0) rows.push(currentRow);

    for (const row of rows) {
      let rowW = 0;
      row.forEach((item, idx) => {
        rowW +=
          estimateTextWidth(item.prefix, fontSize, true) +
          estimateTextWidth(item.value, fontSize, false);
        if (idx < row.length - 1) rowW += sepW;
      });

      let cursorX = Math.max(MARGIN_X, (PAGE_W - rowW) / 2);
      row.forEach((item, idx) => {
        drawText(item.prefix, cursorX, y, fontSize, {
          bold: true,
          color: COLOR_DARK,
        });
        cursorX += estimateTextWidth(item.prefix, fontSize, true);

        drawText(item.value, cursorX, y, fontSize, {
          color: COLOR_BODY,
          linkUrl: item.url,
        });
        cursorX += estimateTextWidth(item.value, fontSize, false);

        if (idx < row.length - 1) {
          drawText(sep, cursorX, y, fontSize, { color: COLOR_MUTED });
          cursorX += sepW;
        }
      });
      y -= fontSize + 5;
    }
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(36);
    y -= 8;
    drawText(title.toUpperCase(), MARGIN_X, y, 9.8, {
      bold: true,
      color: COLOR_DARK,
      charSpace: 0.9,
    });
    y -= 4.5;
    drawLine(MARGIN_X, y, PAGE_W - MARGIN_X, 0.85, COLOR_RULE);
    y -= 13;
  };

  // --- HEADER (Clean executive centered, NO image) ---
  const displayName = data.name?.trim() || "Resume";
  const nameFont = 21;
  const nameW = estimateTextWidth(displayName, nameFont, true, 0.4);
  drawText(displayName, Math.max(MARGIN_X, (PAGE_W - nameW) / 2), y, nameFont, {
    bold: true,
    color: COLOR_DARK,
    charSpace: 0.4,
  });
  y -= 17;

  // Contact Info (no underline, no click color, still clickable)
  const contactItems: { prefix: string; value: string; url?: string }[] = [];
  if (data.email?.trim()) {
    const email = data.email.trim();
    contactItems.push({
      prefix: "Email: ",
      value: email,
      url: `mailto:${email}`,
    });
  }
  if (data.mobile?.trim()) {
    const mobile = data.mobile.trim();
    contactItems.push({
      prefix: "Mobile: ",
      value: mobile,
      url: `tel:${mobile.replace(/\s+/g, "")}`,
    });
  }
  if (data.location?.trim()) {
    contactItems.push({
      prefix: "Location: ",
      value: data.location.trim(),
    });
  }
  drawLabeledRow(contactItems, 8.7);

  // Social Links (ONLY LinkedIn, GitHub, Portfolio — showing full URL, no underline, no click color)
  const socialItems: { prefix: string; value: string; url: string }[] = [];
  const linkedinUrl = normalizeUrl(data.socialLinks?.linkedin ?? "");
  if (linkedinUrl) {
    socialItems.push({
      prefix: "LinkedIn: ",
      value: displayCleanUrl(linkedinUrl),
      url: linkedinUrl,
    });
  }
  const githubUrl = normalizeUrl(data.socialLinks?.github ?? "");
  if (githubUrl) {
    socialItems.push({
      prefix: "GitHub: ",
      value: displayCleanUrl(githubUrl),
      url: githubUrl,
    });
  }
  const siteUrl = normalizeUrl(
    portfolioUrl ?? (typeof window !== "undefined" ? window.location.origin : "")
  );
  if (siteUrl) {
    socialItems.push({
      prefix: "Portfolio: ",
      value: displayCleanUrl(siteUrl),
      url: siteUrl,
    });
  }
  drawLabeledRow(socialItems, 8.3);

  y -= 3;
  drawLine(MARGIN_X, y, PAGE_W - MARGIN_X, 0.5, COLOR_SUBTLE_RULE);
  y -= 6;

  // --- SUMMARY ---
  const summaryText = (data.aboutMe || data.headline || "").trim();
  if (summaryText) {
    drawSectionTitle("Summary");
    const lines = wrapText(summaryText, CONTENT_W, 9.4);
    for (const line of lines) {
      ensureSpace(14);
      drawText(line, MARGIN_X, y, 9.4, { color: COLOR_BODY });
      y -= 13.2;
    }
    y -= 2;
  }

  // --- SKILLS (Clean 3-column grid) ---
  const skillNames = data.skills.map((s) => s.name?.trim()).filter(Boolean);
  if (skillNames.length > 0) {
    drawSectionTitle("Skills");
    const cols = skillNames.length >= 6 ? 3 : skillNames.length >= 4 ? 2 : 1;
    const colGap = 14;
    const colW = (CONTENT_W - colGap * (cols - 1)) / cols;
    const rowCount = Math.ceil(skillNames.length / cols);

    for (let r = 0; r < rowCount; r++) {
      ensureSpace(14);
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (idx >= skillNames.length) continue;
        const skill = skillNames[idx];
        const cellX = MARGIN_X + c * (colW + colGap);
        drawBulletDot(cellX + 3, y + 3, 1.3);
        const clipped =
          wrapText(skill, colW - 12, 9.2)[0] ?? safePdfText(skill);
        drawText(clipped, cellX + 10, y, 9.2, { color: COLOR_BODY });
      }
      y -= 13.5;
    }
    y -= 2;
  }

  // --- EXPERIENCE (with crisp bullet dots) ---
  if (data.experiences.length > 0) {
    drawSectionTitle("Experience");
    const exps = sortNewestFirst(data.experiences);
    exps.forEach((exp, expIdx) => {
      ensureSpace(38);
      const roleTitle = exp.role?.trim() || "";
      const periodText = exp.period?.trim() || "";
      drawText(roleTitle, MARGIN_X, y, 10.2, {
        bold: true,
        color: COLOR_DARK,
      });
      if (periodText) {
        const pw = estimateTextWidth(periodText, 8.9, false);
        drawText(periodText, PAGE_W - MARGIN_X - pw, y, 8.9, {
          color: COLOR_MUTED,
        });
      }
      y -= 12.8;

      const companyLine = [exp.company?.trim(), exp.location?.trim()]
        .filter(Boolean)
        .join("  |  ");
      if (companyLine) {
        drawText(companyLine, MARGIN_X, y, 9.2, {
          color: COLOR_MUTED,
        });
        y -= 13;
      }

      const bullets = splitExperienceBullets(exp.description);
      for (const bullet of bullets) {
        const bulletLines = wrapText(bullet, CONTENT_W - 16, 9.1);
        bulletLines.forEach((line, idx) => {
          ensureSpace(13);
          if (idx === 0) {
            drawBulletDot(MARGIN_X + 4, y + 3, 1.35);
          }
          drawText(line, MARGIN_X + 13, y, 9.1, { color: COLOR_BODY });
          y -= 12.6;
        });
      }

      if (expIdx < exps.length - 1) {
        y -= 6;
      } else {
        y -= 2;
      }
    });
  }

  // --- QUALIFICATION (no description) ---
  if (data.qualifications.length > 0) {
    drawSectionTitle("Qualification");
    const quals = sortNewestFirst(data.qualifications);
    quals.forEach((q, qIdx) => {
      ensureSpace(30);
      drawText(q.degree?.trim() || "", MARGIN_X, y, 10, {
        bold: true,
        color: COLOR_DARK,
      });
      const periodText = q.period?.trim() || "";
      if (periodText) {
        const pw = estimateTextWidth(periodText, 8.9, false);
        drawText(periodText, PAGE_W - MARGIN_X - pw, y, 8.9, {
          color: COLOR_MUTED,
        });
      }
      y -= 12.5;

      const subParts: string[] = [];
      if (q.institution?.trim()) subParts.push(q.institution.trim());
      if (q.grade?.trim()) subParts.push(`Grade: ${q.grade.trim()}`);
      if (subParts.length > 0) {
        drawText(subParts.join("  |  "), MARGIN_X, y, 9.1, {
          color: COLOR_MUTED,
        });
        y -= 12.5;
      }
      if (qIdx < quals.length - 1) y -= 4;
    });
    y -= 2;
  }

  // --- CERTIFICATION ("Issued:" before date, no underline/click color) ---
  if (data.certifications.length > 0) {
    drawSectionTitle("Certification");
    const certs = sortNewestFirst(data.certifications);
    certs.forEach((cert, cIdx) => {
      ensureSpace(28);
      drawText(cert.title?.trim() || "", MARGIN_X, y, 9.8, {
        bold: true,
        color: COLOR_DARK,
      });
      const dateText = cert.date?.trim() || "";
      if (dateText) {
        const issuedLabel = `Issued: ${dateText}`;
        const dw = estimateTextWidth(issuedLabel, 8.9, false);
        drawText(issuedLabel, PAGE_W - MARGIN_X - dw, y, 8.9, {
          color: COLOR_MUTED,
        });
      }
      y -= 12.5;

      const issuer = cert.issuer?.trim() || "";
      const credUrl = normalizeUrl(cert.credentialUrl ?? "");
      if (issuer) {
        drawText(issuer, MARGIN_X, y, 9.1, { color: COLOR_MUTED });
      }
      if (credUrl) {
        const label = "View Credential";
        let credX = MARGIN_X;
        if (issuer) {
          const issuerW = estimateTextWidth(issuer, 9.1);
          const sep = "  |  ";
          drawText(sep, MARGIN_X + issuerW, y, 9.1, { color: COLOR_MUTED });
          credX = MARGIN_X + issuerW + estimateTextWidth(sep, 9.1);
        }
        drawText(label, credX, y, 9.1, {
          color: COLOR_BODY,
          linkUrl: credUrl,
        });
      }
      if (issuer || credUrl) y -= 12.5;
      if (cIdx < certs.length - 1) y -= 4;
    });
  }

  // Optional subtle page footer when more than 1 page
  if (pages.length > 1) {
    pages.forEach((p, idx) => {
      const label = `Page ${idx + 1} of ${pages.length}`;
      const lw = estimateTextWidth(label, 8, false);
      const lx = (PAGE_W - lw) / 2;
      const ly = 22;
      p.commands.push(
        `BT /F1 8.0 Tf ${COLOR_MUTED[0].toFixed(2)} ${COLOR_MUTED[1].toFixed(2)} ${COLOR_MUTED[2].toFixed(2)} rg ` +
          `1 0 0 1 ${lx.toFixed(2)} ${ly.toFixed(2)} Tm (${escapePdfString(label)}) Tj ET`
      );
    });
  }

  const pdfBytes = buildPdfBytes(pages);
  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  const blobUrl = URL.createObjectURL(blob);
  const safeFileName = (data.name || "Resume")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_");

  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = `${safeFileName}_Resume.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
