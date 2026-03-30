import { Shield, Eye, Scale, Lock } from "lucide-react";

const trustPoints = [
  {
    icon: Shield,
    title: "Objective Assessment",
    description: "AI-driven evaluations reduce human bias and assess candidates based on their performance."
  },
  {
    icon: Eye,
    title: "Transparent Scoring",
    description: "Clear evaluation breakdowns show how scores are calculated."
  },
  {
    icon: Scale,
    title: "Standardized Process",
    description: "Consistent interview experiences across all candidates for comparable results."
  },
  {
    icon: Lock,
    title: "Data Privacy",
    description: "Secure storage protects all interview data with encryption and compliance standards."
  }
];

const TrustSection = () => {
  return (
    <section className="py-24 bg-hero-gradient text-primary-foreground">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Fair & Transparent
          </h2>
          <p className="text-lg text-primary-foreground/80">
            Objective evaluations with clear scoring. Every interview is assessed fairly and transparently.
          </p>
        </div>

        {/* Trust Points Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {trustPoints.map((point) => (
            <div 
              key={point.title}
              className="p-6 rounded-xl bg-primary-foreground/5 border border-primary-foreground/10 backdrop-blur-sm"
            >
              <div className="w-10 h-10 rounded-lg bg-primary-foreground/10 flex items-center justify-center mb-4">
                <point.icon className="w-5 h-5 text-primary-foreground" />
              </div>
              <h3 className="font-semibold text-primary-foreground mb-2">
                {point.title}
              </h3>
              <p className="text-sm text-primary-foreground/70 leading-relaxed">
                {point.description}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};

export default TrustSection;
