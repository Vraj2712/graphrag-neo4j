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
  L1: {
    title:
      "Improving Lung Cancer Risk Prediction Using Machine Learning: A Comparative Analysis of Stacking Models and Traditional Approaches",
    cancerType: "Lung",
  },
  L2: {
    title:
      "OWL: an optimized and independently validated machine learning prediction model for lung cancer screening based on the UK Biobank, PLCO, and NLST populations",
    cancerType: "Lung",
  },
  L3: {
    title:
      "Assessing eligibility for lung cancer screening using parsimonious ensemble machine learning models: A development and validation study",
    cancerType: "Lung",
  },
  L4: {
    title: "Development and external validation of a lung cancer risk estimation tool using gradient-boosting",
    cancerType: "Lung",
  },
  L5: {
    title: "A multi-parameterized artificial neural network for lung cancer risk prediction",
    cancerType: "Lung",
  },
  c1: {
    title: "Robust Machine Learning for Colorectal Cancer Risk Prediction and Stratification",
    cancerType: "Colorectal",
  },
  c2: {
    title: "Development and Internal Validation of a Machine Learning-Based Colorectal Cancer Risk Prediction Model",
    cancerType: "Colorectal",
  },
  c3: {
    title:
      "Development and validation of a model to predict survival in colorectal cancer using a gradient-boosted machine",
    cancerType: "Colorectal",
  },
  c4: {
    title:
      "Application of machine learning algorithms for predicting the outcome of therapeutic intervention of colorectal cancer patients in Palestine with a global comparison",
    cancerType: "Colorectal",
  },
  c5: {
    title: "Scoring colorectal cancer risk with an artificial neural network based on self-reportable personal health data",
    cancerType: "Colorectal",
  },
  o1: {
    title: "Stratifying Ovarian Cancer Risk Using Personal Health Data",
    cancerType: "Ovarian",
  },
  o2: {
    title: "Statistical biopsy: An emerging screening approach for early detection of cancers",
    cancerType: "Ovarian",
  },
  p1: {
    title: "Development and Validation of an Interpretable Artificial Intelligence Model to Predict 10-Year Prostate Cancer Mortality",
    cancerType: "Prostate",
  },
  p2: {
    title: "Prediction of future risk of any and higher-grade prostate cancer based on the PLCO and SELECT trials",
    cancerType: "Prostate",
  },
  p3: {
    title: "Predicting High-Risk Prostate Cancer Using Machine Learning Methods",
    cancerType: "Prostate",
  },
  p5: {
    title: "Predicting time-to-first cancer diagnosis across multiple cancer types",
    cancerType: "Prostate",
  },
};

/** Looks up a paper's info by filename (with or without .pdf), falling
 * back to the filename itself if it hasn't been filled in above yet. */
export function getPaperInfo(filename: string): PaperInfo {
  const key = filename.replace(/\.pdf$/i, "");
  const info = PAPERS[key];
  if (info && info.title.trim()) return info;
  return { title: info?.title || key, cancerType: info?.cancerType || "Uncategorized" };
}
