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
                <div className="p-8 flex flex-col justify-center gap-3">
                  <h3 className="text-4xl font-extrabold text-maroon-900">{a.amount}</h3>
                  <div className="rounded-xl border border-saffron-400/60 bg-saffron-400/15 px-5 py-4">
                    <p className="text-maroon-500 font-medium">{a.year}</p>
                    <p className="text-maroon-700">Won by {a.wonBy || "—"}</p>
                    <p className="text-maroon-700/80 mt-2 text-sm leading-relaxed">{a.description}</p>
                  </div>
                </div>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
