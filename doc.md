# Build a Local Prompt Manager

Build a complete **Prompt Manager web application** using only:

* HTML5
* CSS3
* Vanilla JavaScript
* Browser LocalStorage

Do NOT use:

* React
* Vue
* Angular
* TypeScript
* Node.js
* Express
* Supabase
* Firebase
* Any backend
* Any database
* Any CSS framework

The application must run by simply opening `index.html` in a browser.

---

# 1. Project Goal

Create a modern tool where I can save, organize, search, edit, copy, favorite, and manage my AI prompts.

All data must be stored only in the browser using `localStorage`.

The application should feel like a modern productivity application such as Notion, Raycast, Linear, or a code snippet manager.

---

# 2. Project Structure

Create this structure:

```text
prompt-manager/
│
├── index.html
│
├── css/
│   ├── style.css
│   ├── components.css
│   └── responsive.css
│
├── js/
│   ├── app.js
│   ├── storage.js
│   ├── prompts.js
│   ├── search.js
│   ├── filters.js
│   └── theme.js
│
└── assets/
    └── icons/
```

Keep the JavaScript organized and readable.

Do not put the entire application into one huge JavaScript file.

---

# 3. Main Layout

Create a desktop-first productivity dashboard.

Layout:

```text
┌───────────────────────────────────────────────────────────────┐
│ PromptVault                       Search        Theme   + New │
├──────────────┬────────────────────────────────────────────────┤
│              │                                                │
│ All Prompts  │  My Prompts                                    │
│ Favorites    │                                                │
│ Recent       │  Search / Filters / Sort                       │
│              │                                                │
│ Categories   │  Prompt Cards                                  │
│ Coding       │                                                │
│ Design       │  [ Card ] [ Card ] [ Card ]                    │
│ Writing      │                                                │
│ Study        │  [ Card ] [ Card ] [ Card ]                    │
│ AI           │                                                │
│              │                                                │
│ + Category   │                                                │
└──────────────┴────────────────────────────────────────────────┘
```

---

# 4. Header

Create a clean top header.

Left:

* App logo/icon
* App name: `SmartP`

Center/right:

* Search input
* Light/Dark theme button
* `+ New Prompt` button

The `+ New Prompt` button should be visually prominent.

---

# 5. Sidebar

Create a left sidebar.

Navigation:

* All Prompts
* Favorites
* Recent

Categories section:

* Coding
* Design
* Writing
* Study
* AI
* Other

Allow users to create their own category.

Include:

`+ Add Category`

Clicking a category filters the displayed prompts.

Show the number of prompts beside categories when possible.

Example:

```text
Coding       12
Design        5
Study         8
```

---

# 6. Main Prompt Area

At the top of the main content show:

Title:

`My Prompts`

Display total number of prompts.

Example:

`24 prompts`

Under the title include controls:

* Search
* Category filter
* Favorite filter
* Sort dropdown
* Grid/List view toggle

Sort options:

* Newest
* Oldest
* Recently Updated
* A-Z
* Z-A

---

# 7. Prompt Cards

Display saved prompts as responsive cards.

Each card should contain:

* Category badge
* Favorite star button
* Three-dot menu
* Prompt title
* Short preview of prompt text
* Tags
* Updated date
* Copy button

Example:

```text
┌─────────────────────────────────────┐
│ Coding                         ★ ⋮ │
│                                     │
│ Build SaaS Landing Page             │
│                                     │
│ Create a modern responsive SaaS     │
│ landing page using HTML...          │
│                                     │
│ #HTML  #CSS  #Claude                │
│                                     │
│ Updated Aug 29             Copy     │
└─────────────────────────────────────┘
```

Hovering over the card should create a subtle elevation animation.

Clicking the card should open the full prompt detail.

---

# 8. Create Prompt Modal

Clicking `+ New Prompt` should open a modal.

Fields:

## Title

Required text input.

## Description

Optional short description.

## Category

Dropdown.

## Platform

Dropdown with:

* ChatGPT
* Claude
* Gemini
* Midjourney
* Other

## Tags

Allow users to add multiple tags.

Example:

```text
HTML
CSS
Claude
UI
```

Press Enter to add a tag.

Tags should appear as removable chips.

## Prompt Content

Large textarea.

This is the main prompt.

## Notes

Optional textarea.

Used for personal notes about the prompt.

## Favorite

Checkbox or star toggle.

Buttons:

