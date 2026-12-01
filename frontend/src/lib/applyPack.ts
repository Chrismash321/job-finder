import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  ShadingType,
  TextRun,
  UnderlineType,
  convertInchesToTwip,
} from "docx";
import JSZip from "jszip";
import { saveAs } from "file-saver";

export type ApplyPackTemplate = "modern" | "classic" | "minimal";

export type ApplyPackData = {
  candidateName: string;
  candidateEmail?: string;
  company: string;
  role: string;
  matchScore: number;
  summary: string;
  coverLetter: string;
  cvText?: string;
  cvBullets: string[];
  strengths: string[];
  gaps: string[];
  interviewQs: string[];
  roadmap: string[];
};

export type ApplyPackDocKind =
  | "cover-letter"
  | "cv"
  | "interview-prep"
  | "fit-report";

const ACCENT = "1A5F7A";
const ACCENT_DARK = "0F3D4D";
const INK = "0F1C2E";
const MUTED = "5C6B7A";
const SOFT = "E6F2F6";
const LINE = "D8DEE6";

function safeName(role: string) {
  return role.replace(/[^\w\-]+/g, "_").slice(0, 40) || "role";
}

function bodyFont(template: ApplyPackTemplate) {
  return template === "classic" ? "Times New Roman" : "Calibri";
}

function headingFont(template: ApplyPackTemplate) {
  if (template === "classic") return "Times New Roman";
  return "Calibri";
}

function parseCvSections(cvText: string) {
  const lines = cvText
    .split(/\n+/)
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
  const skillsIdx = lines.findIndex((l) => /^skills\b/i.test(l));
  const projectsIdx = lines.findIndex((l) => /^projects?\b/i.test(l));
  const lookingIdx = lines.findIndex((l) => /^looking for\b/i.test(l));

  const headline = lines[0] || "Candidate";
  const skillsLine =
    skillsIdx >= 0
      ? lines[skillsIdx].replace(/^skills\s*[:\-–]?\s*/i, "")
      : "";
  const skills = skillsLine
    .split(/[,•|/]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);

  let projects: string[] = [];
  if (projectsIdx >= 0) {
    const end = [skillsIdx, lookingIdx]
      .filter((i) => i > projectsIdx)
      .sort((a, b) => a - b)[0];
    projects = lines
      .slice(projectsIdx + 1, end ?? lines.length)
      .filter((l) => !/^skills\b/i.test(l) && !/^looking for\b/i.test(l));
  }

  return { headline, skills, projects };
}

function spacer(after = 120) {
  return new Paragraph({ spacing: { after }, children: [] });
}

function sectionTitle(text: string, template: ApplyPackTemplate) {
  const modern = template === "modern";
  return new Paragraph({
    spacing: { before: 280, after: 140 },
    border:
      template === "minimal"
        ? undefined
        : {
            bottom: {
              style: BorderStyle.SINGLE,
              size: 8,
              color: modern ? ACCENT : LINE,
              space: 4,
            },
          },
    children: [
      new TextRun({
        text: text.toUpperCase(),
        bold: true,
        size: 18,
        font: headingFont(template),
        color: template === "minimal" ? MUTED : ACCENT,
        characterSpacing: template === "minimal" ? 120 : 60,
      }),
    ],
  });
}

function bodyPara(text: string, template: ApplyPackTemplate, opts?: { bold?: boolean }) {
  return new Paragraph({
    spacing: { after: 140, line: 276 },
    children: [
      new TextRun({
        text,
        bold: opts?.bold,
        size: 21,
        font: bodyFont(template),
        color: INK,
      }),
    ],
  });
}

function bulletPara(text: string, template: ApplyPackTemplate) {
  return new Paragraph({
    spacing: { after: 100, line: 276 },
    indent: { left: convertInchesToTwip(0.18) },
    children: [
      new TextRun({
        text: `•  ${text}`,
        size: 21,
        font: bodyFont(template),
        color: INK,
      }),
    ],
  });
}

