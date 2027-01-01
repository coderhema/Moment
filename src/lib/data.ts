export type SectionId = "overview" | "galleries" | "attendees" | "qr" | "storage" | "settings";

export type Photo = {
  id: string;
  src: string;
  alt: string;
  title: string;
  location: string;
  time: string;
  camera: string;
  width: number;
  height: number;
};

export type MomentEvent = {
  id: string;
  title: string;
  date: string;
  venue: string;
  photos: number;
  downloads: number;
  guests: number;
  status: "Collecting" | "Delivered";
  storage: string;
};

export const photographer = { id: "usr_maya_okafor_024", name: "Maya Okafor", studio: "Maya Okafor Studio" };

export const events: MomentEvent[] = [
  { id: "evt_mara_jon_2027", title: "Mara & Jon", date: "June 14, 2027", venue: "The Old Dairy, Hackney", photos: 684, downloads: 148, guests: 92, status: "Collecting", storage: "18.4 GB" },
  { id: "evt_northline_2027", title: "Northline summer social", date: "July 8, 2027", venue: "The Truman Brewery", photos: 412, downloads: 87, guests: 156, status: "Collecting", storage: "11.2 GB" },
  { id: "evt_amelia_2027", title: "Amelia's garden party", date: "May 23, 2027", venue: "Richmond, London", photos: 238, downloads: 204, guests: 48, status: "Delivered", storage: "6.8 GB" },
];

export const photos: Photo[] = [
  { id: "p01", src: "/photos/photo-1.jpg", alt: "A bride and groom walking together outdoors", title: "The first walk", location: "Walled garden", time: "4:18 pm", camera: "35 mm · f/2.8", width: 900, height: 600 },
  { id: "p02", src: "/photos/photo-2.jpg", alt: "Newlyweds embracing during their ceremony", title: "Just married", location: "The courtyard", time: "3:42 pm", camera: "50 mm · f/1.8", width: 900, height: 600 },
  { id: "p03", src: "/photos/photo-3.jpg", alt: "Friends celebrating under warm evening lights", title: "After sunset", location: "Main lawn", time: "8:26 pm", camera: "24 mm · f/2.0", width: 900, height: 600 },
  { id: "p04", src: "/photos/photo-4.jpg", alt: "A wedding ceremony surrounded by greenery", title: "Among the trees", location: "Walled garden", time: "3:16 pm", camera: "35 mm · f/4.0", width: 900, height: 600 },
  { id: "p05", src: "/photos/photo-5.jpg", alt: "A joyful gathering with guests raising their glasses", title: "A toast to you", location: "Long barn", time: "6:04 pm", camera: "35 mm · f/2.8", width: 900, height: 600 },
  { id: "p06", src: "/photos/photo-6.jpg", alt: "Guests sharing a lively outdoor celebration", title: "All your people", location: "Main lawn", time: "7:51 pm", camera: "24 mm · f/2.8", width: 900, height: 600 },
  { id: "p07", src: "/photos/photo-7.jpg", alt: "A couple taking a quiet moment together", title: "A quiet minute", location: "Orchard path", time: "5:33 pm", camera: "85 mm · f/1.8", width: 900, height: 600 },
  { id: "p08", src: "/photos/photo-8.jpg", alt: "Wedding guests mingling in the afternoon", title: "Old friends", location: "The courtyard", time: "4:56 pm", camera: "50 mm · f/2.0", width: 900, height: 600 },
  { id: "p09", src: "/photos/photo-9.jpg", alt: "An outdoor wedding table laid for dinner", title: "Dinner is served", location: "Long barn", time: "6:24 pm", camera: "35 mm · f/4.0", width: 900, height: 600 },
  { id: "p10", src: "/photos/photo-10.jpg", alt: "The couple walking in the golden afternoon", title: "Golden hour", location: "Orchard path", time: "7:12 pm", camera: "85 mm · f/2.0", width: 900, height: 600 },
  { id: "p11", src: "/photos/photo-11.jpg", alt: "Guests enjoying the evening celebration", title: "Into the evening", location: "Main lawn", time: "8:48 pm", camera: "24 mm · f/2.0", width: 900, height: 600 },
  { id: "p12", src: "/photos/photo-12.jpg", alt: "A candid moment during the wedding reception", title: "In good company", location: "Long barn", time: "6:47 pm", camera: "50 mm · f/2.8", width: 900, height: 600 },
  { id: "p13", src: "/photos/photo-13.jpg", alt: "A wedding couple surrounded by friends", title: "Together, always", location: "The courtyard", time: "7:38 pm", camera: "35 mm · f/2.8", width: 900, height: 600 },
  { id: "p14", src: "/photos/photo-14.jpg", alt: "A lively wedding reception with warm lighting", title: "One more song", location: "Long barn", time: "9:15 pm", camera: "24 mm · f/2.0", width: 900, height: 600 },
  { id: "p15", src: "/photos/photo-15.jpg", alt: "Guests talking and laughing at the reception", title: "The best stories", location: "The courtyard", time: "5:48 pm", camera: "50 mm · f/2.0", width: 900, height: 600 },
  { id: "p16", src: "/photos/photo-16.jpg", alt: "A couple celebrating at their wedding", title: "The beginning", location: "Walled garden", time: "3:58 pm", camera: "35 mm · f/2.8", width: 900, height: 600 },
];

export const attendees = [
  { id: "att_elena_moss_104", name: "Elena Moss", relation: "Family", activity: "12 downloads", avatarId: "att_elena_moss_104" },
  { id: "att_theo_bennett_208", name: "Theo Bennett", relation: "Wedding party", activity: "8 downloads", avatarId: "att_theo_bennett_208" },
  { id: "att_priya_shah_317", name: "Priya Shah", relation: "Friend", activity: "6 downloads", avatarId: "att_priya_shah_317" },
  { id: "att_daniel_kim_412", name: "Daniel Kim", relation: "Friend", activity: "3 downloads", avatarId: "att_daniel_kim_412" },
  { id: "att_annie_walsh_529", name: "Annie Walsh", relation: "Family", activity: "Viewed 18 photos", avatarId: "att_annie_walsh_529" },
];
