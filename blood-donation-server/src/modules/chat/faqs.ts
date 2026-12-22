export interface Faq {
  id: string;
  question: string;
  /** Extra phrases/terms that indicate this FAQ — matched against the user's normalized message. */
  keywords: string[];
  answer: string;
}

/**
 * Internal Vena FAQ knowledge base. When a user question matches an FAQ,
 * Gemini is instructed to answer from that FAQ response; off-topic
 * questions never reach Gemini at all (see chat.service.ts).
 * Keep answers consistent with the platform's actual features and docs.
 */
export const FAQS: Faq[] = [
  {
    id: "who-can-donate",
    question: "Who can donate blood?",
    keywords: [
      "who can donate",
      "eligible to donate",
      "eligibility",
      "age limit",
      "minimum weight",
      "50 kg",
      "hemoglobin",
      "iron levels",
      "can i donate",
      "am i eligible",
    ],
    answer:
      "Generally, to be eligible to donate blood a person should meet the following criteria:\n\n*   **Age:** Most donation centers require donors to be between 17 and 65 years old (though this can vary slightly depending on local regulations and your overall health history).\n*   **Weight:** You usually need to weigh at least 50 kg (110 lbs) to ensure you can safely give a unit of blood.\n*   **General Health:** You must feel well and healthy on the day of your donation. You should not have a fever, a cold, the flu, or any active infections.\n*   **Medical History:** Your eligibility may depend on your medical history, including certain medications you are taking, recent illnesses, or lifestyle factors (such as recent tattoos or piercings).\n*   **Iron Levels:** You must have sufficient hemoglobin (iron) levels in your blood.\n\nPlease keep in mind that **no assistant can guarantee your eligibility to donate.** Every donor must undergo a formal screening process by trained medical professionals at a donation center to ensure it is safe for both you and the recipient.",
  },
  {
    id: "prepare-for-donation",
    question: "How should I prepare for blood donation?",
    keywords: [
      "prepare for blood donation",
      "preparation",
      "before donating",
      "before donation",
      "eat before",
      "drink water before",
      "photo id",
      "what to bring",
      "before i donate",
    ],
    answer:
      "To prepare for blood donation:\n\n*   Eat an iron-rich, balanced meal and drink plenty of water beforehand.\n*   Get a good night's sleep and avoid alcohol before donating.\n*   Carry a valid photo ID for standard hospital blood bank registration.\n*   Wear loose clothing with sleeves that can be rolled up easily.\n\nHospital staff will still conduct a short pre-donation screening on site to confirm you are ready.",
  },
  {
    id: "after-donating",
    question: "What should I do after donating blood?",
    keywords: [
      "after donating",
      "after donation",
      "aftercare",
      "aftercare following",
      "after i donate",
      "rest after",
      "bandage",
    ],
    answer:
      "After donating blood:\n\n*   Rest for a short while and have light refreshments provided at the center.\n*   Drink extra fluids over the next 24 hours.\n*   Keep the bandage on for a few hours and avoid heavy lifting or strenuous exercise for the rest of the day.\n*   If you feel dizzy or notice persistent bleeding at the puncture site, sit or lie down and let the staff know.\n\nThank you for donating — your contribution can save lives. Vena also tracks a 56-day healthy cooldown reminder before your next whole-blood donation.",
  },
  {
    id: "register-as-donor",
    question: "How do I register as a donor on Vena?",
    keywords: [
      "register as a donor",
      "create an account",
      "sign up",
      "join as a donor",
      "become a donor",
      "create donor account",
    ],
    answer:
      "To register as a donor on Vena:\n\n1. Open the **Become a Donor** page.\n2. Enter your full name, a valid email address, your blood group, district, and upazila.\n3. Optionally upload a profile photo (JPG or PNG up to 2 MB).\n4. Set a password (at least 8 characters), confirm it, and accept the Platform Terms.\n5. Submit — new accounts start with the **donor** role and **active** status.\n\nYou can then sign in and manage your requests from your donor dashboard.",
  },
  {
    id: "create-donation-request",
    question: "How do I create a blood donation request?",
    keywords: [
      "create a donation request",
      "create request",
      "publish a request",
      "post a request",
      "request blood",
      "need blood",
      "urgent blood",
    ],
    answer:
      "Any active donor can create a donation request from the donor dashboard:\n\n1. Go to **Create Donation Request**.\n2. Enter the recipient's name, district and upazila, hospital name, and full address.\n3. Choose the required blood group, donation date and time, and write a short message explaining why blood is needed.\n4. Submit — the request is published immediately with **Pending** status.\n\nBlocked accounts cannot create requests. Your name and email are filled in automatically from your account.",
  },
  {
    id: "find-a-donor",
    question: "How do I find a donor?",
    keywords: [
      "find a donor",
      "find donors",
      "search for a donor",
      "search donors",
      "looking for a donor",
      "compatible donor",
    ],
    answer:
      "You can find donors two ways on Vena:\n\n*   **Find Donors page:** search verified donors by blood group, district, and upazila.\n*   **Donation Requests page:** browse upcoming pending requests — including a “Needed Today” priority section — and open a request's details to confirm if you are a match.\n\nOnly confirmed matches reveal contact details, which keeps everyone's information private.",
  },
  {
    id: "privacy-and-contact-details",
    question: "Who can see my contact details?",
    keywords: [
      "contact details",
      "my email",
      "privacy",
      "who can see",
      "masked",
      "personal information",
      "phone number",
    ],
    answer:
      "Vena is privacy-first:\n\n*   Contact details remain **masked until a match is confirmed**.\n*   Before confirmation, only approved public information is displayed (for example, the requester's name and district).\n*   After a donor confirms a request, their name and email appear as the assigned donor on that request so coordination can happen.\n\nEmail addresses on accounts cannot be changed, to protect account security.",
  },
  {
    id: "confirm-donate-now",
    question: "What happens when I click Donate Now?",
    keywords: [
      "donate now",
      "confirm a request",
      "confirm donation",
      "assigned donor",
      "claim a request",
      "click donate",
    ],
    answer:
      "When you click **Donate Now** on a pending request's details page:\n\n1. A confirmation dialog summarizes the blood group, hospital, date, and time.\n2. Confirming assigns **you** as the donor — the status changes from **Pending** to **In Progress**.\n3. Only one user can confirm each request; once assigned, the Donate Now button disappears for everyone else, including the requester.\n\nThe requester cannot donate to their own request. Donors, volunteers, and admins may all confirm someone else's pending request.",
  },
  {
    id: "request-statuses",
    question: "What do donation request statuses mean?",
    keywords: [
      "request status",
      "statuses mean",
      "pending mean",
      "in progress mean",
      "what does pending",
      "status meaning",
    ],
    answer:
      "Every donation request moves through these statuses:\n\n*   **Pending** — published and waiting for a donor to confirm.\n*   **In Progress** — a donor has confirmed and is assigned to the request.\n*   **Done** — the donation has been completed.\n*   **Canceled** — the request was canceled and no longer needs a donor.\n\nYou can track your own requests any time from **My Donation Requests** in the donor dashboard.",
  },
  {
    id: "donation-cooldown",
    question: "How often can I donate blood?",
    keywords: [
      "how often can i donate",
      "cooldown",
      "56-day",
      "56 day",
      "donate again",
      "interval",
      "recently donated",
    ],
    answer:
      "Vena tracks a **56-day healthy cooldown** reminder after a whole-blood donation, so your body has time to recover before donating again.\n\nYour personal interval can vary with your health and the center's screening results, so the medical staff at the donation center always make the final decision on site. If you donated recently, mention it during screening.",
  },
  {
    id: "contribute-funds",
    question: "How can I contribute funds to Vena?",
    keywords: [
      "contribute funds",
      "give a fund",
      "donate money",
      "community funding",
      "funding",
      "give funds",
    ],
    answer:
      "Community funding keeps the lifesaving work moving:\n\n1. Open **Funding** from your donor dashboard.\n2. Choose **Give a fund** and enter an amount in BDT.\n3. Complete payment securely through Stripe checkout.\n\nSuccessful contributions appear in the Recent contributions list with Paid status, and the total raised banner updates on the funding page. If a payment is canceled, you are not charged.",
  },
  {
    id: "volunteer-role",
    question: "What can volunteers do on Vena?",
    keywords: [
      "volunteer",
      "volunteers do",
      "volunteer role",
      "volunteer console",
    ],
    answer:
      "Volunteers keep the network moving:\n\n*   View **all** blood donation requests across the platform.\n*   Filter requests by status and search by patient, location, or blood group.\n*   Update a request's status as donations progress (Pending → In Progress → Done, or Canceled).\n\nVolunteers cannot create or delete requests, manage user accounts, or change roles — those actions stay with donors and administrators.\n\nDonors, volunteers, and admins may all confirm (Donate Now) another user's pending request.",
  },
  {
    id: "update-profile",
    question: "How do I update my profile?",
    keywords: [
      "update my profile",
      "edit profile",
      "change my blood group",
      "change district",
      "profile photo",
      "update avatar",
    ],
    answer:
      "To update your profile:\n\n1. Open **My Profile** in your dashboard.\n2. Your name, blood group, district, and upazila are shown in a read-only view.\n3. Choose **Edit Profile** to change your name, blood group, district/upazila, or profile photo (JPG/PNG up to 2 MB).\n4. Save — a confirmation toast appears when the update succeeds.\n\nYour email address cannot be changed, to protect account security. New accounts are donors by default; role changes are made by administrators.",
  },
];
