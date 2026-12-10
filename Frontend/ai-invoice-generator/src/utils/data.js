import { BarChart2, FileText, LayoutDashboard, Mail, Plus, Sparkles, User } from "lucide-react";

export const FEATURES = [
  {
    icon: Sparkles,
    title: "AI Invoice Generation",
    description:
      "Paste any text, email or receipt and let our AI build a complete, professional invoice for you in seconds.",
  },
  {
    icon: BarChart2,
    title: "AI-Powered Dashboard",
    description:
      "Get smart, actionable insights about your finances, generated automatically by our AI analyst.",
  },
  {
    icon: Mail,
    title: "Smart Reminders",
    description:
      "Generate polite, professional payment reminder emails for unpaid invoices with a single click.",
  },
  {
    icon: FileText,
    title: "Easy Invoice Management",
    description:
      "Manage all your invoices in one place, track payments and print or download them as PDF.",
  },
];

export const TESTIMONIALS = [
  {
    quote:
      "This app saved me so much time and effort. I can now create professional invoices in seconds just by pasting text or emails.",
    name: "Kawsar Ahmed",
    title: "Freelancer",
  },
  {
    quote:
      "A game-changer for my small business! I no longer worry about formatting or missing details in my invoices.",
    name: "Mira Rahman",
    title: "Small Business Owner",
  },
  {
    quote:
      "Super easy to use and beautifully designed. I love how quickly I can generate and share invoices with clients.",
    name: "Rakibul Islam",
    title: "Graphic Designer",
  },
];

export const FAQS = [
  {
    question: "How does AI Invoice Generator create invoices?",
    answer:
      "Simply paste any text that contains invoice details — like an email, a list of services, or a payment summary — and AI Invoice Generator will automatically fill in a professional invoice for you to review and save.",
  },
  {
    question: "Is it free to use?",
    answer:
      "Yes. Create an account and start generating invoices right away — no credit card required.",
  },
  {
    question: "Can I edit an invoice after the AI creates it?",
    answer:
      "Of course. Every field the AI fills in can be reviewed and edited before you save, and you can edit saved invoices at any time.",
  },
  {
    question: "How do payment reminders work?",
    answer:
      "For any unpaid invoice, click the reminder button and the AI writes a polite, ready-to-send email using your real invoice and business details. Copy it and send it from your own inbox.",
  },
  {
    question: "Can I ask the AI questions about my invoices?",
    answer:
      "Yes. After you log in, click the chat button at the bottom-right of any page and ask things like “Which invoices are overdue?” or “How much does Nova Studio owe me?”. The assistant answers only from your own invoice data.",
  },
  {
    question: "Can other information be added to an invoice?",
    answer:
      "Yes! You can add notes, payment terms, due dates and tax per line item for better clarity and record keeping.",
  },
  {
    question: "Can I download or print my invoices?",
    answer:
      "Yes. Open any invoice and use “Print or Download” to print it or save it as a PDF from your browser.",
  },
];

// Navigation items configuration
export const NAVIGATION_MENU = [
  { id: "dashboard", name: "Dashboard", icon: LayoutDashboard },
  { id: "invoices", name: "Invoices", icon: FileText },
  { id: "invoices/new", name: "Create Invoice", icon: Plus },
  { id: "profile", name: "Profile", icon: User },
];
