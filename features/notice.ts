const NOTICE_ID = "wsib-faster-notice";

/** Shows messages above the portal's form until the next call; none hides it. */
export function showNotice(messages: string[]) {
  const existing = document.getElementById(NOTICE_ID);
  if (messages.length === 0) return existing?.remove();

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
  notice.replaceChildren(
    ...messages.map((message) =>
      Object.assign(document.createElement("div"), {
        textContent: `WSIB Faster: ${message}`,
      })
    )
  );
  if (!existing)
    document.querySelector('form[name="formsBaseForm"]')?.prepend(notice);
}
