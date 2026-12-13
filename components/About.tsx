import { Card, CardContent, CardHeader } from "@/components/ui/card";

const link = "text-primary underline underline-offset-4";

export default function About() {
  return (
    <Card className="my-4">
      <CardHeader>
        <h2 className="scroll-m-20 border-b pb-1 text-3xl font-semibold tracking-tight">
          About
        </h2>
      </CardHeader>
      <CardContent className="grid gap-4 text-lg/7">
        <p>
          WSIB Faster speeds up form entry on the{" "}
          <a
            className={link}
            href="https://www.wsib.ca/en/online-services-health-care-providers"
            target="_blank"
            rel="noreferrer"
          >
            TELUS Health WSIB portal
          </a>
          . It was made by{" "}
          <a
            className={link}
            href="https://github.com/danshil/wsib-faster"
            target="_blank"
            rel="noreferrer"
          >
            danshil
          </a>{" "}
          and is not affiliated with TELUS or the WSIB.
        </p>
        <div>
          <h3 className="text-xl font-semibold">Privacy</h3>
          <ul className="ml-6 list-disc">
            <li>
              It does not store, log or send any patient personal health
              information.
            </li>
            <li>It makes no network requests: nothing leaves your browser.</li>
            <li>
              Only your own provider and location profiles and settings are
              saved, in this browser.
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
