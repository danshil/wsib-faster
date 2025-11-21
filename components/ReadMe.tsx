import Markdown from "react-markdown";
import readmeContent from "@/README.md?raw";
import typography from "./ui/typography";

export default function ReadMe() {
  return (
    <Markdown
      components={{
        ...typography,
      }}
    >
      {readmeContent}
    </Markdown>
  );
}
