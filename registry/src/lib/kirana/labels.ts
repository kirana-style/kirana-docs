export const LABELS = {
  breadcrumb: {
    label: "breadcrumb",
    more: "More",
  },
  calendar: {
    navigation: "Navigation bar",
    previousMonth: "Go to the Previous Month",
    nextMonth: "Go to the Next Month",
    monthDropdown: "Choose the Month",
    yearDropdown: "Choose the Year",
    weekNumberHeader: "Week Number",
    weekNumber: (week: number) => `Week ${week}`,
  },
  carousel: {
    carousel: "carousel",
    slide: "slide",
    previous: "Previous slide",
    next: "Next slide",
  },
  codeBlock: {
    copy: "Copy",
    copied: "Copied",
  },
  colorPicker: {
    content: "Colour picker",
    area: "Colour",
    hue: "Hue",
    alpha: "Alpha",
    hex: "Hex",
    red: "Red",
    green: "Green",
    blue: "Blue",
    saturation: "Saturation",
    lightness: "Lightness",
    eyeDropper: "Pick a colour from the screen",
    format: "Change the format",
    areaThumb: "2D slider",
  },
  combobox: {
    clear: "Clear",
  },
  command: {
    title: "Command Palette",
    description: "Search for a command to run...",
    list: "Suggestions",
    search: "Search",
  },
  copyButton: {
    copy: "Copy",
    copied: "Copied",
  },
  dialog: {
    close: "Close",
  },
  editable: {
    edit: "Edit",
    save: "Save",
    cancel: "Cancel",
  },
  fileUpload: {
    remove: (file: string) => `Remove ${file}`,
    clear: "Remove all",
  },
  jsonRender: {
    carousel: "Cards",
    selectPlaceholder: "Select…",
  },
  messageScroller: {
    label: "Messages",
    scrollToStart: "Scroll to start",
    scrollToEnd: "Scroll to end",
  },
  pagination: {
    label: "pagination",
    previous: "Previous",
    previousLabel: "Go to previous page",
    next: "Next",
    nextLabel: "Go to next page",
    more: "More pages",
  },
  questionnaire: {
    previous: "Previous",
    skip: "Skip",
    next: "Next",
    submit: "Submit",
    progressLabel: "Questionnaire progress",
    progress: (current: number, total: number) =>
      `Question ${current} of ${total}`,
    requiredError: "Choose an answer to continue.",
    optionalError: "Choose an answer or skip this question.",
  },
  rating: {
    item: (value: number, count: number) => `${value} of ${count}`,
  },
  sheet: {
    close: "Close",
  },
  sidebar: {
    mobileTitle: "Sidebar",
    mobileDescription: "Displays the mobile sidebar.",
    toggle: "Toggle Sidebar",
  },
  spinner: {
    label: "Loading",
  },
  tagsInput: {
    remove: (tag: string) => `Remove ${tag}`,
    edit: (tag: string) => `Edit ${tag}`,
    clear: "Remove all",
  },
  toast: {
    close: "Close toast",
    label: "Notifications",
  },
  tour: {
    previous: "Back",
    next: "Next",
    done: "Done",
    close: "Close",
    progress: (current: number, total: number) => `${current} of ${total}`,
  },
}

/** Every component's labels: a string, or a function of what the string names. */
export type Labels = typeof LABELS

/** A project's own labels: any component, any of its strings, the rest left as they are. */
export type LabelOverrides = {
  readonly [Component in keyof Labels]?: Partial<Labels[Component]>
}

/** `labels` with `overrides` over them, string by string; a string left `undefined` is kept. */
export function withLabels(labels: Labels, overrides: LabelOverrides): Labels {
  const merged: Record<string, Record<string, unknown>> = { ...labels }
  for (const [component, strings] of Object.entries(overrides)) {
    if (!strings) continue
    const own = { ...merged[component] }
    for (const [key, value] of Object.entries(strings))
      if (value !== undefined) own[key] = value
    merged[component] = own
  }
  return merged as Labels
}
