import React from "react";
import { motion } from "framer-motion";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";

export default function AuctionSection() {
  const { content } = useContent();
  const auctions = content.auctions || [];

  return (
    <section id="auction" className="bg-maroon-50/60 py-20">
      <div className="max-w-6xl mx-auto px-6">
        <SectionHeading
          eyebrow="Auction"
          title="Laddu Auction"
          description="The laddu auction highlighted as its own story, with the winning bid and winner details easy to scan."
        />

        <div className="space-y-6">
          {auctions.map((a, i) => (
            <Reveal key={a.id} delay={(i % 3) * 0.08}>
              <motion.div
                whileHover={{ y: -4 }}
                className="grid md:grid-cols-2 gap-0 rounded-2xl overflow-hidden border border-maroon-100 bg-white shadow-sm"
              >
                <img src={a.coverImage} alt={`Laddu auction ${a.year}`} className="w-full h-64 md:h-full object-cover" />
                <div className="p-8 flex flex-col justify-center">
                  <p className="text-maroon-500 font-medium">{a.year}</p>
                  <h3 className="text-4xl font-extrabold text-maroon-900 mt-1">{a.amount}</h3>
                  <p className="text-maroon-700 mt-1">Won by {a.wonBy || "—"}</p>
                  <p className="text-maroon-700/80 mt-4 text-sm leading-relaxed">{a.description}</p>
                </div>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
