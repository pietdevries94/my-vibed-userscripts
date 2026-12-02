import type { Feature } from "../../core/feature.ts";
import { showInitialsOnAvatars } from "../../pull-requests/avatars.ts";
import style from "./style.css";

const avatarInitials: Feature = {
  change: { kind: "new", version: "1.7.2" },
  description: "Shows initials in a colour per person.",
  // The key of the earlier menu setting, so the owner's choice stays.
  id: "avatar-initials",
  isOffByDefault: true,
  name: "Initials on avatars",
  start: ({ document }) => ({
    sync() {
      showInitialsOnAvatars(document);
    },
  }),
  styles: [style],
};

export { avatarInitials };
