const NOTICE_ID = "wsib-faster-notice";

/** Text, or text followed by e.g. a link. */
type Message = string | (string | Node)[];

/**
 * Shows messages above the portal's form. `source` names what they are about:
 * each call replaces only that source's messages.
 */
export function showNotice(source: string, messages: Message[]) {
  const existing = document.getElementById(NOTICE_ID);
  existing
    ?.querySelectorAll(`[data-source="${source}"]`)
    .forEach((message) => message.remove());
  if (messages.length === 0) {
    if (!existing?.hasChildNodes()) existing?.remove();
    return;
  }

  const notice =
    existing ??
    Object.assign(document.createElement("div"), {
      id: NOTICE_ID,
      className: "defaulttext",
      role: "status",
      // Sticky: the signature it can be about is at the bottom of a long page.
      style: [
        "position: sticky",
        "top: 0",
        "z-index: 1",
        "margin: 4px 0 8px",
        "padding: 6px 8px",
        "background: #fff8e1",
        "border: 1px solid #e0c46c",
        "border-left: 4px solid #b26a00",
        "border-radius: 4px",
      ].join(";"),
    });
  for (const message of messages) {
    const line = document.createElement("div");
    line.dataset.source = source;
    line.append("WSIB Faster: ", ...[message].flat());
    notice.append(line);
  }
  if (existing) return;
  const form = document.querySelector(
    'form[name="formsBaseForm"], form[name="formsSearchForm"]'
  );
  (form ?? document.body).prepend(notice);
}
