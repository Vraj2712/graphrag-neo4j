import { Button } from "@/components/ui/button";

const EXAMPLES = [
  "What machine learning models were used for cancer prediction?",
  "What methods were evaluated on the PLCO dataset?",
  "How is the PLCO dataset connected to XGBoost?",
];

interface ExampleChipsProps {
  onPick: (question: string) => void;
  disabled: boolean;
}

export function ExampleChips({ onPick, disabled }: ExampleChipsProps) {
  return (
    <div className="mb-3 flex flex-wrap gap-2">
      {EXAMPLES.map((q) => (
        <Button
          key={q}
          type="button"
          variant="outline"
          size="chip"
          disabled={disabled}
          onClick={() => onPick(q)}
          className="font-normal"
        >
          {q}
        </Button>
      ))}
    </div>
  );
}
