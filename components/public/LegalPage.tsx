import React from 'react';

export type LegalSection = { heading: string; body: React.ReactNode };

export default function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: React.ReactNode;
  sections: LegalSection[];
}) {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10 text-slate-700">
      <header className="space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">{title}</h1>
        <p className="text-xs text-slate-500">Terakhir diperbarui: {updated}</p>
        <div className="text-sm leading-relaxed">{intro}</div>
      </header>
      {sections.map((s, i) => (
        <section key={s.heading} className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900">
            {i + 1}. {s.heading}
          </h2>
          <div className="text-sm leading-relaxed space-y-2">{s.body}</div>
        </section>
      ))}
    </article>
  );
}
