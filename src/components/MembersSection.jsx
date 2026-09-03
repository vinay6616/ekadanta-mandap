import React from "react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";

export default function MembersSection() {
  const { content } = useContent();

  return (
    <section id="members" className="bg-maroon-50/60 py-20">
      <div className="max-w-6xl mx-auto px-6">
        <SectionHeading
          eyebrow="Team"
          title="Meet our members"
          description="The dedicated members who work together every year to make the celebrations successful."
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
          {content.members.map((m, i) => (
            <Reveal key={m.id} delay={(i % 6) * 0.05} className="text-center">
              <img
                src={m.photo}
                alt={m.name}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover mx-auto border-4 border-white shadow"
              />
              <h4 className="font-semibold text-maroon-900 mt-3 text-sm">{m.name}</h4>
              <p className="text-xs text-maroon-500">{m.role}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
