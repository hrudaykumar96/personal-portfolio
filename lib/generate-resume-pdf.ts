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

const PAGE_W = 595.28; // A4 width (pt)
const PAGE_H = 841.89; // A4 height (pt)
const MARGIN_X = 42;
const MARGIN_TOP = 42;
const MARGIN_BOTTOM = 44;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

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
function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  const s = safePdfText(text);
  let widthEm = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ("ilIj.,:;|!'`".includes(ch)) widthEm += 0.27;
    else if ("ftr()[]{}".includes(ch)) widthEm += 0.34;
    else if ("mwMW".includes(ch)) widthEm += 0.84;
    else if (ch === " ") widthEm += 0.28;
    else if (ch >= "A" && ch <= "Z") widthEm += 0.67;
    else if (ch >= "0" && ch <= "9") widthEm += 0.56;
    else widthEm += 0.52;
  }
  return widthEm * fontSize * (bold ? 1.06 : 1);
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
        // Hard-break very long words/URLs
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
  objects.push(""); // placeholder 1
  objects.push(""); // placeholder 2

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

export function generateResumePdf(data: PortfolioData, portfolioUrl?: string): void {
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
      color?: [number, number, number];
      linkUrl?: string;
    }
  ) => {
    const bold = options?.bold ?? false;
    const [r, g, b] = options?.color ?? [0.06, 0.09, 0.16];
    const fontRef = bold ? "/F2" : "/F1";
    const escaped = escapePdfString(text);
    currentPage().commands.push(
      `BT ${fontRef} ${fontSize.toFixed(1)} Tf ${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} rg ` +
        `1 0 0 1 ${x.toFixed(2)} ${baselineY.toFixed(2)} Tm (${escaped}) Tj ET`
    );

    if (options?.linkUrl) {
      const w = estimateTextWidth(text, fontSize, bold);
      // Subtle underline for clickable link
      currentPage().commands.push(
        `q ${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} RG 0.5 w ` +
          `${x.toFixed(2)} ${(baselineY - 1.5).toFixed(2)} m ${(x + w).toFixed(2)} ${(baselineY - 1.5).toFixed(2)} l S Q`
      );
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
    thickness = 0.8,
    color: [number, number, number] = [0.79, 0.84, 0.9]
  ) => {
    const [r, g, b] = color;
    currentPage().commands.push(
      `q ${r.toFixed(2)} ${g.toFixed(2)} ${b.toFixed(2)} RG ${thickness.toFixed(2)} w ` +
        `${x1.toFixed(2)} ${lineY.toFixed(2)} m ${x2.toFixed(2)} ${lineY.toFixed(2)} l S Q`
    );
  };

  const drawCenteredRow = (
    items: { label: string; url?: string; color?: [number, number, number] }[],
    fontSize: number
  ) => {
    if (items.length === 0) return;
    const sep = "   |   ";
    const sepW = estimateTextWidth(sep, fontSize, false);
    let totalW = 0;
    items.forEach((item, idx) => {
      totalW += estimateTextWidth(item.label, fontSize, false);
      if (idx < items.length - 1) totalW += sepW;
    });

    let cursorX = Math.max(MARGIN_X, (PAGE_W - totalW) / 2);
    items.forEach((item, idx) => {
      drawText(item.label, cursorX, y, fontSize, {
        color: item.color ?? [0.28, 0.33, 0.41],
        linkUrl: item.url,
      });
      cursorX += estimateTextWidth(item.label, fontSize, false);
      if (idx < items.length - 1) {
        drawText(sep, cursorX, y, fontSize, { color: [0.58, 0.64, 0.72] });
        cursorX += sepW;
      }
    });
    y -= fontSize + 5;
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(32);
    y -= 6;
    drawText(title.toUpperCase(), MARGIN_X, y, 10.5, {
      bold: true,
      color: [0.31, 0.27, 0.9], // Indigo accent
    });
    y -= 5;
    drawLine(MARGIN_X, y, PAGE_W - MARGIN_X, 0.9, [0.31, 0.27, 0.9]);
    y -= 13;
  };

  // --- HEADER (No image) ---
  const displayName = data.name?.trim() || "Resume";
  const nameFont = 22;
  const nameW = estimateTextWidth(displayName, nameFont, true);
  drawText(displayName, Math.max(MARGIN_X, (PAGE_W - nameW) / 2), y, nameFont, {
    bold: true,
    color: [0.06, 0.09, 0.16],
  });
  y -= 20;

  // Contact info row
  const contactItems: { label: string; url?: string }[] = [];
  if (data.email?.trim()) {
    contactItems.push({
      label: data.email.trim(),
      url: `mailto:${data.email.trim()}`,
    });
  }
  if (data.mobile?.trim()) {
    contactItems.push({
      label: data.mobile.trim(),
      url: `tel:${data.mobile.trim().replace(/\s+/g, "")}`,
    });
  }
  if (data.location?.trim()) {
    contactItems.push({ label: data.location.trim() });
  }
  drawCenteredRow(contactItems, 9.5);

  // Social links row (ONLY LinkedIn, GitHub, Portfolio URL)
  const linkColor: [number, number, number] = [0.24, 0.35, 0.85];
  const socialItems: { label: string; url: string; color: [number, number, number] }[] = [];
  const linkedinUrl = normalizeUrl(data.socialLinks?.linkedin ?? "");
  if (linkedinUrl) {
    socialItems.push({ label: "LinkedIn", url: linkedinUrl, color: linkColor });
  }
  const githubUrl = normalizeUrl(data.socialLinks?.github ?? "");
  if (githubUrl) {
    socialItems.push({ label: "GitHub", url: githubUrl, color: linkColor });
  }
  const siteUrl = normalizeUrl(
    portfolioUrl ?? (typeof window !== "undefined" ? window.location.origin : "")
  );
  if (siteUrl) {
    socialItems.push({ label: "Portfolio", url: siteUrl, color: linkColor });
  }
  drawCenteredRow(socialItems, 9.5);
  y -= 4;

  // --- SUMMARY ---
  const summaryText = (data.aboutMe || data.headline || "").trim();
  if (summaryText) {
    drawSectionTitle("Summary");
    const lines = wrapText(summaryText, CONTENT_W, 9.5);
    for (const line of lines) {
      ensureSpace(14);
      drawText(line, MARGIN_X, y, 9.5, { color: [0.2, 0.25, 0.33] });
      y -= 13;
    }
    y -= 4;
  }

  // --- SKILLS ---
  const skillNames = data.skills.map((s) => s.name?.trim()).filter(Boolean);
  if (skillNames.length > 0) {
    drawSectionTitle("Skills");
    const lines = wrapText(skillNames.join(", "), CONTENT_W, 9.5);
    for (const line of lines) {
      ensureSpace(14);
      drawText(line, MARGIN_X, y, 9.5, { color: [0.12, 0.16, 0.23] });
      y -= 13;
    }
    y -= 4;
  }

  // --- EXPERIENCE (with bullet points) ---
  if (data.experiences.length > 0) {
    drawSectionTitle("Experience");
    const exps = sortNewestFirst(data.experiences);
    for (const exp of exps) {
      ensureSpace(34);
      const roleTitle = exp.role?.trim() || "";
      const periodText = exp.period?.trim() || "";
      drawText(roleTitle, MARGIN_X, y, 10.5, {
        bold: true,
        color: [0.06, 0.09, 0.16],
      });
      if (periodText) {
        const pw = estimateTextWidth(periodText, 9, false);
        drawText(periodText, PAGE_W - MARGIN_X - pw, y, 9, {
          color: [0.39, 0.45, 0.55],
        });
      }
      y -= 13;

      const companyLine = [exp.company?.trim(), exp.location?.trim()]
        .filter(Boolean)
        .join("  |  ");
      if (companyLine) {
        drawText(companyLine, MARGIN_X, y, 9.3, {
          color: [0.28, 0.33, 0.41],
        });
        y -= 12.5;
      }

      const bullets = splitExperienceBullets(exp.description);
      for (const bullet of bullets) {
        const bulletLines = wrapText(bullet, CONTENT_W - 14, 9.2);
        bulletLines.forEach((line, idx) => {
          ensureSpace(13);
          if (idx === 0) {
            drawText("-", MARGIN_X + 3, y, 9.2, {
              bold: true,
              color: [0.31, 0.27, 0.9],
            });
          }
          drawText(line, MARGIN_X + 13, y, 9.2, {
            color: [0.2, 0.25, 0.33],
          });
          y -= 12.5;
        });
      }
      y -= 7;
    }
  }

  // --- QUALIFICATION (no description) ---
  if (data.qualifications.length > 0) {
    drawSectionTitle("Qualification");
    const quals = sortNewestFirst(data.qualifications);
    for (const q of quals) {
      ensureSpace(30);
      drawText(q.degree?.trim() || "", MARGIN_X, y, 10.2, {
        bold: true,
        color: [0.06, 0.09, 0.16],
      });
      const periodText = q.period?.trim() || "";
      if (periodText) {
        const pw = estimateTextWidth(periodText, 9, false);
        drawText(periodText, PAGE_W - MARGIN_X - pw, y, 9, {
          color: [0.39, 0.45, 0.55],
        });
      }
      y -= 12.5;

      const subLine = [
        q.institution?.trim(),
        q.grade?.trim() ? `Grade: ${q.grade.trim()}` : "",
      ]
        .filter(Boolean)
        .join("  |  ");
      if (subLine) {
        drawText(subLine, MARGIN_X, y, 9.2, {
          color: [0.28, 0.33, 0.41],
        });
        y -= 13;
      }
      y -= 4;
    }
  }

  // --- CERTIFICATION ---
  if (data.certifications.length > 0) {
    drawSectionTitle("Certification");
    const certs = sortNewestFirst(data.certifications);
    for (const cert of certs) {
      ensureSpace(28);
      drawText(cert.title?.trim() || "", MARGIN_X, y, 10, {
        bold: true,
        color: [0.06, 0.09, 0.16],
      });
      const dateText = cert.date?.trim() || "";
      if (dateText) {
        const dw = estimateTextWidth(dateText, 9, false);
        drawText(dateText, PAGE_W - MARGIN_X - dw, y, 9, {
          color: [0.39, 0.45, 0.55],
        });
      }
      y -= 12.5;

      const issuer = cert.issuer?.trim() || "";
      const credUrl = normalizeUrl(cert.credentialUrl ?? "");
      if (issuer) {
        drawText(issuer, MARGIN_X, y, 9.2, {
          color: [0.28, 0.33, 0.41],
        });
      }
      if (credUrl) {
        const label = "View Credential";
        const offsetX = issuer ? estimateTextWidth(`${issuer}   |   `, 9.2) : 0;
        if (issuer) {
          drawText("   |   ", MARGIN_X + estimateTextWidth(issuer, 9.2), y, 9.2, {
            color: [0.58, 0.64, 0.72],
          });
        }
        drawText(label, MARGIN_X + offsetX, y, 9.2, {
          color: linkColor,
          linkUrl: credUrl,
        });
      }
      if (issuer || credUrl) y -= 13;
      y -= 3;
    }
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
