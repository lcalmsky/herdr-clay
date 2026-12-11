// The fake terminal of the preview picture: two invented English sessions drawn by a mod, so a
// capture never shows a real terminal. Static: no timers, no state, same panes on every frame.
import { View, div } from "gpui-kit";
import { settings } from "herdr";

const MONO = "JetBrains Mono";
const LINE_PX = 20;
const LINE_H = `${LINE_PX}px`;

// rules.md 「터미널 색」: light and dark, the same terminal background as the theme.
const INK = {
  light: { bg: "#FCFBFF", text: "#2A2442", dim: "#625B80", prompt: "#3A50C8", green: "#11784F", yellow: "#8A5700", head: "#DFD5FF" },
  dark: { bg: "#1E1A2D", text: "#E9E5FA", dim: "#CFC9E6", prompt: "#A9BEFF", green: "#7EE0B0", yellow: "#FFD596", head: "#4A4368" },
};

const span = (text, color, weight = 0) => div().font_family(MONO)
  .text_size(13).line_height(LINE_H).text_color(color)
  .when(weight > 0, (el) => el.font_weight(weight)).child(text);

const row = (parts) => div().flex_none().w_full().h(LINE_PX).flex().flex_row().items_center()
  .whitespace_nowrap().overflow_hidden()
  .children(parts.map(([text, color, weight], at) => (at === parts.length - 1
    ? span(text, color, weight).flex_1().min_w(0).truncate()
    : span(text, color, weight).flex_none())));

const header = (title, tag, focused, ink) => div().flex_none().w_full().h(32).flex().flex_row().items_center()
  .justify_between().gap(12).px(14).rounded_t(13).bg(focused ? ink.head : ink.bg).whitespace_nowrap().overflow_hidden()
  .child(div().min_w(0).truncate().text_size(13).font_bold().text_color(focused ? ink.text : ink.dim).child(title))
  .child(div().flex_none().text_size(12).text_color(ink.dim).child(tag));

const spacer = () => div().flex_1().min_h(0);

// The veil is the layout's 0.15: the terminal background drawn over the unfocused pane.
const pane = (head, children, focused, ink) => div().flex_1().min_w(0).h_full().relative().flex().flex_col().overflow_hidden()
  .rounded(13).bg(ink.bg)
  .child(head)
  .child(div().flex_1().min_h(0).flex().flex_col().p(12).overflow_hidden().children(children))
  .when(!focused, (el) => el.child(div().absolute().left(0).top(0).size_full().rounded(13).bg(`${ink.bg}26`)));

const leftPane = (ink) => pane(header("checkout-flow", "DEMO-142 · fix/DEMO-142", true, ink), [
  row([["> ", ink.prompt], ["group the support incidents by root cause", ink.text]]),
  row([["⏺ ", ink.dim], ["I'll read the November export before grouping anything.", ink.text]]),
  row([["⏺ ", ink.dim], ["The first rows show a billing sync, a login loop and a late delivery.", ink.text]]),
  row([["⏺ ", ink.text], ["Read logs/export-2026-11.csv", ink.text]]),
  row([["  ⎿  ", ink.dim], ["read 1,204 rows", ink.dim]]),
  spacer(),
  row([["May I read the log export to group the incidents?", ink.yellow]]),
  row([["[y] yes  [n] no", ink.yellow]]),
], true, ink);

const rightPane = (ink) => pane(header("billing-worker", "npm test", false, ink), [
  row([["✓ ", ink.green], ["charge returns 402 on an expired card", ink.text]]),
  row([["✓ ", ink.green], ["refund rejects a closed charge", ink.text]]),
  row([["✓ ", ink.green], ["webhook retries use backoff", ink.text]]),
  row([["✓ ", ink.green], ["ledger gets one row per settle", ink.text]]),
  row([["! ", ink.yellow], ["2 fixtures are older than 30 days", ink.yellow]]),
  row([["✓ ", ink.green], ["retry stops after three attempts", ink.text]]),
  row([["✓ ", ink.green], ["amount is rounded to cents", ink.text]]),
  spacer(),
  row([["42 passed, 0 failed in 3.2s", ink.text, 600]]),
], false, ink);

export default class ClayDemoTerm extends View {
  render() {
    const ink = settings()?.dark === true ? INK.dark : INK.light;
    return div().size_full().flex().flex_row().gap(8)
      .child(leftPane(ink))
      .child(rightPane(ink));
  }
}