* Cancel
* Save Prompt

Validate required fields before saving.

---

# 9. Edit Prompt

The user must be able to edit any saved prompt.

Use the same modal as Create Prompt.

When editing:

* Automatically load existing data.
* Change button text to `Update Prompt`.
* Preserve the prompt ID.
* Update the `updatedAt` timestamp.

---

# 10. Delete Prompt

Allow deleting prompts.

When Delete is clicked, show a confirmation dialog:

```text
Delete this prompt?

This action cannot be undone.

Cancel     Delete
```

Do not delete immediately without confirmation.

---

# 11. Prompt Detail View

Clicking a card opens a detailed modal or panel.

Show:

* Title
* Category
* Platform
* Tags
* Favorite status
* Full prompt content
* Notes
* Created date
* Updated date

Actions:

* Copy Prompt
* Edit
* Favorite
* Delete

The prompt content should be easy to read and copy.

---

# 12. Copy Prompt Feature

Every prompt card and prompt detail page must have a Copy button.

Use:

```js
navigator.clipboard.writeText(...)
```

After copying show a temporary toast:

`Prompt copied!`

The toast should automatically disappear.

---

# 13. Search

Create real-time search.

Search across:

* Title
* Description
* Prompt content
* Tags
* Category
* Platform

Search should update results while typing.

Do not require pressing Enter.

If no results are found show:

```text
No prompts found.

Try another search or create a new prompt.
```

---

# 14. Favorites

Each prompt has:

```js
favorite: true / false
```

Clicking the star should immediately update LocalStorage.

Sidebar `Favorites` should show only favorite prompts.

---

# 15. Recent Prompts

Track when a prompt was last opened.

Add:

```js
lastOpenedAt
```

When the user opens a prompt, update this value.

The `Recent` section should display recently opened prompts sorted by newest `lastOpenedAt`.

---

# 16. LocalStorage

Use LocalStorage only.

Store prompts under:

```js
promptVault_prompts
```

Store categories under:

```js
promptVault_categories
```

Store settings under:

```js
promptVault_settings
```

Example prompt object:

```js
{
  id: "unique-id",
  title: "Build SaaS Landing Page",
  description: "Frontend landing page prompt",
  content: "You are an expert frontend developer...",
  category: "Coding",
  platform: "Claude",
  tags: ["HTML", "CSS", "UI"],
  favorite: true,
  notes: "Works well for Claude Code.",
  createdAt: "2026-08-29T10:00:00.000Z",
  updatedAt: "2026-08-29T10:00:00.000Z",
  lastOpenedAt: null
}
```

Use JSON serialization:

```js
JSON.stringify()
JSON.parse()
```

Create reusable functions such as:

```js
getPrompts()
savePrompts()
addPrompt()
updatePrompt()
deletePrompt()
toggleFavorite()
```

Never duplicate LocalStorage logic across multiple files.

---

# 17. Unique IDs

Do not use array indexes as IDs.

Use:

```js
crypto.randomUUID()
```

Provide a fallback if necessary.

---

# 18. Categories

Default categories:

```text
Coding
Design
Writing
Study
AI
Other
```

Users should be able to:

* Create category
* Rename category
* Delete category

If deleting a category that contains prompts, move those prompts to:

`Other`

Do not delete the prompts.

---

# 19. Import / Export

Add a Settings area or menu.

## Export

Allow exporting all prompts and categories as a JSON file.

Example filename:

```text
promptvault-backup-2026-08-29.json
```

The exported JSON should contain:

```js
{
  version: 1,
  prompts: [],
  categories: [],
  exportedAt: "..."
}
```

## Import

Allow importing a previous PromptVault JSON backup.

Before replacing data show confirmation.

Also validate that the JSON has the expected structure.

---

# 20. Dark Mode

Support:

* Light mode
* Dark mode

Save the selected theme in LocalStorage.

On reload, restore the user's theme.

Use CSS variables.

Example:

```css
:root {
  --background: #f7f8fc;
  --surface: #ffffff;
  --text-primary: #171923;
  --text-secondary: #667085;
}

[data-theme="dark"] {
  --background: #0f1117;
  --surface: #181b24;
  --text-primary: #f5f7fa;
  --text-secondary: #9ca3af;
}
```

---

# 21. Design Style

Use a clean modern productivity UI.

Light mode:

