import { Quote } from "lucide-react";
import { TESTIMONIALS } from "../../utils/data";

const Testimonials = () => {
  return (
    <section id="testimonials" className="py-16 sm:py-20 lg:py-28 bg-brand-950 scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12 sm:mb-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-accent-400 mb-3">
            Testimonials
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
            Customer Feedback
          </h2>
          <p className="text-lg sm:text-xl text-brand-100/80 max-w-3xl mx-auto">
            Trusted by freelancers and small businesses
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
          {TESTIMONIALS.map((testimonial) => (
            <figure
              key={testimonial.name}
              className="bg-white/[0.06] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col"
            >
              <Quote className="w-8 h-8 text-accent-400 mb-4" />
              <blockquote className="text-brand-50 mb-6 leading-relaxed text-base sm:text-lg flex-1">
                “{testimonial.quote}”
              </blockquote>
              <figcaption className="flex items-center gap-4">
                <span
                  className="w-12 h-12 rounded-full bg-brand-700 border-2 border-white/20 flex items-center justify-center text-white font-semibold"
                  aria-hidden="true"
                >
                  {testimonial.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")
                    .slice(0, 2)}
                </span>
                <div>
                  <p className="font-semibold text-white">{testimonial.name}</p>
                  <p className="text-brand-200/80 text-sm">{testimonial.title}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
