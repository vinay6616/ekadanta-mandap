import React, { useState } from "react";
import { Copy, Check } from "lucide-react";
import { useContent } from "../context/ContentContext.jsx";
import { SectionHeading, Reveal } from "./Reveal.jsx";

export default function DonateSection() {
  const { content } = useContent();
  const d = content.donate;
  const [copied, setCopied] = useState(false);

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(d.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard may be blocked - ignore */
    }
  };

  const payeeAddress = d.upiId.trim();
  const payeeName = content.site.name.trim();
  const upiLink =
    `upi://pay?pa=${encodeURIComponent(payeeAddress)}` +
    `&pn=${encodeURIComponent(payeeName)}` +
    "&cu=INR";

  return (
    <section id="donate" className="max-w-6xl mx-auto px-6 py-20">
      <SectionHeading
        eyebrow="Support"
        title="Chip in for next year"
        description="Contributions support the pandal, decorations, prasadam, sound system, idol, and lucky draw gifts."
      />

      <Reveal>
        <div className="grid md:grid-cols-2 gap-8 items-center bg-white rounded-2xl border border-maroon-100 shadow-sm p-8">
          <div className="flex flex-col items-center">
            <img src={d.qrImage} alt="UPI QR" className="w-48 h-48 object-cover rounded-xl border border-maroon-100" />
            <p className="text-xs text-maroon-500 mt-3">{d.apps.join(" · ")}</p>
          </div>

          <div>
            <h3 className="text-xl font-bold text-maroon-900">Support {content.site.name}</h3>
            <p className="text-maroon-700/80 text-sm mt-1">
              Scan the QR code or use the UPI ID below from any UPI app.
            </p>

            <p className="text-xs text-maroon-500 mt-4">UPI ID</p>
            <div className="flex items-center gap-2 mt-1">
              <code className="px-3 py-2 bg-maroon-50 rounded-lg text-maroon-800 text-sm">{d.upiId}</code>
              <button onClick={copyUpi} className="p-2 rounded-lg bg-maroon-100 hover:bg-maroon-200 text-maroon-700">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            <a
              href={upiLink}
              className="inline-block mt-5 px-6 py-3 rounded-full bg-saffron-500 text-white font-semibold hover:bg-saffron-600 transition"
            >
              Donate via UPI
            </a>

            <div className="flex flex-wrap gap-2 mt-6">
              {d.purposes.map((p) => (
                <span key={p} className="text-xs px-3 py-1 rounded-full bg-maroon-50 text-maroon-700 border border-maroon-100">
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