function numberedPara(n: number, text: string, template: ApplyPackTemplate) {
  return new Paragraph({
    spacing: { after: 120, line: 276 },
    children: [
      new TextRun({
        text: `${n}. `,
        bold: true,
        size: 21,
        font: bodyFont(template),
        color: ACCENT,
      }),
      new TextRun({
        text,
        size: 21,
        font: bodyFont(template),
        color: INK,
      }),
    ],
  });
}

function coverLetterDoc(data: ApplyPackData, template: ApplyPackTemplate) {
  const name = data.candidateName || "Candidate";
  const today = new Date().toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const children: Paragraph[] = [];

  if (template === "modern") {
    children.push(
      new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: ACCENT },
        spacing: { after: 0 },
        children: [
          new TextRun({
            text: name,
            bold: true,
            size: 36,
            font: "Calibri",
            color: "FFFFFF",
          }),
        ],
      }),
      new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: ACCENT },
        spacing: { after: 0 },
        children: [
          new TextRun({
            text: `Application · ${data.role}`,
            size: 22,
            font: "Calibri",
            color: "FFFFFF",
          }),
        ],
      }),
      new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: ACCENT_DARK },
        spacing: { after: 280 },
        children: [
          new TextRun({
            text: data.candidateEmail || " ",
            size: 18,
            font: "Calibri",
            color: "E8EEF3",
          }),
        ],
      })
    );
  } else if (template === "classic") {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: name,
            bold: true,
            size: 40,
            font: "Times New Roman",
            color: INK,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 80 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 18, color: ACCENT, space: 6 },
        },
        children: [
          new TextRun({
            text: data.role,
            bold: true,
            size: 22,
            font: "Calibri",
            color: ACCENT,
          }),
        ],
      })
    );
  } else {
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: name,
            bold: true,
            size: 32,
            font: "Calibri",
            color: INK,
          }),
        ],
      })
    );
  }

  children.push(
    bodyPara(today, template),
    spacer(80),
    bodyPara("Hiring Manager", template, { bold: true }),
    bodyPara(data.company, template),
    spacer(80),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `Re: ${data.role}`,
          bold: true,
          size: 22,
          font: bodyFont(template),
          color: ACCENT,
        }),
      ],
    }),
    bodyPara("Dear Hiring Manager,", template),
    ...data.coverLetter
      .split(/\n+/)
      .filter(Boolean)
      .map((p) => bodyPara(p, template)),
    spacer(200),
    bodyPara(template === "classic" ? "Yours sincerely," : "Kind regards,", template),
    spacer(200),
    bodyPara(name, template, { bold: true })
  );

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(0.7),
              bottom: convertInchesToTwip(0.7),
              left: convertInchesToTwip(0.85),
              right: convertInchesToTwip(0.85),
            },
          },
        },
        children,
      },
    ],
  });
}

