import { Link } from "react-router-dom";
import { ArrowRight, Bot, CheckCircle2, MessageCircle, Send } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const POINTS = [
  "Ask in plain words, like you would ask a colleague",
  "Answers come only from your own invoices",
  "Find unpaid and overdue invoices in seconds",
];

// A static example conversation, so visitors can see what the assistant does.
const DEMO_MESSAGES = [
  { role: "user", content: "Which invoices are overdue?" },
  {
    role: "assistant",
    content:
      "You have 2 overdue invoices:\n• INV-004 – Nova Studio – $1,250.00 (due Nov 28)\n• INV-007 – Green Leaf Café – $480.00 (due Dec 2)",
  },
  { role: "user", content: "How much is unpaid in total?" },
  { role: "assistant", content: "Your 5 unpaid invoices add up to $3,915.50." },
];

const ChatbotShowcase = () => {
  const { isAuthenticated } = useAuth();

  return (
    <section id="assistant" className="py-16 sm:py-20 lg:py-28 bg-brand-50/50 scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700 mb-3">
            AI Invoice Assistant
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4">
            Just ask about your invoices
          </h2>
          <p className="text-lg text-slate-600 mb-8 leading-relaxed">
            No more digging through lists. Open the chat from any page and ask who owes you,
            what's overdue or how much you earned from a client. The AI answers using your
            real invoice data.
          </p>

          <ul className="space-y-3 mb-8">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-slate-700">
                <CheckCircle2 className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
                {point}
              </li>
            ))}
          </ul>

          <Link
            to={isAuthenticated ? "/dashboard" : "/signup"}
            className="inline-flex items-center justify-center gap-2 bg-brand-700 hover:bg-brand-800 text-white px-6 py-3 rounded-xl font-semibold transition-colors duration-200 shadow-lg shadow-brand-700/20"
          >
            {isAuthenticated ? "Open the Assistant" : "Try the Assistant Free"}
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>

        {/* Example chat window */}
        <div className="relative max-w-md w-full mx-auto lg:ml-auto" aria-label="Example conversation">
          <div
            className="absolute -inset-4 rounded-[2rem] bg-brand-100/70 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative bg-white border border-slate-200 rounded-2xl shadow-2xl shadow-slate-300/50 overflow-hidden">
            <div className="flex items-center gap-2 px-4 h-14 bg-brand-700 text-white">
              <Bot className="w-5 h-5" />
              <span className="font-semibold text-sm">Invoice Assistant</span>
            </div>

            <div className="p-4 space-y-3 bg-slate-50">
              {DEMO_MESSAGES.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm whitespace-pre-line ${
                      m.role === "user"
                        ? "bg-brand-700 text-white rounded-br-sm"
                        : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 p-3 border-t border-slate-200">
              <div className="flex-1 h-10 px-3 flex items-center text-sm text-slate-400 border border-slate-200 rounded-lg">
                Ask about your invoices...
              </div>
              <div className="h-10 w-10 inline-flex items-center justify-center rounded-lg bg-brand-700 text-white">
                <Send className="w-4 h-4" />
              </div>
            </div>
          </div>

          <div
            className="absolute -bottom-5 -right-3 sm:-right-5 h-14 w-14 inline-flex items-center justify-center rounded-full bg-brand-700 text-white shadow-lg"
            aria-hidden="true"
          >
            <MessageCircle className="w-6 h-6" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default ChatbotShowcase;
