// This is the STARTING content. Once the admin edits anything from the
// /admin dashboard, the edited copy is saved to the browser's
// localStorage and this file is no longer used (until someone clears
// storage or clicks "Reset to defaults" in the admin panel).
//
// Replace the placeholder text/images below with your own group's info,
// or just leave it and edit everything from /admin after first deploy.

const PLACEHOLDER_IMG =
  "https://images.unsplash.com/photo-1600&auto=format&fit=crop"; // swap with your own

export const defaultContent = {
  site: {
    name: "Your Group Name",
    logo: "", // square logo image (data URL or hosted URL)
    instagram: "https://www.instagram.com/",
  },

  hero: {
    locationLine: "Your Village, District, PIN",
    kicker: "Ganesh Chaturthi community archive",
    tagline:
      "A youth group celebrating Ganesh Chaturthi every year with idols, immersion, lucky draws, and community memories.",
    bgImage: PLACEHOLDER_IMG,
    eventDateISO: "2027-09-06T06:00:00", // used for the countdown timer
    eventLabel: "Ganesh Chaturthi 2027",
  },

  idols: [
    {
      id: "idol-1",
      year: "2026",
      date: "14 Sep 2026",
      donor: "Add donor name",
      status: "upcoming", // "upcoming" | "past"
      coverImage: PLACEHOLDER_IMG,
      images: [],
      videos: [],
    },
  ],

  nimarjanam: [
    {
      id: "nim-1",
      year: "2026",
      note: "Photos and videos from the send-off.",
      coverImage: PLACEHOLDER_IMG,
      images: [],
      videos: [],
    },
  ],

  auctions: [
    {
      id: "auc-1",
      year: "2026",
      amount: "Rs. 0",
      wonBy: "",
      coverImage: PLACEHOLDER_IMG,
      description:
        "The auction contribution helps carry the celebration forward - supporting setup, decorations, prizes, and prasadam.",
    },
  ],

  gang: [PLACEHOLDER_IMG, PLACEHOLDER_IMG, PLACEHOLDER_IMG, PLACEHOLDER_IMG],
  gangVideos: [],

  members: [
    { id: "m1", name: "Name", role: "Role", photo: PLACEHOLDER_IMG },
  ],

  donate: {
    qrImage: PLACEHOLDER_IMG,
    upiId: "yourid@upi",
    apps: ["PhonePe", "Google Pay", "Paytm", "BHIM"],
    purposes: [
      "Ganesh Idol",
      "Pandal",
      "Decorations",
      "Sound System",
      "Prasadam",
      "Lucky Draw Gifts",
    ],
  },

  contact: {
    heading: "Your Village, PIN",
    addressLines: ["Your Village", "Mandal, District", "State, PIN"],
    mapLink: "https://maps.google.com",
    phones: [],
    email: "youremail@example.com",
  },

  footer: {
    year: "2026",
  },
};
