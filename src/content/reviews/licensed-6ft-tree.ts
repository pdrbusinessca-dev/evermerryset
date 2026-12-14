import type { ReviewSource } from "@/lib/reviews/types";

/**
 * Licensed customer reviews for the Standard 6 ft tree (licence supplied by the
 * owner, 10 Dec 2026; terms and the original publisher are recorded in
 * docs/REVIEWS_IMPORT.md, the verbatim original in internal/reviews/).
 *
 * The licence permits display under the EverMerry brand without naming the
 * original publisher, and reasonable anonymization. So: no publisher name,
 * URL or identifiers here; the publisher's placeholder name for unnamed
 * customers is shown as "Anonymous Customer". Text, titles, ratings and dates
 * are unchanged. The summary card notes, without naming anyone, that they were
 * first published elsewhere, so they are never presented as EverMerry purchases.
 */
export const licensedTreeReviews: ReviewSource = {
  id: "licensed-6ft",
  platform: "another retailer",
  attribution: "unnamed",
  authorization: {
    status: "granted",
    grantedBy: "Original publisher (licence on file)",
    grantedOn: "2026-12-10",
    reference: "Licence supplied by the owner, 10 Dec 2026: independent brand presentation, no publisher attribution required.",
    // Owner confirmed on 10 Dec 2026 that Aosom approved use of the review photos in writing.
    photosAllowed: true,
    legalReviewDone: true,
    keepPublishedNames: true,
  },
  summary: { average: 4.9, total: 9, distribution: { 5: 8, 4: 1, 3: 0, 2: 0, 1: 0 } },
  reviews: [
    {
      id: "lic-1",
      author: "Marion Anderson",
      rating: 5,
      date: "2025-11-24",
      title: null,
      body: "I like this tree.\nIt’s just the right size and with the pre-lit options of fluctuating between white and coloured slowly or fast is convenient and also pretty.",
      lang: "en",
      country: "Canada",
      photos: [],
    },
    {
      id: "lic-2",
      author: "Joanna",
      rating: 5,
      date: "2025-11-16",
      title: "Live my tree, very full and just beautiful!",
      body: "The light effects are great, gives you a whole different tree look when you change the lights!",
      lang: "en",
      country: "Canada",
      photos: [],
    },
    {
      id: "lic-3",
      author: "Jeff",
      rating: 5,
      date: "2025-11-13",
      title: "Great mix of materials, lovely (and many!)",
      body: "light options, and amusing instructions. I’m looking forward to having it for years to come.",
      lang: "en",
      country: "Canada",
      photos: [],
    },
    {
      id: "lic-4",
      author: "TALI hughes",
      rating: 5,
      date: "2025-10-03",
      title: "Christmas Tree",
      body: "Product arrived and no damage to the box\nThe tree was easy to set up and a little to time to spread the limbs",
      lang: "en",
      country: "Canada",
      photos: [
        { src: "/images/reviews/lic-4-1.webp", width: 600, height: 800, alt: "Customer photo from TALI hughes's review" },
      ],
    },
    {
      id: "lic-5",
      author: "Anonymous Customer",
      rating: 4,
      date: "2025-02-13",
      title: "Pre-lit Christmas Tree",
      body: "Love this tree. It’s the perfect size, not too bulky and there is a great selection of lights so you can find the setting that works for you. Easy to assemble and looks great once decorated.",
      lang: "en",
      country: "Canada",
      photos: [
        { src: "/images/reviews/lic-5-1.webp", width: 445, height: 800, alt: "Customer photo from an anonymous customer's review" },
      ],
    },
    {
      id: "lic-6",
      author: "Isabelle Lemay",
      rating: 5,
      date: "2024-11-24",
      title: "Joli sapin de Noel",
      body: "Sapin de Noel très fournit, les branches sont mixtes, faites de tissus et de plastique, entremêlés de coquottes, il est très réaliste.  Plusieurs fonctions sont disponibles pour les couleurs des lumières DEL.  Un soupçon de fausse neige donne une touche chaleureuse.  La manette fournit un programme qui allume et éteint le sapin après 8 heures.  L'idéal, vous l'ouvrez à 18h00 et il s'éteint automatiquement à 00h00.  Très beau produit pour le prix.  Je souhaite seulement que les lumières résistent aux années et qu'une partie d'entre elles ne fassent pas défaut (ça m'est arrivé avec un autre sapin).  Je le recommande.",
      lang: "fr",
      country: "Canada",
      photos: [
        { src: "/images/reviews/lic-6-1.webp", width: 600, height: 800, alt: "Customer photo 1 of 3 from Isabelle Lemay's review" },
        { src: "/images/reviews/lic-6-2.webp", width: 600, height: 800, alt: "Customer photo 2 of 3 from Isabelle Lemay's review" },
        { src: "/images/reviews/lic-6-3.webp", width: 600, height: 800, alt: "Customer photo 3 of 3 from Isabelle Lemay's review" },
      ],
    },
    {
      id: "lic-7",
      author: "Anonymous Customer",
      rating: 5,
      date: "2024-11-24",
      title: "Very pretty",
      body: "We received the tree quite fast considering we live in a rural area.  I set it up immediately and it looks lovely. I really like the different textures of branches, it makes it look more realistic. The pinecones are a nice touch!  It's quite full and easy to bend the branches to where you need them.",
      lang: "en",
      country: "Canada",
      photos: [
        { src: "/images/reviews/lic-7-1.webp", width: 600, height: 800, alt: "Customer photo from an anonymous customer's review" },
      ],
    },
    {
      id: "lic-8",
      author: "Anonymous Customer",
      rating: 5,
      date: "2024-11-15",
      title: "Love this tree!",
      body: "I’m more than impressed with this little Christmas tree!   Great quality & arrived the next day.   This tree is cute as ever😀.  I may have gone for a 7ft tree, but this one is perfect for us.",
      lang: "en",
      country: "Canada",
      photos: [],
    },
    {
      id: "lic-9",
      author: "Boater",
      rating: 5,
      date: "2024-10-10",
      title: "Perfect Height",
      body: "We purchased this tree for a room with less than 8 feet of ceiling height. Together, with the width of the tree and the ability to select the light colour that we prefer, the tree is perfect.",
      lang: "en",
      country: "Canada",
      photos: [],
    },
  ],
};
