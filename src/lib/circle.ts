/** Asili Circle tiers and the ways points are earned, as implemented. Shared by the Circle page and the NFC passport. */
export const TIERS = [
  { name: "Bronze", min: 0, perk: "Basic rewards and welcome discount" },
  { name: "Silver", min: 500, perk: "Early access and exclusive designs" },
  { name: "Gold", min: 1000, perk: "VIP benefits and cultural experiences" },
  { name: "Heritage", min: 2000, perk: "Artisan visits and special events" }
];

/** What the platform actually pays out for, as implemented. */
export const WAYS_TO_EARN = [
  { name: "First tap", how: "Activate a bracelet you own for the first time.", points: 100 },
  { name: "Share your story", how: "Share your bracelet's passport link.", points: 50 },
  { name: "Refer a friend", how: "Bring someone new to Mkenya Asili.", points: 100 }
];
