export interface Turn {
  id: string;
  question: string;
  status: "loading" | "done" | "error";
  answer?: string;
  facts?: string[];
  papers?: string[];
  error?: string;
}
