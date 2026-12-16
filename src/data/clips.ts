// Add a clip by putting a file in public/media and listing it here.
export type Clip = {
  title: string;
  kind: "audio" | "video";
  src: string;
};

export const clips: Clip[] = [
  {
    title: "Soft tone",
    kind: "audio",
    src: "/media/soft-tone.wav",
  },
  {
    title: "Flower",
    kind: "video",
    src: "/media/flower.mp4",
  },
];
