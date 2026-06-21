# Maintenance Tracker — UI Design System

Reference this file before implementing any UI changes or new pages. All values come from the Figma redesign (file: l3UNdsbUo9K51yyPiXKE39, node 82:276 + 21:105).

---

## Typography

**Primary font:** `Plus Jakarta Sans`  
**Secondary font:** `Inter` (used only for badge/pill text)  
**Font package:** `expo-google-fonts` or direct import

### Type Scale

| Role                   | Size | Weight   | Letter Spacing | Color     |
|------------------------|------|----------|----------------|-----------|
| Hero balance           | 36px | SemiBold | -0.72px        | `#111118` |
| Stats card value       | 20px | SemiBold | -0.40px        | `#111118` |
| Section heading        | 16px | SemiBold | —              | `#111118` |
| Sub-balance amount     | 16px | SemiBold | —              | `#111118` |
| List item title        | 14px | SemiBold | —              | `#111118` |
| List item subtitle     | 14px | Medium   | —              | `#525261` |
| Header property name   | 16px | SemiBold | -0.32px        | `#ffffff` |
| Header date            | 13px | Medium   | —              | `#ededed` |
| Small label / icon row | 12px | SemiBold | -0.24px        | `#525261` |
| Badge / pill text      | 12px | Medium   | —              | varies    |
| Nav tab label          | 12px | Medium   | —              | varies    |

---

## Color Palette

### Backgrounds
| Token          | Hex       | Usage                          |
|----------------|-----------|--------------------------------|
| `bg-screen`    | `#ffffff` | Main screen background         |
| `bg-card`      | `#f9fafb` | Cards, stat panels, badge BGs  |
| `bg-header`    | photo     | Hero image (blurred cityscape) |

### Text
| Token                | Hex       | Usage                              |
|----------------------|-----------|------------------------------------|
| `text-primary`       | `#111118` | Primary values, titles             |
| `text-secondary`     | `#525261` | Labels, subtitles, inactive nav    |
| `text-tertiary`      | `#3b3b4d` | Flat number in default list item   |
| `text-on-dark`       | `#ffffff` | Property name on hero header       |
| `text-on-dark-muted` | `#ededed` | Date on hero header                |
| `text-badge-neutral` | `#4a4a57` | Section count badge text           |

### Borders
| Token          | Hex       | Usage                          |
|----------------|-----------|--------------------------------|
| `border-card`  | `#f0f0f0` | 0.5px border on elevated cards |
| `border-nav`   | `#f3f4f5` | 1px top border on bottom nav   |

### Brand / Accent
| Token            | Hex       | Usage                         |
|------------------|-----------|-------------------------------|
| `accent-primary` | `#4f46e5` | Active nav tab (icon + label) |

### Semantic — Danger / Overdue
| Token       | Hex       | Usage                             |
|-------------|-----------|-----------------------------------|
| `danger`    | `#dc2626` | Overdue amounts, expense values   |
| `danger-bg` | `#ffe2e2` | Overdue month-range badge bg      |

### Semantic — Status Dots
| Token     | Usage                               |
|-----------|-------------------------------------|
| Green dot | Income indicator (Notification Dot) |
| Red dot   | Expenses indicator (Notification Dot)|

---

## Spacing & Layout

### Screen-level
- **Horizontal padding:** `16px` (all main sections)
- **Top padding:** `52px` (status bar clearance)
- **Section gap:** `20px` (vertical gap between major sections)
- **Screen width:** `390px` (iPhone base)

### Cards
- **Border radius:** `16px`
- **Padding (balance card):** `24px` top/bottom, `16px` left/right
- **Padding (stats card):** `16px` all sides
- **Padding (sub-balance item):** `10px` top/bottom, `12px` left/right
- **Sub-balance item border radius:** `12px`
- **Internal gap (balance card):** `20px`
- **Internal gap (stats card):** `16px`
- **Two-column stats row gap:** `12px`
- **Stats card width:** `173px` each (two per row)

### List Rows
- **Padding:** `16px` all sides
- **Border radius:** `16px`
- **Icon + label gap:** `4px` (inline within row title)
- **Row vertical gap (label to subtitle):** `6px`
- **Row right-side gap (amount to badge):** `6px`

### Section Headers
- **Gap to content below:** `12px`
- **Bottom padding of section wrap:** `16px`–`20px`

### Badges / Pills
- **Border radius:** `999px` (fully rounded)
- **Section count badge padding:** `10px` left/right, `3px` top/bottom
- **Duration badge padding:** `8px` left/right, `2px` top/bottom
- **Month range badge padding:** `8px` left/right, `2px` top/bottom

---

## Shadows

| Level    | Value                                       | Usage                       |
|----------|---------------------------------------------|-----------------------------|
| Elevated | `0px 3px 17px 0px rgba(0,0,0,0.05)`         | Cards with border variant   |
| Flat     | none                                        | `#f9fafb` bg cards          |

---

## Components

### 1. Hero Header
Overlaid on a full-bleed photo background (210px tall). Two rows of text, left-aligned.
- Row 1: `13px Medium Plus Jakarta Sans #ededed` — current month/year
- Row 2: `16px SemiBold Plus Jakarta Sans #ffffff tracking:-0.32px` — property name
- Padding: `16px` horizontal, `12px` vertical

### 2. Balance Card
Full-width card showing net balance with two sub-columns.
- Background: `#f9fafb`, border `0.5px #f0f0f0`, radius `16px`
- **"Net Balance" label:** `12px SemiBold #525261`
- **Amount:** `36px SemiBold #111118 tracking:-0.72px`
- **Sub-row:** two equal `flex:1` columns, `12px` gap
  - Each sub-item: icon (18×18px) + `12px SemiBold #525261` label + `16px SemiBold #111118` amount
  - Sub-item padding: `12px` horizontal / `10px` vertical, radius `12px`

