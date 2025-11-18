import Markdown from "react-markdown";
import readmeContent from "../README.md?raw";
import type { Components } from "react-markdown";

export default function Readme() {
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
        className="scroll-m-20 border-b pb-2 text-3xl font-semibold tracking-tight first:mt-0"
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
      <p className="mb-4 text-lg/7 [&:not(:first-child)]:mt-6" {...rest} />
    );
  };

  const TypographyUnorderedList: Components["ul"] = ({ node, ...rest }) => {
    return <ul className="my-6 ml-6 list-disc [&>li]:mt-2" {...rest} />;
  };

  const TypographyListItem: Components["li"] = ({ node, ...rest }) => {
    return <li className="text-base" {...rest} />;
  };

  const TypographyA: Components["a"] = ({ node, ...rest }) => {
    return <a className="bg-accent accent-foreground underline" {...rest} />;
  };

  const TypographyImg: Components["img"] = ({ node, ...rest }) => {
    return <img className="" {...rest} />;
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
      }}
    >
      {readmeContent}
    </Markdown>
  );
}
