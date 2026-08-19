/**
 * Paper metadata, keyed by the PDF filename in ./docs (without the .pdf
 * extension). Fill in each paper's real title and cancer type here — this
 * is the ONLY file you need to edit to make the sidebar show real details
 * instead of raw filenames.
 *
 * Filenames follow the PLCO trial's four cancers: P = Prostate, L = Lung,
 * C = Colorectal, O = Ovarian.
 */
export interface PaperInfo {
  title: string;
  cancerType: string;
}

export const PAPERS: Record<string, PaperInfo> = {
  L1: { title: "", cancerType: "Lung" },
  L2: { title: "", cancerType: "Lung" },
  L3: { title: "", cancerType: "Lung" },
  L4: { title: "", cancerType: "Lung" },
  L5: { title: "", cancerType: "Lung" },
  c1: { title: "", cancerType: "Colorectal" },
  c2: { title: "", cancerType: "Colorectal" },
  c3: { title: "", cancerType: "Colorectal" },
  c4: { title: "", cancerType: "Colorectal" },
  c5: { title: "", cancerType: "Colorectal" },
  o1: { title: "", cancerType: "Ovarian" },
  o2: { title: "", cancerType: "Ovarian" },
  p1: { title: "", cancerType: "Prostate" },
  p2: { title: "", cancerType: "Prostate" },
  p3: { title: "", cancerType: "Prostate" },
  p5: { title: "", cancerType: "Prostate" },
};

/** Looks up a paper's info by filename (with or without .pdf), falling
 * back to the filename itself if it hasn't been filled in above yet. */
export function getPaperInfo(filename: string): PaperInfo {
  const key = filename.replace(/\.pdf$/i, "");
  const info = PAPERS[key];
  if (info && info.title.trim()) return info;
  return { title: info?.title || key, cancerType: info?.cancerType || "Uncategorized" };
}