### 3. Stats Card
Small stat tile, two per row.
- Width: `173px`, radius `16px`, padding `16px`, internal gap `16px`
- **Header row:** indicator icon (20×20px) + `12px SemiBold #525261 tracking:-0.24px` label, gap `8px`
- **Value:** `20px SemiBold #111118 tracking:-0.4px`

**Variants:**
| Variant             | Background | Border          | Shadow              |
|---------------------|------------|-----------------|---------------------|
| `default`           | `#ffffff`  | `0.5px #f0f0f0` | 0px 3px 17px rgba.. |
| `icon`              | `#ffffff`  | `0.5px #f0f0f0` | 0px 3px 17px rgba.. |
| `without elevation` | `#f9fafb`  | none            | none                |

Homepage uses `without elevation`.

### 4. Notification Dot
20×20px container, 2px padding, 12px colored dot inside.
- Green = Income, Red = Expenses

### 5. Section Header Row
Horizontal row: title left, count badge right.
- Title: `16px SemiBold #111118`
- Badge: `#f9fafb` bg, `#4a4a57` text, `12px Medium Inter`, padding `10px/3px`, radius `999px`

### 6. Pending Flat Row
Full-width list item row. Three variants:

| Variant             | Background | Border          | Shadow              | Layout style                              |
|---------------------|------------|-----------------|---------------------|-------------------------------------------|
| `Default`           | `#ffffff`  | `0.5px #f0f0f0` | 0px 3px 17px rgba.. | Avatar + name/flat + spacer + amount + chevron |
| `duration`          | `#ffffff`  | `0.5px #f0f0f0` | 0px 3px 17px rgba.. | Home icon + flat/name + duration badge + amount+months |
| `without elevation` | `#ffffff`  | none            | none                | Same as duration, no border/shadow        |

Homepage uses `without elevation`.

**"without elevation" / "duration" layout (left → center → right):**
- **Left (w: 148px):** Home icon (20px) + flat number (`14px SemiBold #111118`) stacked above resident name (`14px Medium #525261`), vertical gap `6px`
- **Center:** Duration badge — `#f9fafb` bg, `#525261` text, `12px SemiBold`, padding `8px/2px`, radius `999px` (e.g. "5 mo")
- **Right:** Amount (`14px SemiBold #dc2626`) + months range badge (`#ffe2e2` bg, `#dc2626` text, `12px Medium`, `8px/2px` padding, radius `999px`), vertical gap `6px`

**"Default" variant layout:**
- Avatar: `#ffe2e2` circle bg, `#3b3b4d` initials `12px Medium`
- Name: `16px Medium #111118`, Flat: `14px Medium #3b3b4d`, vertical gap `6px`
- Spacer `flex:1`
- Amount `14px SemiBold #dc2626` + duration chip (`#ffe2e2` bg, `12px Medium #dc2626`) + Down Chevron icon (24px)

### 7. Bottom Navigation Bar
Fixed bottom bar.
- Height: `72px`, background `#ffffff`, top border `1px #f3f4f5`
- 4 tabs: **Home**, **Expenses**, **Income**, **Settings**
- Each tab: icon (22×22px) + label (`12px Medium Plus Jakarta Sans`), gap `3px`
- Tab padding: `12px` top, `4px` bottom
- **Active state:** `#4f46e5` (icon + label)
- **Inactive state:** `#525261` (icon + label)

---

## Icons

All source icons are 24×24px SVG vectors (Material Symbols style, weight 300). Filled variants for active nav states.

| Name                   | Display Size | Usage                                    |
|------------------------|-------------|------------------------------------------|
| Home                   | 22px        | Nav tab (outline)                        |
| Home Filled            | 22px        | Active nav tab                           |
| Expenses               | 22px        | Nav tab (outline)                        |
| Expense Filled         | 22px        | Active nav tab                           |
| Income                 | 22px        | Nav tab (outline)                        |
| Income Filled          | 22px        | Active nav tab                           |
| Settings               | 22px        | Nav tab (outline)                        |
| Settings Filled        | 22px        | Active nav tab                           |
| account_balance_wallet | 18px        | Online balance sub-item icon             |
| Cash                   | 18px        | Cash balance sub-item icon               |
| Paid Flats             | 20px        | Stats card — paid count indicator        |
| Pending Flats          | 20px        | Stats card — pending count indicator     |
| Home (list row)        | 20px        | Flat row — flat number prefix icon       |
| Down Chevron           | 24px        | Default flat row — expand action         |
| Add                    | 24px        | Available (not placed on homepage yet)   |
| Notification Dot       | 12px dot    | Stats card income/expense color indicator|

---

## Implementation Notes (React Native / Expo)

- All dimensions are in logical pixels (dp), designed for a `390px` width base
- Use `StyleSheet.create` or NativeWind for styling
- `borderRadius: 16` for cards, `borderRadius: 999` for pills/badges
- Font setup: load `PlusJakartaSans_600SemiBold` and `PlusJakartaSans_500Medium` via `useFonts` from `@expo-google-fonts/plus-jakarta-sans`
- **Shadow (elevated card):**
  ```js
  // iOS
  shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.05, shadowRadius: 17
  // Android
  elevation: 2
  ```
- Use `ScrollView` for main content; Bottom Nav sits outside the scroll as a fixed footer
- Hero header: `ImageBackground` (height `210px`) with text absolutely positioned over it
- Card borders use `borderWidth: 0.5, borderColor: '#f0f0f0'` on white-background elevated variants only; `#f9fafb` flat variants have no border
