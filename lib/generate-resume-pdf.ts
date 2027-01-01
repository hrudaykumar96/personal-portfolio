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

const PAGE_W = 595.28;
const PAGE_H = 841.89;

const MARGIN_X = 44;
const MARGIN_TOP = 38;
const MARGIN_BOTTOM = 42;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

// Consistent vertical spacing throughout the resume.
const SECTION_GAP = 18;
const ENTRY_GAP = 12;

const NAVY: Rgb = [21 / 255, 50 / 255, 79 / 255];
const BLUE: Rgb = [23 / 255, 103 / 255, 168 / 255];
const SKY: Rgb = [169 / 255, 212 / 255, 245 / 255];
const BODY: Rgb = [42 / 255, 49 / 255, 58 / 255];
const MUTED: Rgb = [105 / 255, 115 / 255, 125 / 255];
const LIGHT: Rgb = [220 / 255, 229 / 255, 237 / 255];
const WHITE: Rgb = [1, 1, 1];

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
  charSpace = 0,
): number {
  const s = safePdfText(text);
  let widthEm = 0;

  for (const ch of s) {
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
  bold = false,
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
      continue;
    }

    if (current) lines.push(current);

    if (estimateTextWidth(word, fontSize, bold) <= maxWidth) {
      current = word;
      continue;
    }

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

  if (current) lines.push(current);

  return lines;
}

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();

  if (!trimmed) return null;

  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }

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
  const objects: string[] = ["", ""];

  // Standard PDF fonts
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold >>");

  const pageObjNums: number[] = [];

  for (const page of pages) {
    const annotObjNums: number[] = [];

    for (const link of page.links) {
      const safeUrl = escapePdfString(link.url);

      objects.push(
        `<< /Type /Annot /Subtype /Link /Border [0 0 0] ` +
          `/Rect [${link.x1.toFixed(2)} ${link.y1.toFixed(2)} ` +
          `${link.x2.toFixed(2)} ${link.y2.toFixed(2)}] ` +
          `/A << /Type /Action /S /URI /URI (${safeUrl}) >> >>`,
      );

      annotObjNums.push(objects.length);
    }

    const stream = page.commands.join("\n");

    objects.push(
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    );

    const contentObjNum = objects.length;

    const annotsEntry =
      annotObjNums.length > 0
        ? ` /Annots [${annotObjNums.map((n) => `${n} 0 R`).join(" ")}]`
        : "";

    objects.push(
      `<< /Type /Page /Parent 2 0 R ` +
        `/MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] ` +
        `/Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> ` +
        `/Contents ${contentObjNum} 0 R${annotsEntry} >>`,
    );

    pageObjNums.push(objects.length);
  }

  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";

  objects[1] =
    `<< /Type /Pages /Kids [` +
    `${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] ` +
    `/Count ${pageObjNums.length} >>`;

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
  data: PortfolioData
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

  const drawRect = (
    x: number,
    rectY: number,
    w: number,
    h: number,
    color: Rgb,
  ) => {
    const [r, g, b] = color;

    currentPage().commands.push(
      `q ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ` +
        `${x.toFixed(2)} ${rectY.toFixed(2)} ` +
        `${w.toFixed(2)} ${h.toFixed(2)} re f Q`,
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
    },
  ) => {
    const font = options?.font ?? "/F1";
    const bold = font === "/F2" || font === "/F3";
    const [r, g, b] = options?.color ?? BODY;
    const charSpace = options?.charSpace ?? 0;

    const escaped = escapePdfString(text);
    const tcCmd = charSpace ? `${charSpace.toFixed(2)} Tc ` : "";

    currentPage().commands.push(
      `BT ${font} ${fontSize.toFixed(1)} Tf ${tcCmd}` +
        `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ` +
        `1 0 0 1 ${x.toFixed(2)} ${baselineY.toFixed(2)} Tm ` +
        `(${escaped}) Tj ${charSpace ? "0 Tc " : ""}ET`,
    );

    if (options?.linkUrl) {
      const width = estimateTextWidth(text, fontSize, bold, charSpace);

      currentPage().links.push({
        x1: x,
        y1: baselineY - 2,
        x2: x + width,
        y2: baselineY + fontSize + 2,
        url: options.linkUrl,
      });
    }
  };

  const drawBulletDot = (cx: number, cy: number, radius = 1.5) => {
    const [r, g, b] = BLUE;
    const k = 0.55228475 * radius;

    currentPage().commands.push(
      `q ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ` +
        `${(cx + radius).toFixed(2)} ${cy.toFixed(2)} m ` +
        `${(cx + radius).toFixed(2)} ${(cy + k).toFixed(2)} ` +
        `${(cx + k).toFixed(2)} ${(cy + radius).toFixed(2)} ` +
        `${cx.toFixed(2)} ${(cy + radius).toFixed(2)} c ` +
        `${(cx - k).toFixed(2)} ${(cy + radius).toFixed(2)} ` +
        `${(cx - radius).toFixed(2)} ${(cy + k).toFixed(2)} ` +
        `${(cx - radius).toFixed(2)} ${cy.toFixed(2)} c ` +
        `${(cx - radius).toFixed(2)} ${(cy - k).toFixed(2)} ` +
        `${(cx - k).toFixed(2)} ${(cy - radius).toFixed(2)} ` +
        `${cx.toFixed(2)} ${(cy - radius).toFixed(2)} c ` +
        `${(cx + k).toFixed(2)} ${(cy - radius).toFixed(2)} ` +
        `${(cx + radius).toFixed(2)} ${(cy - k).toFixed(2)} ` +
        `${(cx + radius).toFixed(2)} ${cy.toFixed(2)} c f Q`,
    );
  };

  // --------------------------------------------------
  // SECTION HEADING
  // --------------------------------------------------

  const drawSectionHeading = (title: string) => {
    ensureSpace(38);

    y -= 5;

    drawText(title.toUpperCase(), MARGIN_X, y, 10.5, {
      font: "/F2",
      color: NAVY,
      charSpace: 0.65,
    });

    drawRect(MARGIN_X, y - 7, CONTENT_W, 0.7, LIGHT);
    drawRect(MARGIN_X, y - 7, 30, 2, BLUE);

    y -= 25;
  };

  // --------------------------------------------------
  // TEXT BLOCK
  // --------------------------------------------------

  
