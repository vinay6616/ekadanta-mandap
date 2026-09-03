import React from "react";
import { MapPin, Phone, Mail } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";

export default function FindUsSection() {
  const { content } = useContent();
  const c = content.contact;

  return (
    <section id="find-us" className="bg-maroon-50/60 py-20">
      <div className="max-w-6xl mx-auto px-6">
        <SectionHeading
          eyebrow="Find Us"
          title={c.heading}
          description="Visit the pandal or reach out to the team for celebration updates and contributions."
        />

        <Reveal>
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-maroon-100 p-6 shadow-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-maroon-700 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-maroon-900">{content.site.name}</h4>
                  {c.addressLines.map((line, i) => (
                    <p key={i} className="text-sm text-maroon-700/80">{line}</p>
                  ))}
                  {c.mapLink && (
                    <a href={c.mapLink} target="_blank" rel="noreferrer" className="text-sm font-semibold text-saffron-600 mt-2 inline-block">
                      Open in Google Maps
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-maroon-100 p-6 shadow-sm">
              <h4 className="font-semibold text-maroon-900 mb-3">Contact Us</h4>
              <div className="space-y-2">
                {c.phones.map((p) => (
                  <a key={p} href={`tel:${p}`} className="flex items-center gap-2 text-sm text-maroon-700 hover:text-maroon-900">
                    <Phone className="w-4 h-4" /> {p}
                  </a>
                ))}
                {c.email && (
                  <a href={`mailto:${c.email}`} className="flex items-center gap-2 text-sm text-maroon-700 hover:text-maroon-900">
                    <Mail className="w-4 h-4" /> {c.email}
                  </a>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
