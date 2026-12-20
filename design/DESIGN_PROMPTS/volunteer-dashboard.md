**Step 08 — Volunteer Dashboard Design**

```Text
# Google Stitch AI Prompt — Step 08: Volunteer Dashboard

Design a premium, modern, and fully responsive **Volunteer Dashboard** for my Blood Donation Application.

**Important:** Use the previously generated Homepage, Donor Dashboard, and Admin Dashboard as visual references. Maintain the exact same global design system, typography, colors, buttons, spacing, and overall brand identity.

## 1. Volunteer Dashboard Home — `/dashboard`

Create a welcoming dashboard overview that follows the same visual structure as the Admin Dashboard.

Include:
- Personalized welcome section for the volunteer.
- Volunteer profile/avatar area.
- Three statistics cards:
  1. Total Users (Donors)
  2. Total Funding
  3. Total Blood Donation Requests
- Each card should have a relevant icon, count, and descriptive title.
- Include tasteful charts or visual indicators for the available statistics.

## 2. All Blood Donation Requests — `/dashboard/all-blood-donation-request`

Create a request-management interface based on the Admin Dashboard's All Blood Donation Requests page.

Include:
- Page title and short description.
- Search and filtering functionality.
- Status filters:
  - Pending
  - In Progress
  - Done
  - Canceled
- Responsive table or card layout displaying donation request information.
- Show relevant request details and current donation status.
- Provide an action to update the donation status.

## 3. Volunteer Permissions — Very Important

The volunteer role has strictly limited permissions.

Volunteers can:
- View all blood donation requests.
- Filter donation requests by status.
- Update the donation status only.

Volunteers cannot:
- Create donation requests.
- Edit donation request details.
- Delete donation requests.
- Block or unblock users.
- Change user roles.
- Access Admin-only user management features.

Do not show unauthorized actions or admin navigation items anywhere in the Volunteer Dashboard.

## 4. Dashboard Navigation

Create a clean sidebar containing:
- Dashboard Overview
- All Blood Donation Requests
- Back to Website
- Logout

Show the active navigation state clearly. Keep the volunteer's profile information visible.

## Visual Direction

- Follow the established midnight navy, white, soft neutral, and restrained crimson-red palette.
- Maintain a premium, trustworthy, and community-focused appearance.
- Use elegant statistics cards, refined table styling, subtle borders, and consistent iconography.
- Make the volunteer dashboard visually consistent with the Admin Dashboard without making it look like a separate product.
- Avoid generic dashboard templates.

## Animation and Interaction

- Smooth sidebar navigation transitions.
- Subtle card and table-row hover effects.
- Animated statistics counters and chart entry.
- Smooth status-update dropdown or dialog transitions.
- Clear feedback states for status updates.
- Respect reduced-motion preferences.

## Responsive Requirements

Design desktop, tablet, and mobile versions.

- Desktop: persistent sidebar and spacious request table.
- Tablet: collapsible sidebar and adaptive content.
- Mobile: compact navigation, stacked statistics cards, and responsive request list or horizontally scrollable table.

## Strict Requirements

- Follow the original assignment requirements.
- Preserve the volunteer's limited permissions.
- Do not add user management, request creation, request editing, or deletion features.
- Do not invent additional volunteer-specific statistics.
- Reuse the established design system and visual language.
- Generate high-fidelity UI screens, not application code.
```

---

**Step 09 — Volunteer Dashboard Overview**

```Text
## Step 01: Volunteer Dashboard Home Page

**Route:** `/dashboard`

**Tool:** Google Stitch AI

### Prompt

Design a premium, modern, responsive **Volunteer Dashboard Home Page** for a Blood Donation Platform.

Use the previously generated Admin Dashboard Home Page as the primary visual reference. The Volunteer Dashboard must maintain the same layout, visual identity, typography, colors, spacing, sidebar, navbar, and component styles.

### 1. Welcome Section
- Display a personalized greeting: "Welcome Back, Volunteer!"
- Add a short supportive message: "Your dedication helps connect blood donors with people in need."
- Include the volunteer's profile avatar and name.
- Keep the section visually engaging but professional.

### 2. Statistics Cards

Below the welcome section, display three featured statistics cards:

**Card 1 — Total Donors**
- Relevant user/group icon.
- Dynamic count number.
- Label: "Total Donors"

**Card 2 — Total Funding**
- Relevant wallet/heart-hand icon.
- Dynamic total funding amount.
- Label: "Total Funding"

**Card 3 — Total Blood Donation Requests**
- Relevant blood/request icon.
- Dynamic count number.
- Label: "Total Donation Requests"

Use visually distinct but consistent card designs with subtle crimson accents, soft shadows, and clean typography.

### 3. Sidebar Navigation

Show only the navigation relevant to the Volunteer role:

- Dashboard
- All Blood Donation Requests
- Profile
- Logout

Do not show Admin-only navigation items such as All Users.

### 4. Visual Design
- Follow the established Blood Donation global design system.
- Use midnight navy, white, soft neutral backgrounds, and carefully placed crimson accents.
- Use clean typography, balanced whitespace, subtle borders, and elegant shadows.
- Maintain consistent card dimensions and alignment.
- Make the dashboard full-width and responsive.

### 5. Responsive Requirements
- Desktop: Three statistics cards in one row.
- Tablet: Two or three cards depending on available space.
- Mobile: Stack the cards vertically with comfortable spacing.
- Ensure the sidebar transforms into a mobile-friendly navigation drawer.

### Important Rules
- The Volunteer Dashboard Home Page should follow the same design and content structure as the Admin Dashboard Home Page.
- Do not add admin-only management features.
- Do not invent additional dashboard statistics or features.
- Keep the design consistent with the previously generated dashboard screens.

### Expected Result

Create a polished Volunteer Dashboard Home Page that feels like part of the same Blood Donation Platform while maintaining role-specific navigation.
```