const drawParagraph = (
  text: string,
  fontSize = 9.4,
  lineHeight = 14
) => {
  // Wrap at 88% width to leave enough room for justification.
  const lines = wrapText(
    text,
    CONTENT_W * 0.88,
    fontSize
  );

  lines.forEach((line, index) => {
    ensureSpace(lineHeight + 2);

    const clean = safePdfText(line).trim();
    const isLastLine = index === lines.length - 1;

    if (isLastLine) {
      drawText(clean, MARGIN_X, y, fontSize, {
        font: "/F1",
        color: BODY,
      });
    } else {
      const words = clean.split(/\s+/);
      const spaces = words.length - 1;

      if (spaces === 0) {
        drawText(clean, MARGIN_X, y, fontSize, {
          font: "/F1",
          color: BODY,
        });
      } else {
        const naturalWidth = estimateTextWidth(
          clean,
          fontSize,
          false
        );

        const wordSpacing = Math.max(
          0,
          (CONTENT_W - naturalWidth) / spaces
        );

        const [r, g, b] = BODY;

        currentPage().commands.push(
          `BT /F1 ${fontSize.toFixed(1)} Tf ` +
          `${wordSpacing.toFixed(3)} Tw ` +
          `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ` +
          `1 0 0 1 ${MARGIN_X.toFixed(2)} ${y.toFixed(2)} Tm ` +
          `(${escapePdfString(clean)}) Tj ` +
          `0 Tw ET`
        );
      }
    }

    y -= lineHeight;
  });
};


  // --------------------------------------------------
  // PROFESSIONAL HEADER
  // --------------------------------------------------

  const displayName = data.name?.trim() || "Your Name";
  const roleText = data.headline?.trim() || "";

  drawText(displayName, MARGIN_X, PAGE_H - 65, 28, {
    font: "/F3",
    color: NAVY,
  });

  if (roleText) {
    drawText(roleText, MARGIN_X, PAGE_H - 88, 12, {
      font: "/F2",
      color: BLUE,
    });
  }

  // Header accent line
  drawRect(MARGIN_X, PAGE_H - 103, CONTENT_W, 0.8, LIGHT);
  drawRect(MARGIN_X, PAGE_H - 103, 48, 2.5, BLUE);

  const contactItems: {
    label: string;
    value: string;
    url?: string;
  }[] = [];

  if (data.mobile?.trim()) {
    const mobile = data.mobile.trim();

    contactItems.push({
      label: "Phone",
      value: mobile,
      url: `tel:${mobile.replace(/\s+/g, "")}`,
    });
  }

  if (data.email?.trim()) {
    const email = data.email.trim();

    contactItems.push({
      label: "Email",
      value: email,
      url: `mailto:${email}`,
    });
  }

  if (data.location?.trim()) {
    contactItems.push({
      label: "Location",
      value: data.location.trim(),
    });
  }

  const linkedinUrl = normalizeUrl(data.socialLinks?.linkedin ?? "");

  if (linkedinUrl) {
    contactItems.push({
      label: "LinkedIn",
      value: displayShortUrl(linkedinUrl),
      url: linkedinUrl,
    });
  }

  const githubUrl = normalizeUrl(data.socialLinks?.github ?? "");

  if (githubUrl) {
    contactItems.push({
      label: "GitHub",
      value: displayShortUrl(githubUrl),
      url: githubUrl,
    });
  }

  const siteUrl = normalizeUrl(window.location.href ?? "");

  if (siteUrl) {
    const pureUrl = new URL(siteUrl).origin;
    contactItems.push({
      label: "Portfolio",
      value: displayShortUrl(pureUrl),
      url: pureUrl,
    });
  }

  const contactColGap = 24;
  const contactColW = (CONTENT_W - contactColGap) / 2;
  const contactRowH = 15;
  const contactStartY = PAGE_H - 124;

  contactItems.forEach((item, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);

    const x = MARGIN_X + col * (contactColW + contactColGap);
    const contactY = contactStartY - row * contactRowH;

    const label = `${item.label}:`;

    drawText(label, x, contactY, 9.5, {
      font: "/F2",
      color: MUTED,
    });

    const labelWidth = estimateTextWidth(label, 9.5, true);
    const valueX = x + labelWidth + 6;
    const availableW = contactColW - labelWidth - 8;

    const value = wrapText(item.value, availableW, 9.5)[0] ?? item.value;

    drawText(value, valueX, contactY, 9.5, {
      font: "/F1",
      color: BODY,
      linkUrl: item.url,
    });
  });

  const contactRows = Math.ceil(contactItems.length / 2);

  y = contactStartY - contactRows * contactRowH - 18;

  // --------------------------------------------------
  // PROFESSIONAL SUMMARY
  // --------------------------------------------------

  const summaryText = (data.aboutMe || data.headline || "").trim();

  if (summaryText) {
    drawSectionHeading("Professional Summary");
    drawParagraph(summaryText, 9.4, 14);
    y -= SECTION_GAP;
  }

  // --------------------------------------------------
  // TECHNICAL SKILLS
  // --------------------------------------------------

  const skillNames = data.skills
    .map((skill) => skill.name?.trim())
    .filter((skill): skill is string => Boolean(skill));

  if (skillNames.length > 0) {
    drawSectionHeading("Technical Skills");

    const columns = 4;
    const columnGap = 12;
    const columnWidth = (CONTENT_W - columnGap * (columns - 1)) / columns;

    // Arrange skills horizontally in rows.
    const rows: string[][] = [];

    for (let i = 0; i < skillNames.length; i += columns) {
      rows.push(skillNames.slice(i, i + columns));
    }

    for (const row of rows) {
      ensureSpace(17);

      row.forEach((skill, colIndex) => {
        const x = MARGIN_X + colIndex * (columnWidth + columnGap);

        // Blue bullet
        drawBulletDot(x + 3, y + 3, 1.4);

        // Skill name
        const lines = wrapText(skill, columnWidth - 12, 9.1);

        drawText(lines[0] ?? skill, x + 11, y, 9.1, {
          font: "/F1",
          color: BODY,
        });
      });

      y -= 17;
    }

    y -= SECTION_GAP;
  }

  // --------------------------------------------------
  // PROFESSIONAL EXPERIENCE
  // --------------------------------------------------

  if (data.experiences.length > 0) {
    drawSectionHeading("Professional Experience");

    const exps = sortNewestFirst(data.experiences);

    exps.forEach((exp, expIndex) => {
      const heading = [exp.role?.trim(), exp.company?.trim()]
        .filter(Boolean)
        .join(" | ");

      const periodText = exp.period?.trim() || "";

      const headingLines = wrapText(heading, CONTENT_W, 10, true);

      const bullets = splitExperienceBullets(exp.description);

      // Estimate the entry height before starting it.
      const bulletHeight = bullets.reduce((total, bullet) => {
        const lines = wrapText(bullet, CONTENT_W - 18, 9.1);

        return total + lines.length * 13;
      }, 0);

      const headingHeight = headingLines.length * 14;
      const estimatedHeight = headingHeight + bulletHeight + 25;

      // Keep an entry together when it fits on a fresh page.
      if (estimatedHeight <= PAGE_H - MARGIN_TOP - MARGIN_BOTTOM - 35) {
        ensureSpace(estimatedHeight);
      } else {
        ensureSpace(headingHeight + 20);
      }

      for (const line of headingLines) {
        drawText(line, MARGIN_X, y, 10, {
          font: "/F2",
          color: NAVY,
        });

        y -= 14;
      }

      if (periodText) {
        const periodLines = wrapText(periodText, CONTENT_W, 8.5);

        drawText(periodLines[0] ?? periodText, MARGIN_X, y, 8.5, {
          font: "/F1",
          color: MUTED,
        });

        y -= 13;
      }

      for (const bullet of bullets) {
        const bulletLines = wrapText(bullet, CONTENT_W - 18, 9.1);

        for (let i = 0; i < bulletLines.length; i++) {
          ensureSpace(14);

          if (i === 0) {
            drawBulletDot(MARGIN_X + 4, y + 3);
          }

          drawText(bulletLines[i], MARGIN_X + 13, y, 9.1, {
            font: "/F1",
            color: BODY,
          });

          y -= 13;
        }
      }

      if (expIndex < exps.length - 1) {
        y -= ENTRY_GAP;
      }
    });

    y -= SECTION_GAP;
  }

  // --------------------------------------------------
  // EDUCATION
  // --------------------------------------------------

  if (data.qualifications.length > 0) {
    drawSectionHeading("Education");

    const qualifications = sortNewestFirst(data.qualifications);

    qualifications.forEach((qualification, index) => {
      const heading = [
        qualification.degree?.trim(),
        qualification.institution?.trim(),
      ]
        .filter(Boolean)
        .join(" | ");

      const periodText = qualification.period?.trim() || "";

      const headingLines = wrapText(heading, CONTENT_W, 9.7, true);

      const requiredHeight =
        headingLines.length * 13 + (qualification.grade?.trim() ? 13 : 0) + 8;

      ensureSpace(requiredHeight);

      for (const line of headingLines) {
        drawText(line, MARGIN_X, y, 9.7, {
          font: "/F2",
          color: NAVY,
        });

        y -= 13;
      }

      if (periodText) {
        drawText(periodText, MARGIN_X, y, 8.5, {
          font: "/F1",
          color: MUTED,
        });

        y -= 12;
      }

      if (qualification.grade?.trim()) {
        drawText(`Grade: ${qualification.grade.trim()}`, MARGIN_X, y, 8.8, {
          font: "/F1",
          color: BODY,
        });

        y -= 12;
      }

      if (index < qualifications.length - 1) {
        y -= ENTRY_GAP;
      }
    });

    y -= SECTION_GAP;
  }

  // --------------------------------------------------
  // CERTIFICATIONS
  // --------------------------------------------------

  if (data.certifications.length > 0) {
    drawSectionHeading("Certifications");

    const certifications = sortNewestFirst(data.certifications);

    certifications.forEach((certification, index) => {
      const title = certification.title?.trim() || "";
      const issuer = certification.issuer?.trim() || "";
      const date = certification.date?.trim() || "";

      const issuedText = date ? `Issued: ${date}` : "";

      const titleLines = wrapText(title, CONTENT_W, 9.5, true);

      ensureSpace(titleLines.length * 13 + 25);

      for (const line of titleLines) {
        drawText(line, MARGIN_X, y, 9.5, {
          font: "/F2",
          color: NAVY,
        });

        y -= 13;
      }

      const credentialUrl = normalizeUrl(certification.credentialUrl ?? "");

      if (issuer) {
        drawText(issuer, MARGIN_X, y, 8.8, {
          font: "/F1",
          color: BODY,
        });
      }

      if (issuedText) {
        const dateWidth = estimateTextWidth(issuedText, 8.5);

        drawText(issuedText, PAGE_W - MARGIN_X - dateWidth, y, 8.5, {
          font: "/F1",
          color: MUTED,
        });
      }

      if (credentialUrl) {
        y -= 13;

        drawText("View Credential", MARGIN_X, y, 8.5, {
          font: "/F1",
          color: BLUE,
          linkUrl: credentialUrl,
        });
      }

      if (index < certifications.length - 1) {
        y -= ENTRY_GAP;
      }
    });

    y -= SECTION_GAP;
  }

  // --------------------------------------------------
  // GENERATE AND DOWNLOAD PDF
  // --------------------------------------------------

  const pdfBytes = buildPdfBytes(pages);

  const blob = new Blob([pdfBytes], {
    type: "application/pdf",
  });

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

  window.setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 1000);
}
