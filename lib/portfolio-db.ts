import { EMPTY_PORTFOLIO_DATA } from "./default-data";
import { getDb, isMongoConfigured } from "./mongodb";
import type { PortfolioData } from "./types";

const PORTFOLIO_DOC_KEY = "main";

export async function getPortfolioData(): Promise<{
  data: PortfolioData;
  source: "mongodb" | "default";
}> {
  if (!isMongoConfigured()) {
    return { data: EMPTY_PORTFOLIO_DATA, source: "default" };
  }

  try {
    const db = await getDb();
    const doc = await db
      .collection<PortfolioData & { key: string }>("portfolio")
      .findOne({ key: PORTFOLIO_DOC_KEY }, { projection: { _id: 0, key: 0 } });

    if (!doc) {
      return { data: EMPTY_PORTFOLIO_DATA, source: "default" };
    }

    return {
      data: {
        ...EMPTY_PORTFOLIO_DATA,
        ...doc,
        socialLinks: {
          ...EMPTY_PORTFOLIO_DATA.socialLinks,
          ...(doc.socialLinks || {}),
        },
        roles: Array.isArray(doc.roles) ? doc.roles : [],
        qualifications: Array.isArray(doc.qualifications)
          ? doc.qualifications
          : [],
        experiences: Array.isArray(doc.experiences) ? doc.experiences : [],
        skills: Array.isArray(doc.skills) ? doc.skills : [],
        certifications: Array.isArray(doc.certifications)
          ? doc.certifications
          : [],
      },
      source: "mongodb",
    };
  } catch (err) {
    console.error("Failed to fetch portfolio from MongoDB:", err);
    return { data: EMPTY_PORTFOLIO_DATA, source: "default" };
  }
}

export async function savePortfolioData(
  payload: PortfolioData
): Promise<PortfolioData> {
  const db = await getDb();
  const updated: PortfolioData = {
    ...payload,
    updatedAt: new Date().toISOString(),
  };

  await db
    .collection("portfolio")
    .updateOne(
      { key: PORTFOLIO_DOC_KEY },
      { $set: { key: PORTFOLIO_DOC_KEY, ...updated } },
      { upsert: true }
    );

  return updated;
}
