export const ASSETS = "https://res.cloudinary.com/dzermguc/image/upload/anther";
export const openStudio = () => location.assign("/studio");

export type Line = { img: string; text: string };

export const LINES: Line[] = [
  { img: "bloom", text: "Add a guest, drop in their photos, show them one code" },
  { img: "beetle", text: "They scan it, and the small details are theirs too" },
  { img: "xray", text: "Each code opens only that guest's gallery" },
  { img: "rain", text: "No app to install and no account to make" },
];

export const PICTURES = [
  { img: "poppy", name: "Golden hour", line: "Send the portraits while everyone is still at the party" },
  { img: "glasshouse", name: "After dark", line: "Late shots go to the same code, ready whenever they look" },
  { img: "tulip", name: "Send off", line: "Guests save one picture, or all of them at once" },
];
