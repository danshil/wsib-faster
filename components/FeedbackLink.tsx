const ISSUES_URL = "https://github.com/danshil/wsib-faster/issues";

/** The project's public issue list, with the reminder that it is public. */
export default function FeedbackLink() {
  return (
    <p className="text-sm">
      <a
        className="text-primary font-medium underline underline-offset-4 hover:no-underline"
        href={ISSUES_URL}
        target="_blank"
        rel="noreferrer"
      >
        Report a problem or suggest an idea
      </a>{" "}
      <span className="text-muted-foreground">
        on GitHub. Anyone can read it, so never include patient information.
      </span>
    </p>
  );
}