```text
Background: #F6F7FB
Cards: #FFFFFF
Sidebar: #FFFFFF
Primary text: #191B23
Secondary text: #667085
Primary accent: #6C5CE7
Borders: #E7E9F0
```

Dark mode:

```text
Background: #0F1117
Sidebar: #141720
Cards: #191D27
Primary text: #F5F7FA
Secondary text: #98A2B3
Borders: #292E3B
Accent: #8B7CF6
```

Use:

* 12–16px card radius
* Soft borders
* Very subtle shadows
* Smooth transitions
* Clean typography
* Plenty of spacing
* Minimal visual clutter

Do not make the design overly colorful.

---

# 22. Typography

Use a modern system font stack.

Example:

```css
font-family:
  Inter,
  -apple-system,
  BlinkMacSystemFont,
  "Segoe UI",
  sans-serif;
```

Do not require external font downloads.

---

# 23. Icons

Do not use an icon framework.

Use:

* Inline SVG icons
  or
* Simple Unicode when appropriate.

Keep icon style consistent.

Icons needed:

* Search
* Plus
* Star
* Edit
* Trash
* Copy
* Grid
* List
* Moon
* Sun
* Menu
* More
* Download
* Upload

---

# 24. Responsive Design

Make the application responsive.

Desktop:

```text
Sidebar + Main Content
```

Tablet:

```text
Smaller sidebar + Main Content
```

Mobile:

Sidebar becomes a slide-out drawer.

Mobile header:

```text
☰   PromptVault       Search   +
```

Prompt cards become one column.

The Create/Edit modal should become nearly full-screen on mobile.

---

# 25. Empty State

When there are no prompts, show a polished empty state:

```text
No prompts yet

Save your favorite AI prompts and keep
everything organized in one place.

+ Create your first prompt
```

---

# 26. Toast Notifications

Create reusable toast notifications.

Examples:

```text
Prompt saved
Prompt updated
Prompt copied
Prompt deleted
Category created
Backup exported
Backup imported
```

Use small animated notifications in the bottom-right corner.

---

# 27. Keyboard Shortcuts

Add simple useful shortcuts.

```text
Ctrl/Cmd + K
Focus search

Ctrl/Cmd + N
Create new prompt

Escape
Close modal
```

Do not interfere with browser default behavior unnecessarily.

---

# 28. Prompt Variables

Add support for reusable variables inside prompts.

Example prompt:

```text
Create a {{style}} website for a {{business}}.

The main color should be {{color}}.
```

When the app detects:

```text
{{style}}
{{business}}
{{color}}
```

show a section in the detail view:

```text
Prompt Variables

Style
[ Glassmorphism ]

Business
[ Japanese Learning App ]

Color
[ Purple ]

[ Generate Prompt ]
```

When Generate Prompt is clicked, replace the variables temporarily.

Example output:

```text
Create a Glassmorphism website for a Japanese Learning App.

The main color should be Purple.
```

Allow copying the generated prompt.

Do not overwrite the original saved prompt.

---

# 29. Data Safety

Because everything is stored locally, clearly show somewhere in Settings:

```text
Your prompts are stored only in this browser.

Clearing browser storage may delete your data.
Use Export Backup regularly.
```

---

# 30. Code Quality

Requirements:

* Use semantic HTML.
* Use CSS variables.
* Keep functions small.
* Avoid duplicated code.
* Use event delegation where useful.
* Add comments only where useful.
* Use `const` and `let`, not `var`.
* Handle errors safely.
* Prevent HTML injection when rendering user-generated text.
* Do not use `innerHTML` with unsanitized user input.
* Keep UI state separate from stored data where possible.

---

# 31. Accessibility

Include:

* Proper button labels
* Keyboard navigation
* Visible focus states
* Form labels
* `aria-label` where needed
* Escape to close dialogs
* Logical tab order

---

# 32. Final Result

I want a fully working application.

Do not only create a visual mockup.

Every feature must work:

* Create prompt
* Save prompt
* Edit prompt
* Delete prompt
* Search
* Filter
* Sort
* Favorite
* Recent
* Categories
* Tags
* Copy
* Dark mode
* Grid/List view
* Import
* Export
* Prompt variables
* Responsive design
* LocalStorage persistence

Do not add any backend.

Do not add login.

Do not add APIs.

Do not add unnecessary libraries.

Everything must work locally in the browser using:

**HTML + CSS + Vanilla JavaScript + LocalStorage only.**

After generating all files, review the project for broken functionality and fix any issues before finishing.
