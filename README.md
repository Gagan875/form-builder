# Form Builder

A fully functional drag-and-drop form builder built within a Laravel 8 project. Users can visually construct HTML forms by dragging field types onto a canvas, configure each field, reorder them, and export the schema as JSON.

---

## Setup Steps

### Requirements

- PHP 7.3 or higher (PHP 8.x recommended)
- Composer (globally installed)
- No Node.js, npm, or database required

### Installation

**1. Clone / extract the project**

```bash
cd "path/to/Frontend_UI_Dev_Assigment"
```

**2. Install PHP dependencies**

```bash
composer install --ignore-platform-reqs
```

> `--ignore-platform-reqs` is needed because the lock file contains packages targeting PHP 8.4+, while PHP 8.3 is used locally. This flag is safe to use — it does not affect runtime behaviour.

**3. Set up the environment file**

```bash
copy .env.example .env
php artisan key:generate
```

> On Mac/Linux use `cp .env.example .env` instead of `copy`.

**4. Start the development server**

```bash
php artisan serve
```

**5. Open in browser**

```
http://127.0.0.1:8000
```

No database setup, migrations, npm build step, or Node.js is required. All CSS and JS are plain static files served from the `public/` directory.

### Troubleshooting

| Problem | Fix |
|---|---|
| `composer` not recognized | Install Composer from https://getcomposer.org |
| `php` not recognized | Add PHP to your system PATH, or use Laragon which handles this automatically |
| Missing PHP extensions | Enable `mbstring`, `openssl`, `pdo`, `tokenizer` in your `php.ini` |
| Blank page / 500 error | Run `php artisan key:generate` — the `APP_KEY` in `.env` may be missing |

---

## Drag-and-Drop: Library Choice & Rationale

### Choice: Native HTML5 Drag and Drop API

No third-party DnD library was used. The entire drag-and-drop system is built on the browser's native `draggable`, `dragstart`, `dragover`, `dragleave`, `drop`, and `dragend` events.

### Rationale

**1. No build step**
The project uses Laravel Mix but the form builder requires no compilation. Introducing a library like `SortableJS` or `react-dnd` would either require a build step or a CDN dependency. The native API needs neither.

**2. Sufficient capability**
Two distinct DnD interactions were needed:
- Palette tile → canvas (copy semantics)
- Canvas card handle → reorder (move semantics)

The native API handles both cleanly by checking `dataTransfer.effectAllowed` and maintaining two separate state variables (`dragSourceType` for palette drags, `reorderDragId` for canvas reorders). This avoids the complexity of configuring a library to support two different drag contexts simultaneously.

**3. No framework dependency**
The assignment explicitly requires no separate frontend framework. Most popular DnD libraries (react-dnd, vue-draggable) are framework-bound. Framework-agnostic options like SortableJS are capable but add ~50KB and their own abstraction layer for a use case that the native API covers directly.

**4. Full control over interaction logic**
The drag-from-handle behaviour (only the grip icon initiates reordering, not the whole card) required precise control over which element is `draggable`. This is straightforward with native events and would require workarounds in most libraries.

### Key implementation details

- Palette tiles set `dragSourceType` on `dragstart` and clear it on `dragend`
- Canvas card handles are set `draggable="true"` directly, bypassing the card element to avoid interference from `<input type="number">` spin buttons
- `onCardDragOver` checks `dragSourceType` first — if a palette drag is in progress, card-level dragover is ignored so the canvas drop handler fires correctly
- Drop position (above/below) is calculated from `e.clientY` vs the card's midpoint, rendered as a 3px gradient indicator line

---

## Assumptions Made

**1. No backend persistence**
Form schemas are not saved to a database. `localStorage` is used for session persistence. The "Next" button outputs JSON to a modal and `console.log` — no API endpoint is called.

**2. Submission URL is decorative**
The submission URL shown in the header (`/submit`) is a display-only label as specified. It has no functional form action wired to it.

**3. Settings tab is a placeholder**
The spec states "Only the Form Editor tab needs to be functional." The Settings tab renders a placeholder UI.

**4. State/City dropdowns use static data**
The State, City, and State & City fields use a hardcoded list of US states and cities. No external location API is integrated.

**5. Required toggle hidden for structural fields**
Title, Description, New Line, Page Break, and Hidden Field do not show the Required toggle in the Field Options panel, as these are layout/structural elements that cannot be meaningfully required.

