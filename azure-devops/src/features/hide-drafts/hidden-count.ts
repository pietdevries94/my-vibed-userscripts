/** The chip on the switch: how many drafts it hides while on, nothing while off. */
function hiddenCountChip(isHidden: boolean, hiddenCount: number): string | null {
  if (!isHidden) {
    return null;
  }
  return hiddenCount === 0 ? "None hidden" : `${hiddenCount} hidden`;
}

export { hiddenCountChip };
