import errorCheck from "@/utils/errorCheck";
import { ServerCrash } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";

export default function ErrorFallback({ error }: { error: unknown }) {
  const checkedError = errorCheck(error);
  const issueUrl = constructGithubIssueUrl(checkedError);

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="w-4/5 max-w-md">
        <Alert variant="destructive">
          <ServerCrash className="h-4 w-4" />
          <AlertTitle className="select-none">
            Error Loading Profiles
          </AlertTitle>
          <AlertDescription className="select-none">
            <p>
              An error occurred{checkedError && `: ${checkedError.message}`}
            </p>
            <p>
              Please let me know about this error by creating a GitHub issue: 🔗
              <a
                href={issueUrl}
                target="_blank"
                title={issueUrl}
                rel="noopener noreferrer"
                className="text-destructive-foreground underline"
              >
                Create GitHub Issue
              </a>
            </p>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}

function constructGithubIssueUrl(error: Error) {
  const GITHUB_REPO_URL = "https://github.com/danshil/wsib-faster/";
  const issueTitle = `UI Error: Error Loading Profiles`;

  if (!error) {
    return `${GITHUB_REPO_URL}/issues/new?title=${encodeURIComponent(
      issueTitle
    )}&labels=bug`;
  }

  const issueBody = `
Hello, I encountered an error on the options page.

**Error Details:**
\`\`\`
${error?.message ?? "No message available."}
\`\`\`

**Stack Trace:**
\`\`\`
${error?.stack ?? "No stack trace available."}
\`\`\`
    `.trim();

  return `${GITHUB_REPO_URL}/issues/new?title=${encodeURIComponent(issueTitle)}&body=${encodeURIComponent(issueBody)}&labels=bug`;
}
