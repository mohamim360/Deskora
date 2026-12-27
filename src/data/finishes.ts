/** Desk finish colors. Product data, not UI styling. */
export interface Finish {
  id: string;
  name: string;
  color: string;
}

export const finishes: Finish[] = [
  { id: "oak", name: "Oak", color: "#C7955A" },
  { id: "walnut", name: "Walnut", color: "#6B4530" },
  { id: "chalk", name: "Chalk", color: "#F4F4EF" },
  { id: "graphite", name: "Graphite", color: "#34393B" },
  { id: "pine", name: "Pine", color: "#2F5D4A" },
];
