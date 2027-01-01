import type { PortfolioData } from "./types";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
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

function buildResumeHtml(data: PortfolioData, portfolioUrl?: string): string {
  const name = escapeHtml(data.name?.trim() || "Resume");
  const role = escapeHtml((data.roles?.[0] ?? "").trim());

  const contactRows: string[] = [];
  if (data.mobile?.trim()) {
    const mobile = data.mobile.trim();
    const telHref = `tel:${mobile.replace(/\s+/g, "")}`;
    contactRows.push(
      `<p><span class="label">Phone:</span> <a href="${escapeHtml(telHref)}">${escapeHtml(mobile)}</a></p>`
    );
  }
  if (data.email?.trim()) {
    const email = data.email.trim();
    contactRows.push(
      `<p><span class="label">Email:</span> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>`
    );
  }
  if (data.location?.trim()) {
    contactRows.push(
      `<p><span class="label">Location:</span> ${escapeHtml(data.location.trim())}</p>`
    );
  }
  const linkedinUrl = normalizeUrl(data.socialLinks?.linkedin ?? "");
  if (linkedinUrl) {
    contactRows.push(
      `<p><span class="label">LinkedIn:</span> <a href="${escapeHtml(linkedinUrl)}">${escapeHtml(displayShortUrl(linkedinUrl))}</a></p>`
    );
  }
  const githubUrl = normalizeUrl(data.socialLinks?.github ?? "");
  if (githubUrl) {
    contactRows.push(
      `<p><span class="label">GitHub:</span> <a href="${escapeHtml(githubUrl)}">${escapeHtml(displayShortUrl(githubUrl))}</a></p>`
    );
  }
  const siteUrl = normalizeUrl(
    portfolioUrl ?? (typeof window !== "undefined" ? window.location.origin : "")
  );
  if (siteUrl) {
    contactRows.push(
      `<p><span class="label">Portfolio:</span> <a href="${escapeHtml(siteUrl)}">${escapeHtml(displayShortUrl(siteUrl))}</a></p>`
    );
  }

  const summaryText = (data.aboutMe || data.headline || "").trim();
  const summarySection = summaryText
    ? `
      <section>
        <h2>Profile Summary</h2>
        <p class="summary">${escapeHtml(summaryText)}</p>
      </section>
    `
    : "";

  const skills = data.skills.map((s) => s.name?.trim()).filter(Boolean);
  const skillsSection =
    skills.length > 0
      ? `
        <section>
          <h2>Technical Skills</h2>
          <ul class="skills">
            ${skills.map((skill) => `<li>${escapeHtml(skill)}</li>`).join("")}
          </ul>
        </section>
      `
      : "";

  const experiences = sortNewestFirst(data.experiences);
  const experienceSection =
    experiences.length > 0
      ? `
        <section>
          <h2>Professional Experience</h2>
          ${experiences
            .map((exp) => {
              const title = [exp.role?.trim(), exp.company?.trim()]
                .filter(Boolean)
                .join(", ");
              const bullets = splitExperienceBullets(exp.description);
              return `
                <div class="entry">
                  <h3>
                    <span>${escapeHtml(title)}</span>
                    <span class="date">${escapeHtml(exp.period?.trim() || "")}</span>
                  </h3>
                  ${
                    bullets.length > 0
                      ? `<ul class="bullets">${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}</ul>`
                      : ""
                  }
                </div>
              `;
            })
            .join("")}
        </section>
      `
      : "";

  const qualifications = sortNewestFirst(data.qualifications);
  const qualificationSection =
    qualifications.length > 0
      ? `
        <section>
          <h2>Educational Qualification</h2>
          ${qualifications
            .map((q) => {
              const title = [q.degree?.trim(), q.institution?.trim()]
                .filter(Boolean)
                .join(", ");
              return `
                <div class="entry entry-compact">
                  <h3>
                    <span>${escapeHtml(title)}</span>
                    <span class="date">${escapeHtml(q.period?.trim() || "")}</span>
                  </h3>
                  ${q.grade?.trim() ? `<p class="sub">Grade: ${escapeHtml(q.grade.trim())}</p>` : ""}
                </div>
              `;
            })
            .join("")}
        </section>
      `
      : "";

  const certifications = sortNewestFirst(data.certifications);
  const certificationSection =
    certifications.length > 0
      ? `
        <section>
          <h2>Certifications</h2>
          ${certifications
            .map((cert) => {
              const issued = cert.date?.trim()
                ? `Issued: ${escapeHtml(cert.date.trim())}`
                : "";
              const credUrl = normalizeUrl(cert.credentialUrl ?? "");
              const issuer = cert.issuer?.trim()
                ? escapeHtml(cert.issuer.trim())
                : "";
              const credHtml = credUrl
                ? `<a class="plain-link" href="${escapeHtml(credUrl)}">View Credential</a>`
                : "";
              const subLine = [issuer, credHtml].filter(Boolean).join(" &nbsp;|&nbsp; ");
              return `
                <div class="entry entry-compact">
                  <h3>
                    <span>${escapeHtml(cert.title?.trim() || "")}</span>
                    <span class="date">${issued}</span>
                  </h3>
                  ${subLine ? `<p class="sub">${subLine}</p>` : ""}
                </div>
              `;
            })
            .join("")}
        </section>
      `
      : "";

  const safeFileName = (data.name || "Resume")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(safeFileName)}_Resume</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  @page { size: A4; margin: 0; }
  body {
    font-family: Calibri, Carlito, Arial, sans-serif;
    color: #222;
    background: #fff;
    font-size: 10.2pt;
    line-height: 1.42;
  }
  .page {
    width: 210mm;
    min-height: 297mm;
    margin: 0 auto;
    padding: 0 15mm 14mm;
    background: #fff;
  }
  header {
    background: #15324f;
    color: #fff;
    border-bottom: 3px solid #1767a8;
    margin: 0 -15mm 14px;
    padding: 11mm 15mm 9mm;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 18px;
  }
  .identity { min-width: 0; }
  h1 {
    color: #fff;
    font-family: Georgia, "Times New Roman", serif;
    font-size: 25pt;
    line-height: 1.15;
    font-weight: 700;
  }
  .role {
    color: #a9d4f5;
    font-size: 12.2pt;
    margin-top: 4px;
    font-weight: 400;
  }
  .contact {
    font-size: 9pt;
    line-height: 1.45;
    flex-shrink: 0;
  }
  .contact p {
    white-space: nowrap;
  }
  .contact .label {
    color: #a9d4f5;
    font-weight: 700;
    display: inline-block;
    min-width: 56px;
  }
  header a,
  .plain-link {
    color: inherit;
    text-decoration: none;
  }
  section {
    margin-top: 14px;
  }
  h2 {
    font-size: 10.5pt;
    text-transform: uppercase;
    color: #15324f;
    background: #eaf1f8;
    border-left: 4.5px solid #1767a8;
    padding: 4px 11px;
    margin-bottom: 9px;
    letter-spacing: 0.6px;
    font-weight: 700;
  }
  .summary {
    text-align: justify;
    color: #222;
  }
  .skills {
    columns: 4;
    column-gap: 24px;
    padding-left: 16px;
    list-style-type: disc;
  }
  .skills li {
    break-inside: avoid;
    margin-bottom: 3px;
  }
  .entry {
    margin-bottom: 10px;
    break-inside: avoid;
  }
  .entry:last-child {
    margin-bottom: 0;
  }
  .entry-compact {
    margin-bottom: 7px;
  }
  h3 {
    font-size: 10.4pt;
    color: #15324f;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    margin-bottom: 3px;
  }
  h3 .date {
    font-weight: 400;
    color: #555;
    font-size: 9.3pt;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .bullets {
    padding-left: 17px;
    margin-top: 3px;
  }
  .bullets li {
    margin-bottom: 2.5px;
    color: #222;
  }
  li::marker {
    color: #1767a8;
  }
  .sub {
    color: #444;
    font-size: 9.5pt;
  }
  @media print {
    html, body { background: #fff; }
    .page { margin: 0; min-height: 0; width: auto; }
  }
</style>
</head>
<body>
  <main class="page">
    <header>
      <div class="identity">
        <h1>${name}</h1>
        ${role ? `<p class="role">${role}</p>` : ""}
      </div>
      <div class="contact">
        ${contactRows.join("\n        ")}
      </div>
    </header>
    ${summarySection}
    ${skillsSection}
    ${experienceSection}
    ${qualificationSection}
    ${certificationSection}
  </main>
</body>
</html>`;
}

export function generateResumePdf(
  data: PortfolioData,
  portfolioUrl?: string
): void {
  const html = buildResumeHtml(data, portfolioUrl);
  const safeFileName = (data.name || "Resume")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_");

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";

  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument ?? iframe.contentWindow?.document;
  if (!iframeDoc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  iframeDoc.open();
  iframeDoc.write(html);
  iframeDoc.close();

  const previousTitle = document.title;
  document.title = `${safeFileName}_Resume`;

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        document.title = previousTitle;
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1000);
    }
  };

  setTimeout(triggerPrint, 150);
}
