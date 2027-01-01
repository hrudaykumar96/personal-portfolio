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
type FontRef = "/F1" | "/F2" | "/F3";

const PAGE_W = 595.28; // A4 width (pt)
const PAGE_H = 841.89; // A4 height (pt)
const MARGIN_X = 42;
const MARGIN_TOP = 34;
const MARGIN_BOTTOM = 38;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

// Exact palette from the provided design
const NAVY: Rgb = [21 / 255, 50 / 255, 79 / 255]; // #15324f
const BLUE: Rgb = [23 / 255, 103 / 255, 168 / 255]; // #1767a8
const SKY: Rgb = [169 / 255, 212 / 255, 245 / 255]; // #a9d4f5
const ICE_BG: Rgb = [234 / 255, 241 / 255, 248 / 255]; // #eaf1f8
const WHITE: Rgb = [1, 1, 1];
const BODY: Rgb = [34 / 255, 34 / 255, 34 / 255]; // #222
const MUTED: Rgb = [85 / 255, 85 / 255, 85 / 255]; // #555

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
    else if (ch >= "A" && ch <= "Z") widthEm += 0.66;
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

function displayShortUrl(url: string): string {
  return url
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "");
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

  // 3: Helvetica (/F1), 4: Helvetica-Bold (/F2), 5: Times-Bold (/F3)
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold >>");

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
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> ` +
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
  let y = PAGE_H;

  const currentPage = () => pages[pageIndex];

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN_BOTTOM) {
      pages.push({ commands: [], links: [] });
      pageIndex++;
      y = PAGE_H - MARGIN_TOP;
    }
  };

  const drawRect = (x: number, rectY: number, w: number, h: number, color: Rgb) => {
    const [r, g, b] = color;
    currentPage().commands.push(
      `q ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ` +
        `${x.toFixed(2)} ${rectY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f Q`
    );
  };

  const drawText = (
    text: string,
    x: number,
    baselineY: number,
    fontSize: number,
    options?: {
      font?: FontRef;
      color?: Rgb;
      charSpace?: number;
      linkUrl?: string;
    }
  ) => {
    const font = options?.font ?? "/F1";
    const bold = font === "/F2" || font === "/F3";
    const [r, g, b] = options?.color ?? BODY;
    const charSpace = options?.charSpace ?? 0;
    const escaped = escapePdfString(text);
    const tcCmd = charSpace ? `${charSpace.toFixed(2)} Tc ` : "";

    currentPage().commands.push(
      `BT ${font} ${fontSize.toFixed(1)} Tf ${tcCmd}${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ` +
        `1 0 0 1 ${x.toFixed(2)} ${baselineY.toFixed(2)} Tm (${escaped}) Tj ${charSpace ? "0 Tc " : ""}ET`
    );

    // Clickable link annotation with NO underline and NO click color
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

  const drawBulletDot = (cx: number, cy: number, radius = 1.6) => {
    const [r, g, b] = BLUE;
    const k = 0.55228475 * radius;
    currentPage().commands.push(
      `q ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ` +
        `${(cx + radius).toFixed(2)} ${cy.toFixed(2)} m ` +
        `${(cx + radius).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx + k).toFixed(2)} ${(cy + radius).toFixed(2)} ${cx.toFixed(2)} ${(cy + radius).toFixed(2)} c ` +
        `${(cx - k).toFixed(2)} ${(cy + radius).toFixed(2)} ${(cx - radius).toFixed(2)} ${(cy + k).toFixed(2)} ${(cx - radius).toFixed(2)} ${cy.toFixed(2)} c ` +
        `${(cx - radius).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx - k).toFixed(2)} ${(cy - radius).toFixed(2)} ${cx.toFixed(2)} ${(cy - radius).toFixed(2)} c ` +
        `${(cx + k).toFixed(2)} ${(cy - radius).toFixed(2)} ${(cx + radius).toFixed(2)} ${(cy - k).toFixed(2)} ${(cx + radius).toFixed(2)} ${cy.toFixed(2)} c f Q`
    );
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(50);
    // Equal visual gap above and below every section heading bar
    y -= 4;
    const barH = 21;
    const barBottom = y - barH;
    // Soft ice-blue strip + thick left blue accent bar
    drawRect(MARGIN_X, barBottom, CONTENT_W, barH, ICE_BG);
    drawRect(MARGIN_X, barBottom, 4.5, barH, BLUE);
    drawText(title.toUpperCase(), MARGIN_X + 12.5, barBottom + 6.8, 9.8, {
      font: "/F2",
      color: NAVY,
      charSpace: 0.65,
    });
    y = barBottom - 20;
  };

  const drawJustifiedLine = (
    text: string,
    x: number,
    baselineY: number,
    fontSize: number,
    maxWidth: number,
    color: Rgb
  ) => {
    const clean = safePdfText(text).trim();
    const spaceCount = (clean.match(/ /g) || []).length;
    const naturalW = estimateTextWidth(clean, fontSize, false);
    const extraW = maxWidth - naturalW;
    const wordSpace = spaceCount > 0 && extraW > 0 ? extraW / spaceCount : 0;
    const [r, g, b] = color;
    const escaped = escapePdfString(clean);
    const twCmd = wordSpace > 0 ? `${wordSpace.toFixed(3)} Tw ` : "";

    currentPage().commands.push(
      `BT /F1 ${fontSize.toFixed(1)} Tf ${twCmd}${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ` +
        `1 0 0 1 ${x.toFixed(2)} ${baselineY.toFixed(2)} Tm (${escaped}) Tj ${wordSpace > 0 ? "0 Tw " : ""}ET`
    );
  };

  // --- FULL-BLEED NAVY HEADER BANNER (matches reference HTML) ---
  const contactLines: { label: string; value: string; url?: string }[] = [];
  if (data.mobile?.trim()) {
    const mobile = data.mobile.trim();
    contactLines.push({
      label: "Phone: ",
      value: mobile,
      url: `tel:${mobile.replace(/\s+/g, "")}`,
    });
  }
  if (data.email?.trim()) {
    const email = data.email.trim();
    contactLines.push({
      label: "Email: ",
      value: email,
      url: `mailto:${email}`,
    });
  }
  if (data.location?.trim()) {
    contactLines.push({
      label: "Location: ",
      value: data.location.trim(),
    });
  }
  const linkedinUrl = normalizeUrl(data.socialLinks?.linkedin ?? "");
  if (linkedinUrl) {
    contactLines.push({
      label: "LinkedIn: ",
      value: displayShortUrl(linkedinUrl),
      url: linkedinUrl,
    });
  }
  const githubUrl = normalizeUrl(data.socialLinks?.github ?? "");
  if (githubUrl) {
    contactLines.push({
      label: "GitHub: ",
      value: displayShortUrl(githubUrl),
      url: githubUrl,
    });
  }
  const siteUrl = normalizeUrl(
    portfolioUrl ?? (typeof window !== "undefined" ? window.location.origin : "")
  );
  if (siteUrl) {
    contactLines.push({
      label: "Portfolio: ",
      value: displayShortUrl(siteUrl),
      url: siteUrl,
    });
  }

  const contactFont = 8.6;
  const contactLineH = 12.8;
  const contactBlockH = contactLines.length * contactLineH;
  const headerTopPad = 26;
  const headerBottomPad = 24;
  const headerH = Math.max(106, contactBlockH + headerTopPad + headerBottomPad);
  const headerBottom = PAGE_H - headerH;

  // Draw full-bleed #15324f header banner + thin #1767a8 bottom accent stripe
  drawRect(0, headerBottom, PAGE_W, headerH, NAVY);
  drawRect(0, headerBottom, PAGE_W, 2.5, BLUE);

  // Align all contact labels to a crisp common width for vertical value alignment
  let maxLabelW = 0;
  let maxValWAll = 0;
  for (const item of contactLines) {
    const lw = estimateTextWidth(item.label, contactFont, true);
    const vw = estimateTextWidth(item.value, contactFont, false);
    if (lw > maxLabelW) maxLabelW = lw;
    if (vw > maxValWAll) maxValWAll = vw;
  }
  const labelColW = maxLabelW + 4;
  const maxContactW = Math.min(labelColW + maxValWAll, CONTENT_W * 0.54);
  const rightColX = PAGE_W - MARGIN_X - maxContactW;
  const leftColMaxW = Math.max(180, rightColX - MARGIN_X - 20);

  // Left: Name (Times-Bold serif white) + Role (#a9d4f5)
  const displayName = data.name?.trim() || "Your Name";
  const roleText = (data.roles?.[0] ?? "").trim();
  const nameFont = 24;
  const nameLines = wrapText(displayName, leftColMaxW, nameFont, true);
  const leftLineStep = 26;
  const leftBlockH =
    nameLines.length * leftLineStep + (roleText ? 17 : 0);
  let leftY = headerBottom + headerH / 2 + leftBlockH / 2 - 19;

  for (const line of nameLines) {
    drawText(line, MARGIN_X, leftY, nameFont, {
      font: "/F3",
      color: WHITE,
    });
    leftY -= leftLineStep;
  }
  if (roleText) {
    drawText(roleText, MARGIN_X, leftY + 5, 11.8, {
      font: "/F1",
      color: SKY,
    });
  }

  // Right: Contact & Social links (razor-sharp aligned values, NO underline)
  let contactY =
    headerBottom + headerH / 2 + contactBlockH / 2 - 8.5;
  for (const item of contactLines) {
    drawText(item.label, rightColX, contactY, contactFont, {
      font: "/F2",
      color: SKY,
    });
    const maxValW = Math.max(80, PAGE_W - MARGIN_X - (rightColX + labelColW));
    const fittedVal =
      wrapText(item.value, maxValW, contactFont, false)[0] ??
      safePdfText(item.value);
    drawText(fittedVal, rightColX + labelColW, contactY, contactFont, {
      font: "/F1",
      color: WHITE,
      linkUrl: item.url,
    });
    contactY -= contactLineH;
  }

  y = headerBottom - 16;

  // --- PROFILE SUMMARY (justified) ---
  const summaryText = (data.aboutMe || data.headline || "").trim();
  if (summaryText) {
    drawSectionHeading("Profile Summary");
    const lines = wrapText(summaryText, CONTENT_W, 9.5);
    lines.forEach((line, idx) => {
      ensureSpace(14);
      const isLastLine = idx === lines.length - 1;
      if (isLastLine) {
        drawText(line, MARGIN_X, y, 9.5, { font: "/F1", color: BODY });
      } else {
        drawJustifiedLine(line, MARGIN_X, y, 9.5, CONTENT_W, BODY);
      }
      y -= 13.8;
    });
  }

  // --- TECHNICAL SKILLS (4-column bulleted grid with #1767a8 bullets) ---
  const skillNames = data.skills.map((s) => s.name?.trim()).filter(Boolean);
  if (skillNames.length > 0) {
    drawSectionHeading("Technical Skills");
    const cols = 4;
    const colGap = 14;
    const colW = (CONTENT_W - colGap * (cols - 1)) / cols;
    const rowCount = Math.ceil(skillNames.length / cols);

    for (let r = 0; r < rowCount; r++) {
      ensureSpace(15);
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (idx >= skillNames.length) continue;
        const cellX = MARGIN_X + c * (colW + colGap);
        drawBulletDot(cellX + 3.5, y + 3, 1.45);
        const fittedSkill =
          wrapText(skillNames[idx], colW - 12, 9.2)[0] ??
          safePdfText(skillNames[idx]);
        drawText(fittedSkill, cellX + 10.5, y, 9.2, {
          font: "/F1",
          color: BODY,
        });
      }
      y -= 15;
    }
  }

  // --- PROFESSIONAL EXPERIENCE ---
  if (data.experiences.length > 0) {
    drawSectionHeading("Professional Experience");
    const exps = sortNewestFirst(data.experiences);
    exps.forEach((exp, expIdx) => {
      ensureSpace(36);
      const heading = [exp.role?.trim(), exp.company?.trim()]
        .filter(Boolean)
        .join(", ");
      const periodText = exp.period?.trim() || "";
      const periodW = periodText ? estimateTextWidth(periodText, 9.1, false) : 0;
      const headingMaxW = CONTENT_W - periodW - 12;
      const headingLine =
        wrapText(heading, headingMaxW, 10, true)[0] ?? safePdfText(heading);

      drawText(headingLine, MARGIN_X, y, 10, {
        font: "/F2",
        color: NAVY,
      });
      if (periodText) {
        drawText(periodText, PAGE_W - MARGIN_X - periodW, y, 9.1, {
          font: "/F1",
          color: MUTED,
        });
      }
      y -= 14.5;

      const bullets = splitExperienceBullets(exp.description);
      for (const bullet of bullets) {
        const bulletLines = wrapText(bullet, CONTENT_W - 16, 9.2);
        bulletLines.forEach((line, idx) => {
          ensureSpace(13.5);
          if (idx === 0) {
            drawBulletDot(MARGIN_X + 4.5, y + 3, 1.5);
          }
          drawText(line, MARGIN_X + 13.5, y, 9.2, {
            font: "/F1",
            color: BODY,
          });
          y -= 13.2;
        });
      }

      if (expIdx < exps.length - 1) {
        y -= 9;
      }
    });
  }

  // --- EDUCATIONAL QUALIFICATION (no description) ---
  if (data.qualifications.length > 0) {
    drawSectionHeading("Educational Qualification");
    const quals = sortNewestFirst(data.qualifications);
    quals.forEach((q, qIdx) => {
      ensureSpace(28);
      const heading = [q.degree?.trim(), q.institution?.trim()]
        .filter(Boolean)
        .join(", ");
      const periodText = q.period?.trim() || "";
      const periodW = periodText ? estimateTextWidth(periodText, 9.1, false) : 0;
      const headingMaxW = CONTENT_W - periodW - 12;
      const headingLine =
        wrapText(heading, headingMaxW, 10, true)[0] ?? safePdfText(heading);

      drawText(headingLine, MARGIN_X, y, 10, {
        font: "/F2",
        color: NAVY,
      });
      if (periodText) {
        drawText(periodText, PAGE_W - MARGIN_X - periodW, y, 9.1, {
          font: "/F1",
          color: MUTED,
        });
      }
      y -= 12.8;

      if (q.grade?.trim()) {
        drawText(`Grade: ${q.grade.trim()}`, MARGIN_X, y, 9.2, {
          font: "/F1",
          color: BODY,
        });
        y -= 12.8;
      }
      if (qIdx < quals.length - 1) {
        y -= 6;
      }
    });
  }

  // --- CERTIFICATIONS (clean two-line layout with Issued date right-aligned) ---
  if (data.certifications.length > 0) {
    drawSectionHeading("Certifications");
    const certs = sortNewestFirst(data.certifications);
    certs.forEach((cert, cIdx) => {
      ensureSpace(30);
      const title = cert.title?.trim() || "";
      const dateText = cert.date?.trim() || "";
      const issuedLabel = dateText ? `Issued: ${dateText}` : "";
      const issuedW = issuedLabel
        ? estimateTextWidth(issuedLabel, 9, false)
        : 0;
      const titleMaxW = CONTENT_W - issuedW - 12;
      const titleLine =
        wrapText(title, titleMaxW, 9.8, true)[0] ?? safePdfText(title);

      drawText(titleLine, MARGIN_X, y, 9.8, {
        font: "/F2",
        color: NAVY,
      });
      if (issuedLabel) {
        drawText(issuedLabel, PAGE_W - MARGIN_X - issuedW, y, 9, {
          font: "/F1",
          color: MUTED,
        });
      }
      y -= 12.8;

      const issuer = cert.issuer?.trim() || "";
      const credUrl = normalizeUrl(cert.credentialUrl ?? "");
      if (issuer || credUrl) {
        if (issuer) {
          drawText(issuer, MARGIN_X, y, 9.1, {
            font: "/F1",
            color: BODY,
          });
        }
        if (credUrl) {
          const credLabel = "View Credential";
          let credX = MARGIN_X;
          if (issuer) {
            const issuerW = estimateTextWidth(issuer, 9.1, false);
            const sep = "  |  ";
            drawText(sep, MARGIN_X + issuerW, y, 9.1, {
              font: "/F1",
              color: MUTED,
            });
            credX = MARGIN_X + issuerW + estimateTextWidth(sep, 9.1, false);
          }
          drawText(credLabel, credX, y, 9.1, {
            font: "/F1",
            color: BODY,
            linkUrl: credUrl,
          });
        }
        y -= 12.8;
      }

      if (cIdx < certs.length - 1) {
        y -= 7;
      }
    });
  }

  // Page footer when multi-page
  if (pages.length > 1) {
    pages.forEach((p, idx) => {
      const label = `Page ${idx + 1} of ${pages.length}`;
      const lw = estimateTextWidth(label, 8, false);
      const lx = (PAGE_W - lw) / 2;
      const ly = 18;
      p.commands.push(
        `BT /F1 8.0 Tf ${MUTED[0].toFixed(3)} ${MUTED[1].toFixed(3)} ${MUTED[2].toFixed(3)} rg ` +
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
