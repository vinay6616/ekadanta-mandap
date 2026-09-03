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

      <HorizontalCarousel
        items={members}
        autoDuration={Math.max(members.length, 3)}
        cardWidth="w-36"
        renderItem={(m) => (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-white shadow-md bg-maroon-100">
              {m.photo ? (
                <img src={m.photo} alt={m.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-maroon-400 font-display text-2xl font-bold">
                  {m.name?.charAt(0) || "?"}
                </div>
              )}
            </div>
            <div className="text-center px-1">
              <h4 className="font-display text-lg font-bold text-maroon-800 leading-tight">
                {m.name}
              </h4>
              <p className="text-xs font-semibold text-saffron-600 mt-1 uppercase tracking-wide">
                {m.role}
              </p>
            </div>
          </div>
        )}
      />
    </section>
  );
}
