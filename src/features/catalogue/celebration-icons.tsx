import { BadgeCheck, BookAudio, BookMarked, BookOpenCheck, BookOpenText, BookText, Church, CircleDot, Droplets, FileHeart, HandCoins, HandHeart, Handshake, Lamp, Moon, MoonStar, Scissors, Sparkles, Star, TreePine, Wine, Baby, BookHeart, BookOpen, BriefcaseBusiness, Cake, CalendarDays, DoorOpen, Flame, Gem, Gift, GlassWater, GraduationCap, Heart, HeartHandshake, House, Leaf, Music2 } from "lucide-react";

/** Haldi ceremonial paste bowl with spoon; original line art, not a food/soup glyph. */
function HaldiBowlIcon({size=16,strokeWidth=1.8}:{size?:number;strokeWidth?:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" data-haldi-paste-icon="true">
    <path d="M3.5 13.5h17c-.7 4.5-3.5 7-8.5 7s-7.8-2.5-8.5-7Z"/>
    <path d="M4 13.5c1.5-.9 2.8-2.8 4.8-3.4 1.5-.4 2.7.1 4 .6 1.4.5 2.8.5 4.1 1.2l2.5 1.6Z" fill="currentColor" fillOpacity=".14"/>
    <path d="M14.8 10.9 19.6 4.8c.5-.6 1.5-.4 1.8.2.3.5.2 1-.2 1.5l-5.1 5.3"/>
  </svg>;
}
/** Presentation allowlist matching the backend's stable celebration icon keys. */
const registry = {
  wedding: {label:"Wedding",icon:HeartHandshake},
  engagement: {label:"Engagement",icon:Gem},
  roka: {label:"Roka",icon:BadgeCheck},
  "shagun-tilak": {label:"Shagun / Tilak",icon:HandCoins},
  jaggo: {label:"Jaggo",icon:Lamp},
  chooda: {label:"Chooda",icon:CircleDot},
  "anand-karaj": {label:"Anand Karaj",icon:Handshake},
  nikah: {label:"Nikah",icon:FileHeart},
  "christian-wedding": {label:"Christian Wedding",icon:Church},
  haldi: {label:"Haldi",icon:HaldiBowlIcon},
  mehndi: {label:"Mehndi",icon:Leaf},
  sangeet: {label:"Ladies Sangeet",icon:Music2},
  reception: {label:"Reception",icon:GlassWater},
  birthday: {label:"Birthday",icon:Cake},
  anniversary: {label:"Anniversary",icon:Heart},
  "baby-shower": {label:"Baby Shower",icon:Baby},
  "naming-ceremony": {label:"Naming Ceremony",icon:BookHeart},
  housewarming: {label:"Housewarming",icon:House},
  graduation: {label:"Graduation",icon:GraduationCap},
  retirement: {label:"Retirement",icon:Gift},
  corporate: {label:"Corporate Event",icon:BriefcaseBusiness},
  havan: {label:"Havan",icon:Flame},
  "ramayan-path": {label:"Ramayan Path",icon:BookOpen},
  "griha-pravesh": {label:"Griha Pravesh",icon:DoorOpen},
  "satyanarayan-katha": {label:"Satyanarayan Katha",icon:BookOpenCheck},
  jagran: {label:"Jagran",icon:Moon},
  "bhagwat-katha": {label:"Bhagwat Katha",icon:BookText},
  mundan: {label:"Mundan",icon:Scissors},
  "akhand-path": {label:"Akhand Path",icon:BookMarked},
  "sukhmani-sahib-path": {label:"Sukhmani Sahib Path",icon:BookOpenText},
  gurpurab: {label:"Gurpurab (historical)",icon:Sparkles},
  "sikh-kirtan": {label:"Sikh Kirtan (At Home)",icon:BookAudio},
  aqiqah: {label:"Aqiqah",icon:HandHeart},
  "eid-gathering": {label:"Eid Gathering",icon:MoonStar},
  milad: {label:"Milad",icon:Star},
  baptism: {label:"Baptism",icon:Droplets},
  "first-communion": {label:"First Communion",icon:Wine},
  "christmas-gathering": {label:"Christmas Gathering",icon:TreePine},
} as const;
export type CelebrationIconKey=keyof typeof registry;
export const isCelebrationIconKey=(key:unknown):key is CelebrationIconKey=>typeof key==="string"&&Object.prototype.hasOwnProperty.call(registry,key);
export const celebrationIconOptions=Object.entries(registry).map(([value,item])=>({value,label:item.label}));

export function CelebrationIcon({iconKey,size=16}:{iconKey?:string;size?:number}) {
  const key=isCelebrationIconKey(iconKey)?iconKey:undefined;
  const Icon=key?registry[key].icon:CalendarDays;
  return <span className="catalogue-celebration-icon" data-celebration-icon={key??"generic"} aria-hidden="true"><Icon size={size} strokeWidth={1.8}/></span>;
}
