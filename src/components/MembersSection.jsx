import React from "react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading } from "./Reveal.jsx";
import HorizontalCarousel from "./HorizontalCarousel.jsx";

export default function MembersSection() {
  const { content } = useContent();
  const members = content.members || [];

  return (
    <section id="members" className="bg-maroon-50/60 py-20">
      <div className="max-w-6xl mx-auto px-6 mb-8">
        <SectionHeading
          eyebrow="Team"
          title="Meet our members"
          description="The dedicated members who work together every year to make the celebrations successful."
        />
      </div>

      <div className="max-w-6xl mx-auto">
        <HorizontalCarousel
          items={members}
          autoDuration={Math.max(members.length, 3)}
          cardWidth="w-64"
          renderItem={(m) => (
            <div className="bg-white rounded-2xl border border-maroon-100 p-6 flex flex-col items-center gap-3 h-full">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-md bg-maroon-100">
                {m.photo ? (
                  <img src={m.photo} alt={m.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-maroon-400 font-display text-2xl font-bold">
                    {m.name?.charAt(0) || "?"}
                  </div>
                )}
              </div>
              <h4 className="font-serif text-2xl font-bold text-saffron-600 text-center mt-1">
                {m.name}
              </h4>
              <p className="text-sm font-semibold text-maroon-600 text-center">
                {m.role}
              </p>
            </div>
          )}
        />
      </div>
    </section>
  );
}