**6. Default Value for Title/Description maps to content**
For Title and Description fields, the "Default Value" config field sets the subtitle/body text shown beneath the title or the paragraph content respectively — not an HTML `value` attribute.

**7. Blade components serve as the field element library**
Fifteen Blade components were created under `resources/views/components/form-fields/`, one per field type, satisfying the requirement to use Laravel Blade components for all form field elements. The canvas preview is rendered via JavaScript (for live reactivity), but the component files exist and use the same `fb-` CSS classes.

**8. CSS custom properties instead of Tailwind**
The spec allows "Tailwind CSS or CSS Modules." Tailwind requires a build step not present in this project setup. A custom CSS design system using CSS custom properties (`--fb-*` variables) was used instead — this satisfies the "no inline style soup" requirement and is fully responsive to 1024px.

**9. Undo history capped at 50 steps**
To avoid unbounded memory growth, the undo stack is limited to the 50 most recent states.

**10. No touch/mobile drag support**
HTML5 native drag events do not fire on touch screens. The UI is responsive to 1024px width as required, but drag-and-drop requires a mouse/trackpad. Touch support would require a library like SortableJS with `forceFallback: true`.

---

## Sample JSON Output

Clicking the **Next** button produces a JSON schema like this (also logged to `console.log`):

```json
{
  "title": "Contact Us",
  "fields": [
    {
      "id": 1718123401001,
      "type": "title",
      "label": "Contact Us"
    },
    {
      "id": 1718123401002,
      "type": "description",
      "defaultValue": "Fill out the form below and we'll get back to you shortly."
    },
    {
      "id": 1718123401003,
      "type": "text",
      "label": "Full Name",
      "placeholder": "Enter your full name",
      "required": true,
      "max": "100"
    },
    {
      "id": 1718123401004,
      "type": "email",
      "label": "Email Address",
      "placeholder": "name@example.com",
      "required": true
    },
    {
      "id": 1718123401005,
      "type": "phone",
      "label": "Phone Number",
      "placeholder": "+1 (000) 000-0000"
    },
    {
      "id": 1718123401006,
      "type": "dropdown",
      "label": "Subject",
      "placeholder": "Select a subject...",
      "required": true,
      "options": [
        "General Inquiry",
        "Technical Support",
        "Billing",
        "Other"
      ]
    },
    {
      "id": 1718123401007,
      "type": "textarea",
      "label": "Message",
      "placeholder": "Write your message here...",
      "required": true,
      "min": "20",
      "max": "500"
    },
    {
      "id": 1718123401008,
      "type": "radio",
      "label": "Preferred Contact Method",
      "options": [
        "Email",
        "Phone",
        "Either"
      ]
    },
    {
      "id": 1718123401009,
      "type": "checkbox",
      "label": "I agree to the terms and conditions",
      "required": true,
      "options": [
        "Yes, I agree"
      ]
    },
    {
      "id": 1718123401010,
      "type": "file",
      "label": "Attachment",
      "cssClass": "attachment-field"
    },
    {
      "id": 1718123401011,
      "type": "statecity",
      "label": "Location"
    },
    {
      "id": 1718123401012,
      "type": "hidden",
      "label": "source",
      "defaultValue": "website-contact-page"
    },
    {
      "id": 1718123401013,
      "type": "pagebreak",
      "label": "Page Break"
    },
    {
      "id": 1718123401014,
      "type": "date",
      "label": "Preferred Callback Date"
    }
  ]
}
```

### Schema field reference

| Key | Type | Description |
|---|---|---|
| `title` | string | The form title from the header input |
| `fields` | array | Ordered list of all placed fields |
| `fields[].id` | number | Unique timestamp-based identifier |
| `fields[].type` | string | Field type key (e.g. `text`, `dropdown`, `radio`) |
| `fields[].label` | string | Display label shown above the field |
| `fields[].placeholder` | string | Placeholder text (input fields only) |
| `fields[].required` | boolean | Only present when `true` |
| `fields[].options` | string[] | Option list for dropdown, radio, checkbox |
| `fields[].min` | string | Min character count (text, textarea) |
| `fields[].max` | string | Max character count (text, textarea) |
| `fields[].defaultValue` | string | Pre-filled value (text, number, email, hidden, description) |
| `fields[].cssClass` | string | Custom CSS class applied to the field |
