**Step 07 — Admin Dashboard Design**

```Text
# Google Stitch AI Prompt — Step 07: Admin Dashboard

Design a premium, modern, and fully responsive **Admin Dashboard** for my Blood Donation Application.

**Important:** Use all previously generated Blood Donation project screens and the established global design system as visual references. Maintain the same brand identity, typography, color palette, buttons, spacing, and visual language.

## 1. Admin Dashboard Home — `/dashboard`

Create a welcoming dashboard overview with:

- Personalized welcome section for the admin.
- Admin profile/avatar area.
- Three prominent statistics cards:
  1. Total Users (Donors)
  2. Total Funding
  3. Total Blood Donation Requests
- Each statistics card must include a relevant icon, clear count, and descriptive title.
- Add tasteful charts or graphs for quick data visualization, using only the available dashboard statistics.
- Use a clean, balanced layout with clear visual hierarchy.

## 2. All Users Page — `/dashboard/all-users`

Design a professional user-management interface.

Include:
- Page heading and short description.
- Search input for finding users.
- Status filter: Active and Blocked.
- Responsive data table with:
  - User avatar
  - User name
  - Email
  - Role
  - Account status
  - Actions
- Use a three-dot dropdown menu for row actions:
  - Block user (when status is Active)
  - Unblock user (when status is Blocked)
  - Make Volunteer (for Donor accounts)
  - Make Admin (for Donor or Volunteer accounts)
- Add pagination controls.
- Use clear status badges and confirmation dialogs for sensitive actions.

## 3. All Blood Donation Requests Page — `/dashboard/all-blood-donation-request`

Create an admin request-management page based on the previously designed donor's **My Donation Requests** page.

Include:
- All users' donation requests, not only the admin's own requests.
- Status filters: Pending, In Progress, Done, and Canceled.
- Search and pagination.
- Display request information in a clean responsive table or card layout.
- Admin has the same management permissions as a donor on the My Donation Requests page, including the available request-management actions.

## 4. Dashboard Navigation

Create a consistent sidebar with:
- Dashboard Overview
- All Users
- All Blood Donation Requests
- Back to Website
- Logout

Clearly identify the current active navigation item. Keep the admin profile visible in the dashboard layout.

## Visual Direction

- Premium midnight navy, white, soft neutral surfaces, and carefully controlled crimson-red accents.
- Modern editorial layout with strong typography and generous whitespace.
- Elegant cards, subtle borders, refined shadows, and restrained glass effects.
- Avoid generic admin dashboard templates.
- Use distinctive but professional visual elements inspired by blood donation, community connection, and healthcare impact.
- Use consistent icons and meaningful status colors.

## Animation and Interaction

- Smooth sidebar transitions.
- Subtle hover effects on statistics cards and table rows.
- Animated chart entry and number counters.
- Smooth dropdown and confirmation-dialog transitions.
- Clear button feedback and loading-state visual design.
- Respect reduced-motion preferences.

## Responsive Requirements

Create desktop, tablet, and mobile layouts.

- Desktop: full dashboard with persistent sidebar and spacious data tables.
- Tablet: collapsible sidebar and adaptive content grid.
- Mobile: compact navigation, stacked statistics cards, and horizontally scrollable tables or well-designed responsive alternatives.

## Strict Requirements

- Follow the original assignment requirements.
- Do not invent additional admin features or statistics.
- Do not add unsupported analytics, reports, or management modules.
- Keep all pages visually consistent with the previously generated designs.
- Prioritize usability, accessibility, responsiveness, and a polished recruiter-level presentation.

Generate high-fidelity UI screens, not application code.
```

----
**Step 14 — Admin: All Users Page**
```Text
Design a premium, modern, fully responsive **All Users Management** dashboard page for the Blood Donation Application.

**Route:** `/dashboard/all-users`

**Access:** Admin only.

### 1. Design Consistency
- Follow the previously established Blood Donation global design system and generated Stitch screens.
- Maintain the midnight navy, white, soft neutral, and carefully used crimson-red color palette.
- Reuse the same dashboard sidebar, typography, buttons, spacing, and visual language.
- Make the interface feel like a premium SaaS administration dashboard.

### 2. Page Header
- Title: "All Users"
- Subtitle: "Manage registered donors, volunteers, and administrators."
- Display a compact total-users indicator.
- Keep the page clean and well organized.

### 3. User Statistics
Add a small summary section with:
- Total Users
- Active Users
- Blocked Users
- Volunteers

Use elegant statistic cards with subtle icons and restrained visual effects. These are visual summaries, not additional management features.

### 4. Filtering and Search
Create a toolbar above the users table.

Include:
- Status filter: All, Active, Blocked.
- Search input to find users by name or email.
- Clear filter action.

Make the selected filter visually clear and keep the toolbar responsive.

### 5. Users Table
Display all registered users in a premium, readable table.

Columns:
- User
- Email
- Role
- Status
- Actions

User column should show:
- User avatar
- Full name

Role badges:
- Donor
- Volunteer
- Admin

Status badges:
- Active
- Blocked

Use realistic sample users with different roles and statuses.

### 6. User Management Actions
Provide these actions for each user:

**Block User**
- Show when the user's status is Active.
- Use a confirmation dialog before blocking.
- After confirmation, visually represent the user as Blocked.

**Unblock User**
- Show when the user's status is Blocked.
- After confirmation, visually represent the user as Active.

**Make Volunteer**
- Available for users with the Donor role.
- Allow Admin to promote a donor to Volunteer.

**Make Admin**
- Available for users with Donor or Volunteer roles.
- Allow Admin to promote a user to Admin.

Organize actions inside a compact three-dot dropdown menu to keep the table uncluttered.

Use clear confirmation dialogs for sensitive role and status changes.

### 7. Pagination
Include:
- Previous and Next controls.
- Page numbers.
- Current page indicator.
- Items-per-page selector if appropriate.

### 8. Empty, Loading, and Feedback States
Design:
- Table skeleton loading state.
- Empty state when no users match the selected filter or search.
- Confirmation dialogs for blocking, unblocking, and role promotion.
- Subtle success and error toast notification styles.

### 9. Responsive Design
- Desktop: Full users management table.
- Tablet: Compact table with controlled spacing.
- Mobile: Transform user rows into stacked user cards with an accessible actions menu.
- Keep search and filtering controls easy to use on small screens.

### 10. Animation Direction
- Subtle Motion animations for statistic cards.
- Smooth dropdown and dialog transitions.
- Gentle hover effects on table rows.
- Refined feedback animations after actions.
- Respect reduced-motion preferences.

### Important Assignment Rules
- This page is accessible only to Admin users.
- Show all registered users.
- Support filtering by `active` and `blocked` status.
- Admin can block an active user and unblock a blocked user.
- Admin can promote a Donor to Volunteer.
- Admin can promote a Donor or Volunteer to Admin.
- Do not introduce unrelated roles or permissions.
- Do not allow ordinary Donors or Volunteers to access this management page.

Generate a complete high-fidelity design with realistic sample data and consistent desktop, tablet, and mobile layouts.
```