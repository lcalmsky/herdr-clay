const TABS = [
  { id: "checkout-flow", name: "checkout-flow", status: "blocked", active: true },
  { id: "billing-worker", name: "billing-worker", status: "working", active: false },
  { id: "notes", name: "notes", status: "idle", active: false },
];

export function demoTabs() {
  return TABS.map((tab) => ({ ...tab }));
}
