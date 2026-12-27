import { useState } from "react";
import { Button, ChoiceChips, SwatchPicker } from "./ui/react/primitives";
import { finishes } from "../data/finishes";

const parts = ["Tabletop", "Legs", "Drawer", "Handles"].map((label) => ({ value: label.toLowerCase(), label }));

/** Part and finish selection. The stage (children) is a photo for now, so it doesn't recolor. */
export default function Customizer({ children }: { children?: React.ReactNode }) {
  const [part, setPart] = useState("tabletop");
  const [choice, setChoice] = useState<Record<string, string>>({ tabletop: "oak", legs: "graphite", drawer: "pine", handles: "graphite" });
  return (
    <div className="flex flex-col gap-3">
      {children}
      <ChoiceChips name="part" label="Part" tone="ink" options={parts} value={part} onChange={setPart} />
      <SwatchPicker name="part-finish" finishes={finishes} value={choice[part]} onChange={(finish) => setChoice({ ...choice, [part]: finish })} />
      <Button className="w-full">Save design</Button>
    </div>
  );
}
