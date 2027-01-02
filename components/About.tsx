import EpicHelpLink from "./EpicHelpLink";
import FeedbackLink from "./FeedbackLink";

const link =
  "font-medium text-primary underline underline-offset-4 hover:no-underline";

export default function About() {
  return (
    <footer className="text-muted-foreground grid gap-2 border-t pt-6 text-sm">
      <EpicHelpLink />
      <FeedbackLink />
      <p>
        WSIB Faster is made by{" "}
        <a
          className={link}
          href="https://github.com/danshil/wsib-faster"
          target="_blank"
          rel="noreferrer"
        >
          danshil
        </a>{" "}
        for the{" "}
        <a
          className={link}
          href="https://www.wsib.ca/en/online-services-health-care-providers"
          target="_blank"
          rel="noreferrer"
        >
          TELUS Health WSIB portal
        </a>
        . It is not affiliated with TELUS Health or the WSIB.
      </p>
      <p>
        It never stores or sends patient information. Only your own provider and
        location profiles, saved medications and these settings are saved, in
        this browser, and nothing leaves it.
      </p>
    </footer>
  );
}
