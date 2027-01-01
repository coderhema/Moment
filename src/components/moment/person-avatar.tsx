import { PetalsAvatar } from "@winkfold/avatars/petals";

export function PersonAvatar({ id, size = 40 }: { id: string; size?: number }) {
  return <PetalsAvatar name={id} size={size} motion="hover" interactive aria-hidden="true" />;
}
