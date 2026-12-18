import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";

export const iconPath = (name) => `mods/clay-side/icons/${name}.svg`;

export const rowColors = (dark) => ({
  blockedCard: dark ? "#4A3D3A" : "#FFEFD6",
  blockedLift: dark ? "#6A5440" : "#FFDBA3",
  blockedText: dark ? "#FFD596" : "#7A4A00",
  doneCard: dark ? "#2F4645" : "#D9F4E7",
  doneText: dark ? "#9EEBC6" : "#126240",
  highlight: dark ? "#FFFFFF1A" : "#FFFFFFE6",
  machineText: dark ? "#D6D0F0" : "#3E3760",
  blockedInk: "#3A2600",
  doneInk: dark ? "#123527" : "#FFFFFF",
  avatarInk: "#FFFFFF",
});

// The top 1px bright line follows the plate's rounded corner: the caller paints the whole plate in
// the bright color, and this opaque child, shifted down one pixel with the same corner, leaves only
// a rim that tapers along the curve.
export function topLine(background, radius = 12) {
  return div().absolute().left(0).right(0).top(1).bottom(0).rounded(radius).bg(background);
}

export function statusMark(t, status, size = 16, dark = false, still = false) {
  const ink = rowColors(dark);
  if (status === "blocked") {
    return h_flex().size(size).rounded_full().flex_none().items_center().justify_center().bg(t.blocked)
      .when(!still, (el) => el.loop("opacity", { from: 0.55, to: 1, period: 1400 }))
      .child(svg(iconPath("alert")).size(Math.round(size * 0.58)).flex_none().text_color(ink.blockedInk));
  }
  if (status === "done") {
    return h_flex().size(size).rounded_full().flex_none().items_center().justify_center().bg(t.done)
      .child(svg(iconPath("check")).size(Math.round(size * 0.62)).flex_none().text_color(ink.doneInk));
  }
  if (status === "working") return svg(iconPath("spinner")).size(size).flex_none().text_color(t.working).spin(900);
  return svg(iconPath("ring")).size(size).flex_none().text_color(t.idle).opacity(0.55);
}

export function keycap(t, label, dark) {
  return h_flex().relative().h(20).px(7).rounded(6).flex_none().items_center()
    .bg(rowColors(dark).highlight).shadow_sm()
    .child(topLine(t.surface, 6))
    .child(div().relative().text_size(12).font_semibold().text_color(t.muted).child(label));
}

export function chip(t, kind, count, dark, still = false) {
  const ink = rowColors(dark);
  const card = { blocked: ink.blockedCard, done: ink.doneCard }[kind] ?? t.surface;
  const text = { blocked: ink.blockedText, done: ink.doneText }[kind] ?? t.muted;
  return h_flex().relative().h(18).px(6).rounded(9).flex_none().items_center().gap(3)
    .bg(ink.highlight).shadow_sm()
    .child(topLine(card, 9))
    .child(statusMark(t, kind, 12, dark, still))
    .child(div().relative().text_size(12).font_bold().text_color(text).child(String(count)));
}

export function avatar(t, fill, name, dark) {
  const letter = [...(name ?? "")][0]?.toUpperCase() ?? "?";
  return h_flex().size(18).rounded(5).flex_none().items_center().justify_center().bg(fill)
    .child(div().text_size(10.5).font_bold().text_color(rowColors(dark).avatarInk).child(letter));
}
