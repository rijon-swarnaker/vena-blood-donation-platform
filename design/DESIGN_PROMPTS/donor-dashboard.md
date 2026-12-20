**Step 10 — Donor Profile Page Design**

```Text
Design a premium, modern, responsive **Blood Donation Application — User Profile Page** for the existing project.

**Page Route:** `/dashboard/profile`

**IMPORTANT:** Use the previously generated Stitch designs as visual references. Maintain the same established brand identity, typography, colors, sidebar, spacing, buttons, border radius, and animation style. Do not create a new design system.

### 1. Page Layout
- Use the existing responsive dashboard sidebar, not a top navbar.
- Create a clean page header: "My Profile" with a short supporting description.
- Add a visually attractive profile overview section with the user's avatar, full name, and role badge (Donor / Admin / Volunteer).
- Use a premium, balanced two-column layout on desktop where appropriate.
- Keep the design spacious, readable, and professional.

### 2. Profile Information Form
Display these assignment-required fields:
- Name
- Email
- Avatar
- Blood Group
- District
- Upazila

Use a well-organized form layout with appropriate labels, icons where useful, and consistent input styling.

### 3. Read-Only State (Default)
- Initially, all profile information must be displayed in a non-editable form.
- Show an **Edit Profile** button at the top of the form.
- Email must always remain read-only.
- Make the read-only state visually clear without making the fields look disabled or inaccessible.

### 4. Editing State
Create a second visual state for when the user clicks "Edit Profile":
- Name becomes editable.
- Avatar can be updated.
- Blood Group becomes selectable.
- District and Upazila become selectable.
- Email remains permanently read-only.
- Replace the Edit Profile button with **Save Changes** and **Cancel** actions.
- Show clear focus, hover, and validation-error states.
- After saving, return to the default read-only state.

### 5. Visual Direction
- Follow the existing premium midnight navy, white/soft neutral, and carefully applied crimson-red brand palette.
- Use subtle glass effects, refined borders, soft shadows, and elegant visual hierarchy.
- Add a tasteful avatar presentation and minimal blood-donation-inspired visual details.
- Avoid excessive red backgrounds, generic dashboard templates, and unnecessary decorative elements.

### 6. Animation & Interaction States
- Smooth transition between read-only and editing states.
- Subtle button feedback and input focus animations.
- Elegant avatar hover interaction.
- Respect reduced-motion preferences.

### 7. Responsive Requirements
- Desktop: balanced profile overview and form layout.
- Tablet: adapt the form columns and spacing.
- Mobile: single-column layout, full-width fields, and accessible action buttons.
- Ensure the sidebar and profile content work with the existing responsive dashboard layout.

**Deliverable:** Generate a polished, high-fidelity Profile Page design with both the default read-only state and the editing state. Keep it consistent with all previously generated Blood Donation Application screens.

Do not add features or fields outside the assignment requirements.
```

----

**Step 11 — Create Donation Request Page Design**

```Text

Design a premium, modern, high-fidelity **Create Donation Request Page** for the existing Blood Donation Application.

**Page Route:** `/dashboard/create-donation-request`

**IMPORTANT:** Use all previously generated Google Stitch screens as design references. Maintain the same brand identity, typography, midnight navy and crimson-red color palette, sidebar, buttons, spacing, and visual language. Do not redesign the existing dashboard.

### 1. Page Header
- Title: "Create Donation Request"
- Subtitle: "Provide the details below to request a blood donation."
- Include a subtle blood-donation-inspired visual element.
- Keep the existing responsive dashboard sidebar.

### 2. Requester Information
Create a clearly separated section titled "Requester Information".

Include:
- Requester Name — read-only, automatically populated from the logged-in user.
- Requester Email — read-only, automatically populated from the logged-in user.

Make these fields visually identifiable as read-only.

### 3. Recipient & Hospital Information
Create a well-organized form section containing:

- Recipient Name — text input.
- Recipient District — searchable/select dropdown.
- Recipient Upazila — dependent select dropdown based on the selected district.
- Hospital Name — text input (example: Dhaka Medical College Hospital).
- Full Address Line — text input (example: Zahir Raihan Rd, Dhaka).

### 4. Donation Details
Include:

- Blood Group — dropdown with exactly these options: A+, A-, B+, B-, AB+, AB-, O+, O-.
- Donation Date — date picker.
- Donation Time — time picker.
- Request Message — multiline textarea where the requester explains why blood is needed.

### 5. Form Actions
- Add one prominent **Submit Donation Request** button.
- Include a subtle secondary reset/cancel action if visually appropriate.
- Show clear required-field indicators, input focus states, and validation error states.
- Design a submission success feedback state.

### 6. Important Assignment Rules
- Do NOT include a Donation Status input field.
- The donation status must automatically be set to **pending** by the application after submission.
- Blocked users must not be able to create donation requests. Only active users can submit a request.
- Do not add fields or features outside the assignment requirements.

### 7. Visual Design & Layout
- Use an elegant, structured form with clear section separation.
- Prefer a balanced two-column layout on desktop and a single-column layout on mobile.
- Use subtle crimson accents, soft borders, refined shadows, and tasteful glass effects.
- Avoid oversized red backgrounds and generic medical dashboard layouts.

### 8. Animation & Responsiveness
- Add subtle section entrance animations.
- Use smooth dropdown and date/time picker interactions.
- Add polished button hover and click feedback.
- Respect reduced-motion preferences.
- Ensure the page works beautifully on desktop, tablet, and mobile.

**Deliverable:** Generate the complete high-fidelity Create Donation Request Page, including the main form, validation states, and successful submission state. Keep it consistent with the previously generated project screens.
```


---

**Step- 12 — Edit Donation Request Page Design**

