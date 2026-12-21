import { defineFeature } from "./define";

/** The review area never gets shorter than this, however small the window. */
const MIN_REVIEW_HEIGHT = 200;

/**
 * Expands the working area of the page by removing height restrictions.
 */
export function expandWorkingArea() {
  const el =
    document.getElementById("footerUp")?.previousElementSibling
      ?.firstElementChild;
  if (el) {
    el.removeAttribute("style");
    const body = document.querySelector("body");
    if (body) body.style.paddingBottom = "0px";
    return;
  }
  const reviewArea = document.querySelector<HTMLElement>(
    'form[name="formsBaseForm"] > div'
  );
  if (reviewArea) fitToWindow(reviewArea);
}

/**
 * Makes the Submit Confirmation page's scrolling review area as tall as the
 * window allows while CONFIRM SUBMIT, below it, stays in view. A fixed 75vh
 * pushed the button off short windows.
 */
function fitToWindow(area: HTMLElement) {
  const fit = () => {
    const height = innerHeight - heightOutside(area);
    area.style.height = `${Math.max(MIN_REVIEW_HEIGHT, height)}px`;
  };
  fit();
  // Fit again when the window, or the portal's iframe, changes size.
  window.addEventListener("resize", fit);
}

/** Height of the page above and below `area`, its margins included. */
function heightOutside(area: HTMLElement) {
  const { top, bottom } = area.getBoundingClientRect();
  const body = document.body;
  // The page has no doctype (quirks mode), so the body stretches to the
  // window; measure what is drawn in it instead.
  const contentBottom = Math.max(
    bottom,
    ...[...body.children].map((child) => child.getBoundingClientRect().bottom)
  );
  const bodyMargin = parseFloat(getComputedStyle(body).marginBottom) || 0;
  return Math.ceil(top + (contentBottom - bottom) + bodyMargin + scrollY);
}

export default defineFeature({
  id: "expandWorkingArea",
  label: "Taller form area",
  description: "Uses more of the window for the form.",
  group: "page",
  defaultEnabled: true,
  run: expandWorkingArea,
});