function cvDoc(data: ApplyPackData, template: ApplyPackTemplate) {
  const name = data.candidateName || "Candidate";
  const parsed = parseCvSections(data.cvText || "");
  const bullets =
    data.cvBullets.length > 0 ? data.cvBullets : parsed.projects.slice(0, 5);
  const skills =
    parsed.skills.length > 0
      ? parsed.skills
      : data.strengths.slice(0, 8).map((s) => s.split(/[,:(]/)[0].trim());

  const children: Paragraph[] = [];

  if (template === "modern") {
    children.push(
      new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: ACCENT },
        spacing: { after: 0 },
        children: [
          new TextRun({
            text: name,
            bold: true,
            size: 40,
            font: "Calibri",
            color: "FFFFFF",
          }),
        ],
      }),
      new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: ACCENT },
        spacing: { after: 0 },
        children: [
          new TextRun({
            text: data.role,
            size: 24,
            font: "Calibri",
            color: "FFFFFF",
          }),
        ],
      }),
      new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: ACCENT_DARK },
        spacing: { after: 280 },
        children: [
          new TextRun({
            text: `${data.company} application · Match ${data.matchScore}%${
              data.candidateEmail ? ` · ${data.candidateEmail}` : ""
            }`,
            size: 18,
            font: "Calibri",
            color: "E8EEF3",
          }),
        ],
      })
    );
  } else if (template === "classic") {
    children.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: name,
            bold: true,
            size: 44,
            font: "Times New Roman",
            color: INK,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 12, color: ACCENT, space: 8 },
        },
        children: [
          new TextRun({
            text: data.role,
            bold: true,
            size: 22,
            font: "Calibri",
            color: ACCENT,
          }),
        ],
      }),
      spacer(120)
    );
  } else {
    children.push(
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: name,
            bold: true,
            size: 48,
            font: "Calibri",
            color: INK,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 200 },
        children: [
          new TextRun({
            text: data.role,
            size: 22,
            font: "Calibri",
            color: MUTED,
          }),
        ],
      })
    );
  }

  children.push(
    sectionTitle("Profile", template),
    bodyPara(data.summary || parsed.headline, template),
    sectionTitle("Tailored highlights for this role", template),
    ...bullets.map((b) => bulletPara(b, template))
  );

  if (skills.length) {
    children.push(sectionTitle("Skills", template));
    children.push(
      new Paragraph({
        spacing: { after: 160 },
        children: skills.flatMap((skill, i) => [
          new TextRun({
            text: `  ${skill}  `,
            bold: true,
            size: 17,
            font: "Calibri",
            color: ACCENT,
            shading:
              template === "minimal"
                ? undefined
                : { type: ShadingType.CLEAR, fill: SOFT },
          }),
          ...(i < skills.length - 1
            ? [
                new TextRun({
                  text: "   ",
                  size: 17,
                }),
              ]
            : []),
        ]),
      })
    );
  }

  if (data.strengths.length) {
    children.push(
      sectionTitle("Strengths for this role", template),
      ...data.strengths.slice(0, 6).map((s) => bulletPara(s, template))
    );
  }

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(0.65),
              bottom: convertInchesToTwip(0.65),
              left: convertInchesToTwip(0.75),
              right: convertInchesToTwip(0.75),
            },
          },
        },
        children,
      },
    ],
  });
}

function interviewPrepDoc(data: ApplyPackData, template: ApplyPackTemplate) {
  const children: Paragraph[] = [];

  if (template === "modern") {
    children.push(
      new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: INK },
        spacing: { after: 0 },
        children: [
          new TextRun({
            text: "Interview prep pack",
            bold: true,
            size: 32,
            font: "Calibri",
            color: "FFFFFF",
          }),
        ],
      }),
      new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: INK },
        spacing: { after: 280 },
        children: [
          new TextRun({
            text: `${data.role} · ${data.company}`,
            size: 20,
            font: "Calibri",
            color: "C5D0DA",
          }),
        ],
      })
    );
  } else {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: "Interview prep pack",
            bold: true,
            size: 36,
            font: headingFont(template),
            color: INK,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 220 },
        children: [
          new TextRun({
            text: `${data.role} · ${data.company}`,
            size: 22,
            font: bodyFont(template),
            color: ACCENT,
          }),
        ],
      })
    );
  }

  children.push(sectionTitle("Likely questions", template));
  data.interviewQs.forEach((q, i) => {
    children.push(numberedPara(i + 1, q, template));
  });

  if (data.gaps.length) {
    children.push(
      sectionTitle("Gaps to prepare for", template),
      ...data.gaps.map((g) => bulletPara(g, template))
    );
  }

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(0.7),
              bottom: convertInchesToTwip(0.7),
              left: convertInchesToTwip(0.8),
              right: convertInchesToTwip(0.8),
            },
          },
        },
        children,
      },
    ],
  });
}

