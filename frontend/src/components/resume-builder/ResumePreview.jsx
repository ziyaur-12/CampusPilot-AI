import { documentFor } from "./resume";

export default function ResumePreview({ draft }) {
  const doc = documentFor(draft);
  return <div className="max-h-[75vh] overflow-auto rounded-xl border border-slate-200 bg-slate-200 p-3">
    <article className="min-h-[580px] whitespace-pre-wrap break-words bg-white p-6 shadow-sm sm:p-9"
      style={{ fontSize: doc.defaultStyle.fontSize + "pt", color: doc.defaultStyle.color }}>
      {!doc.content.length && <p className="text-sm text-slate-500">Import your profile or enter details to see your resume here.</p>}
      {doc.content.map(({ style, text }, i) => {
        const { fontSize, bold, alignment, ...rest } = doc.styles[style];
        return <p key={i} style={{ ...rest, fontSize: fontSize && fontSize + "pt",
          fontWeight: bold ? 700 : 400, textAlign: alignment }}>{text}</p>;
      })}
    </article>
  </div>;
}
