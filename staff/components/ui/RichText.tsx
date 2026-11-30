import { Fragment } from "react";

const BOLD_SPAN = /(\*\*[^*]+\*\*)/;
const BOLD_CONTENT = /^\*\*([^*]+)\*\*$/;
const FRACTION = /(^|\s)([^\s\d]*)(?:(\d+) )?(\d+)\/(\d+)([^\s\d]*)(?=\s|$)/g;

function StackedFraction({ numerator, denominator }: { numerator: string; denominator: string }) {
  return (
    <span className="relative mx-0.5 inline-block align-middle">
      <span className="sr-only">{`${numerator}/${denominator}`}</span>
      <span aria-hidden="true" className="inline-flex flex-col text-center leading-none">
        <span className="px-0.5 pb-0.5">{numerator}</span>
        <span className="border-t border-current px-0.5 pt-0.5">{denominator}</span>
      </span>
    </span>
  );
}

function TextWithFractions({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let end = 0;

  for (const match of text.matchAll(FRACTION)) {
    const [matched, space, before, whole, numerator, denominator, after] = match;
    parts.push(
      <Fragment key={match.index}>
        {text.slice(end, match.index) + space}
        <span className="whitespace-nowrap">
          {before}
          {whole && `${whole} `}
          <StackedFraction numerator={numerator} denominator={denominator} />
          {after}
        </span>
      </Fragment>,
    );
    end = match.index + matched.length;
  }

  return (
    <>
      {parts}
      {text.slice(end)}
    </>
  );
}

export function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(BOLD_SPAN).map((segment, index) => {
        const bold = segment.match(BOLD_CONTENT);
        return bold ? (
          <strong key={index} className="font-semibold text-gray-900">
            <TextWithFractions text={bold[1]} />
          </strong>
        ) : (
          <TextWithFractions key={index} text={segment} />
        );
      })}
    </>
  );
}
