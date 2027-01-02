/** Opens the help page for the "Paste from Epic" box. */
export default function EpicHelpLink() {
  return (
    <p className="text-sm">
      <a
        className="text-primary font-medium underline underline-offset-4 hover:no-underline"
        href="/epic-help.html"
        target="_blank"
        rel="noreferrer"
      >
        How to paste patient details from Epic
      </a>
    </p>
  );
}