function fitReportDoc(data: ApplyPackData, template: ApplyPackTemplate) {
  const children: Paragraph[] = [];

  if (template === "modern") {
    children.push(
      new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: ACCENT },
        spacing: { after: 0 },
        children: [
          new TextRun({
            text: "Fit report & roadmap",
            bold: true,
            size: 32,
            font: "Calibri",
            color: "FFFFFF",
          }),
        ],
      }),
      new Paragraph({
        shading: { type: ShadingType.CLEAR, fill: ACCENT },
        spacing: { after: 280 },
        children: [
          new TextRun({
            text: `Match score ${data.matchScore}% · ${data.company}`,
            size: 20,
            font: "Calibri",
            color: "FFFFFF",
          }),
        ],
      })
    );
  } else {
    children.push(
      new Paragraph({
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: "Fit report & roadmap",
            bold: true,
            size: 36,
            font: headingFont(template),
            color: INK,
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 220 },
        children: [
          new TextRun({
            text: `${data.matchScore}% match · ${data.role}`,
            size: 22,
            font: bodyFont(template),
            color: ACCENT,
            underline: { type: UnderlineType.SINGLE, color: LINE },
          }),
        ],
      })
    );
  }

  children.push(
    sectionTitle("Fit summary", template),
    bodyPara(data.summary, template),
    sectionTitle("Strengths", template),
    ...data.strengths.map((s) => bulletPara(s, template)),
    sectionTitle("Gaps", template),
    ...data.gaps.map((g) => bulletPara(g, template)),
    sectionTitle("30-day roadmap", template),
    ...data.roadmap.map((item, i) => numberedPara(i + 1, item, template))
  );

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(0.7),
              bottom: convertInchesToTwip(0.7),
              left: convertInchesToTwip(0.8),
              right: convertInchesToTwip(0.8),
            },
          },
        },
        children,
      },
    ],
  });
}

async function toBlob(doc: Document) {
  return Packer.toBlob(doc);
}

function buildDoc(kind: ApplyPackDocKind, data: ApplyPackData, template: ApplyPackTemplate) {
  switch (kind) {
    case "cover-letter":
      return coverLetterDoc(data, template);
    case "cv":
      return cvDoc(data, template);
    case "interview-prep":
      return interviewPrepDoc(data, template);
    case "fit-report":
      return fitReportDoc(data, template);
  }
}

function fileLabel(kind: ApplyPackDocKind, role: string) {
  const slug = safeName(role);
  const map: Record<ApplyPackDocKind, string> = {
    "cover-letter": `01_Cover_Letter_${slug}.docx`,
    cv: `02_Tailored_CV_${slug}.docx`,
    "interview-prep": `03_Interview_Prep_${slug}.docx`,
    "fit-report": `04_Fit_Report_${slug}.docx`,
  };
  return map[kind];
}

export async function downloadApplyPackDocument(
  kind: ApplyPackDocKind,
  data: ApplyPackData,
  template: ApplyPackTemplate = "modern"
) {
  const blob = await toBlob(buildDoc(kind, data, template));
  saveAs(blob, fileLabel(kind, data.role));
}

/** Builds a ZIP folder with 4 styled Word documents. */
export async function downloadApplyPackBundle(
  data: ApplyPackData,
  template: ApplyPackTemplate = "modern"
) {
  const zip = new JSZip();
  const folderName = `Stride_ApplyPack_${safeName(data.role)}`;
  const folder = zip.folder(folderName);
  if (!folder) throw new Error("Could not create zip folder");

  const kinds: ApplyPackDocKind[] = [
    "cover-letter",
    "cv",
    "interview-prep",
    "fit-report",
  ];

  for (const kind of kinds) {
    const blob = await toBlob(buildDoc(kind, data, template));
    const buffer = await blob.arrayBuffer();
    folder.file(fileLabel(kind, data.role), buffer);
  }

  folder.file(
    "README.txt",
    [
      "Stride Apply Pack",
      "=================",
      "",
      `Role: ${data.role}`,
      `Company: ${data.company}`,
      `Match: ${data.matchScore}%`,
      `Template: ${template}`,
      "",
      "Files:",
      "1. Cover letter",
      "2. Tailored CV",
      "3. Interview prep",
      "4. Fit report & roadmap",
      "",
      "Open the .docx files in Microsoft Word or Google Docs.",
    ].join("\n")
  );

  const zipBlob = await zip.generateAsync({ type: "blob" });
  saveAs(zipBlob, `${folderName}.zip`);
}
