import Markdown from "react-markdown";
import readmeContent from "../README.md?raw";
import type { Components } from "react-markdown";

export default function ReadMe() {
  const TypographyH1: Components["h1"] = ({ node, ...rest }) => {
    return (
      <h1
        className="scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance"
        {...rest}
      />
    );
  };

  const TypographyH2: Components["h2"] = ({ node, ...rest }) => {
    return (
      <h2
        className="scroll-m-20 border-b pb-3 text-3xl font-semibold tracking-tight first:mt-0"
        {...rest}
      />
    );
  };

  const TypographyH3: Components["h3"] = ({ node, ...rest }) => {
    return (
      <h3
        className="scroll-m-20 text-2xl font-semibold tracking-tight"
        {...rest}
      />
    );
  };

  const TypographyP: Components["p"] = ({ node, ...rest }) => {
    return (
      <p
        className="mt-3 mb-5 indent-4 text-lg/7 has-[em]:text-center"
        {...rest}
      />
    );
  };

  const TypographyUnorderedList: Components["ul"] = ({ node, ...rest }) => {
    return <ul className="my-6 ml-6 list-disc [&>li]:mt-2" {...rest} />;
  };

  const TypographyListItem: Components["li"] = ({ node, ...rest }) => {
    return <li className="text-base" {...rest} />;
  };

  const TypographyA: Components["a"] = ({ node, ...rest }) => {
    return (
      <a
        className="bg-accent accent-foreground inline-block rounded-md indent-0 underline"
        target="_blank"
        rel="noopener noreferrer"
        {...rest}
      />
    );
  };

  const TypographyImg: Components["img"] = ({ node, ...rest }) => {
    return <img {...rest} />;
  };

  const TypographyEm: Components["em"] = ({ node, ...rest }) => {
    return (
      <em className="text-muted-foreground text-xl not-italic" {...rest} />
    );
  };

  return (
    <Markdown
      components={{
        h1: TypographyH1,
        h2: TypographyH2,
        h3: TypographyH3,
        p: TypographyP,
        ul: TypographyUnorderedList,
        li: TypographyListItem,
        a: TypographyA,
        img: TypographyImg,
        em: TypographyEm,
      }}
    >
      {readmeContent}
    </Markdown>
  );
}
