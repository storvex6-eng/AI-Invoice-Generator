import { FEATURES } from "../../utils/data";

const Features = () => {
  return (
    <section id="features" className="py-16 sm:py-20 lg:py-28 bg-white scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12 sm:mb-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700 mb-3">
            Features
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-4">
            Powerful Features to Run Your Business
          </h2>
          <p className="text-lg sm:text-xl text-slate-600 max-w-3xl mx-auto">
            Everything you need to manage your invoicing and get paid.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 lg:gap-8">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="group bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 hover:border-brand-200 hover:shadow-lg hover:shadow-brand-100/60 transition-all duration-300"
            >
              <div className="w-14 h-14 bg-brand-50 group-hover:bg-brand-100 rounded-2xl flex items-center justify-center mb-6 transition-colors">
                <feature.icon className="w-7 h-7 text-brand-700" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">{feature.title}</h3>
              <p className="text-slate-600 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
