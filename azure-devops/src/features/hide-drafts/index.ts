import type { Feature } from "../../core/feature.ts";
import { hiddenCountChip } from "./hidden-count.ts";
import listSwitchStyle from "../../core/list-switch.css";
import { showDraftsHidden } from "./hidden-drafts.ts";
import { showListSwitch } from "../../core/list-switch.ts";
import style from "./style.css";
import switchStyle from "../../core/switch.css";

/** The switch on the lists. Off until the owner turns it on. */
const IS_HIDDEN_KEY = "hide-drafts-on";
const HIDE_DRAFTS_SWITCH = {
  className: "fix-ado-hide-drafts-switch",
  label: "Hide drafts",
  rank: 1,
};

const hideDrafts: Feature = {
  change: { kind: "new", version: "1.33.0" },
  description: "A Hide drafts switch on the lists, with a chip that counts the drafts it hides.",
  id: "hide-drafts",
  name: "Hide drafts",
  start({ document }) {
    let isHidden = GM_getValue<boolean>(IS_HIDDEN_KEY, false);
    let isList = false;

    function show(): void {
      const hiddenCount = showDraftsHidden(document, isList && isHidden);
      showListSwitch(
        document,
        HIDE_DRAFTS_SWITCH,
        isList
          ? { chip: hiddenCountChip(isHidden, hiddenCount), isOn: isHidden, onToggle: toggle }
          : null,
      );
    }

    function toggle(): void {
      isHidden = !isHidden;
      GM_setValue(IS_HIDDEN_KEY, isHidden);
      show();
    }

    return {
      sync({ page }) {
        isList = page.kind === "pull-request-list" || page.kind === "pull-request-inbox";
        show();
      },
    };
  },
  styles: [switchStyle, listSwitchStyle, style],
};

export { hideDrafts };
