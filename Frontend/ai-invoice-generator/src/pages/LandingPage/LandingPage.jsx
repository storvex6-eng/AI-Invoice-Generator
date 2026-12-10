import Header from "../../components/landing/Header";
import Hero from "../../components/landing/Hero";
import Features from "../../components/landing/Features";
import ChatbotShowcase from "../../components/landing/ChatbotShowcase";
import Testimonials from "../../components/landing/Testimonials";
import Faqs from "../../components/landing/Faqs";
import Footer from "../../components/landing/Footer";

const LandingPage = () => {
  return (
    <div className="bg-white text-slate-600 overflow-x-hidden">
      <Header />
      <main>
        <Hero />
        <Features />
        <ChatbotShowcase />
        <Testimonials />
        <Faqs />
      </main>
      <Footer />
    </div>
  );
};

export default LandingPage;
