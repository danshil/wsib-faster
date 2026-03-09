import Markdown from "react-markdown";
import readmeContent from "@/README.md?raw";
import mdTypography from "./ui/md-typography";

export default function ReadMe() {
  return (
    <Markdown
      components={{
        ...mdTypography,
      }}
    >
      {readmeContent}
    </Markdown>
  );
}