```Text 
Design a premium, modern, high-fidelity **Edit Donation Request Page** for the existing Blood Donation Application.

**Page Purpose:** Allow a user to edit and update an existing donation request.

**IMPORTANT:** Use the previously generated Stitch designs as references. Preserve the existing dashboard sidebar, midnight navy and crimson-red brand palette, typography, button styles, spacing, and visual identity.

### 1. Page Header
- Heading: "Edit Donation Request"
- Supporting text: "Review and update the information in your blood donation request."
- Add a subtle back navigation link: "Back to My Requests".

### 2. Pre-filled Requester Information
Display:
- Requester Name — read-only.
- Requester Email — read-only.

These values must represent the original logged-in requester.

### 3. Pre-filled Recipient & Hospital Information
Include editable fields populated with the existing request data:
- Recipient Name
- Recipient District — select dropdown.
- Recipient Upazila — dependent select dropdown.
- Hospital Name
- Full Address Line

### 4. Pre-filled Donation Details
Include:
- Blood Group — dropdown with exactly A+, A-, B+, B-, AB+, AB-, O+, O-.
- Donation Date — date picker.
- Donation Time — time picker.
- Request Message — multiline textarea.

All fields should initially display the existing saved values.

### 5. Form Actions
- Primary button: **Update Donation Request**
- Secondary button: **Cancel**
- Show clear validation states.
- Show a loading state while updating.
- Show a success feedback state after a successful update.

### 6. Important Requirements
- This page is for editing an existing donation request, not creating a new one.
- Do not add a new Donation Status input field.
- Do not allow editing the requester email.
- Preserve the existing request information unless the user changes it.
- Do not introduce additional fields or functionality outside the assignment.

### 7. Visual Design & Responsiveness
- Use a clean, structured form with distinct sections.
- Desktop: balanced two-column form layout.
- Tablet and mobile: responsive single-column layout.
- Use refined borders, subtle shadows, elegant focus states, and restrained crimson accents.
- Add smooth transitions and tasteful micro-interactions.
- Respect reduced-motion preferences.

**Deliverable:** Generate a complete high-fidelity Edit Donation Request Page with pre-filled form fields, validation, and update-success states. Maintain consistency with all previously generated Blood Donation Application designs.
```

----

**Step 13 — My Donation Requests Page**

```Text
Design a premium, modern, fully responsive **My Donation Requests** dashboard page for the Blood Donation Application.

**Route:** `/dashboard/my-donation-requests`

### 1. Design Consistency
- Follow the previously established Blood Donation design system and all generated Stitch screens.
- Maintain the midnight navy, white, soft neutral, and carefully used crimson-red color palette.
- Use the same dashboard sidebar, typography, buttons, spacing, border radius, and visual language.
- Create a distinctive, polished dashboard experience rather than a generic admin template.

### 2. Page Header
- Page title: "My Donation Requests"
- Subtitle: "Track and manage all the blood donation requests you have created."
- Add a prominent "Create New Request" button linking to `/dashboard/create-donation-request`.
- Display a small contextual blood donation visual or elegant decorative element without overcrowding the page.

### 3. Status Filtering
Create a clean filter section with these options:
- All Requests
- Pending
- In Progress
- Done
- Canceled

Use elegant segmented tabs or filter buttons. Clearly highlight the currently selected filter and display the matching request count when appropriate.

### 4. Donation Requests Table
Display all donation requests created by the currently logged-in donor.

Use a premium, readable table with these columns:
- Recipient Name
- Recipient Location (District and Upazila)
- Donation Date
- Donation Time
- Blood Group
- Donation Status
- Donor Information
- Actions

For donor information, show the donor's name and email when the request is in progress and donor information is available. Otherwise, show a subtle "Not assigned" or equivalent empty state.

Use distinct but tasteful status badges:
- Pending
- In Progress
- Done
- Canceled

### 5. Row Actions
Provide these actions for each request:
- **View:** Open the corresponding donation request details page.
- **Edit:** Navigate to the edit donation request page.
- **Delete:** Open a confirmation dialog before deletion.

For requests with the `inprogress` status, provide "Done" and "Cancel" status actions. Hide these two actions when the status is `done` or `canceled`.

Keep row actions organized with a compact three-dot dropdown menu if it improves usability.

### 6. Pagination
Add a polished pagination component below the table:
- Previous and Next controls.
- Page numbers.
- Current page indicator.
- Items-per-page selector if appropriate.

### 7. Empty and Loading States
Design:
- A friendly empty state when the donor has not created any requests.
- A filtered empty state when no requests match the selected status.
- A clean loading/skeleton state for table rows.
- A confirmation modal for deleting a request.

The empty state should include a clear "Create Your First Request" action.

### 8. Responsive Design
- Desktop: Full-featured table with comfortable spacing.
- Tablet: Compact table with carefully managed columns.
- Mobile: Transform table rows into well-designed stacked request cards or another readable mobile layout.
- Keep filters usable on smaller screens.
- Ensure all actions remain accessible on mobile.

### 9. Interaction and Animation Direction
- Subtle Motion animations when filters change.
- Smooth pagination transitions.
- Refined dropdown and confirmation modal animations.
- Gentle hover effects on rows and buttons.
- Respect reduced-motion preferences.

### Important Assignment Rules
- Show only donation requests created by the currently logged-in donor.
- Support filtering by `pending`, `inprogress`, `done`, and `canceled`.
- The table must contain the same core information as the recent donation requests table on the donor dashboard.
- Do not introduce unrelated features or additional donation statuses.
- Do not allow this page to manage another donor's requests.
- Maintain a clear visual hierarchy and avoid excessive colors, shadows, or decorative elements.

Generate a complete, high-fidelity UI design with realistic sample data and consistent styling across desktop, tablet, and mobile layouts.
```