/* eslint-disable react/prop-types */ 

import type { Components } from "react-markdown";

const H1: Components["h1"] = ({ node, ...rest }) => {
    return (
      <h1
        className="scroll-m-20 text-center text-4xl font-extrabold tracking-tight text-balance"
        {...rest}
      />
    );
  };

 const H2: Components["h2"] = ({ node, ...rest }) => {
    return (
      <h2
        className="scroll-m-20 border-b pb-3 text-3xl font-semibold tracking-tight first:mt-0"
        {...rest}
      />
    );
  };

 const H3: Components["h3"] = ({ node, ...rest }) => {
    return (
      <h3
        className="scroll-m-20 text-2xl font-semibold tracking-tight"
        {...rest}
      />
    );
  };

  const P: Components["p"] = ({ node, ...rest }) => {
    return (
      <p
        className="mt-3 mb-5 indent-4 text-lg/7 has-[em]:text-center"
        {...rest}
      />
    );
  };

  const UnorderedList: Components["ul"] = ({ node, ...rest }) => {
    return <ul className="my-6 ml-6 list-disc [&>li]:mt-2" {...rest} />;
  };

  const ListItem: Components["li"] = ({ node, ...rest }) => {
    return <li className="text-base" {...rest} />;
  };

  const A: Components["a"] = ({ node, ...rest }) => {
    return (
      <a
        className="bg-accent accent-foreground inline-block rounded-md indent-0 underline"
        target="_blank"
        rel="noopener noreferrer"
        {...rest}
      />
    );
  };

  const Img: Components["img"] = ({ node, ...rest }) => {
    return <img {...rest} />;
  };

  const Em: Components["em"] = ({ node, ...rest }) => {
    return (
      <em className="text-muted-foreground text-xl not-italic" {...rest} />
    );
	};
	
const typography: Components = {
	h1: H1,
	h2: H2,
	h3: H3,
	p: P,
	ul: UnorderedList,
	li: ListItem,
	a: A,
	img: Img,
	em: Em,
}

export default typography;