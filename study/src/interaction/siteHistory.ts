// An embedded demo can add its own history entries (even a #top link).
// A site's return control targets the parent page's entry, while the
// browser's own Back button remains free to navigate inside the demo.
export function backWithinSite(steps = 1) {
  const nav = window.navigation;
  const current = nav?.currentEntry;
  const target = current && nav.entries()[current.index - steps];
  if (!current || !target?.sameDocument) {
    history.go(-steps);
    return;
  }
  void nav.traverseTo(target.key).finished?.catch(() => {
    if (nav.currentEntry?.key === current.key) history.go(-steps);
  });
}
