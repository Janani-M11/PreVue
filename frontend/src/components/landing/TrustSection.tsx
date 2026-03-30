import { motion } from "framer-motion";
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
    <section className="py-24 bg-secondary/30 dark:bg-card relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            Fair & Transparent
          </h2>
          <p className="text-lg text-muted-foreground">
            Objective evaluations with clear scoring. Every interview is assessed fairly and transparently.
          </p>
        </motion.div>

        {/* Trust Points Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
          {trustPoints.map((point, index) => (
            <motion.div
              key={point.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="p-8 rounded-3xl bg-card border border-border backdrop-blur-xl hover:bg-secondary transition-all duration-300 shadow-soft hover:shadow-medium"
            >
              <div className="w-12 h-12 rounded-xl bg-indigo/20 flex items-center justify-center mb-6">
                <point.icon className="w-6 h-6 text-indigo" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">
                {point.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {point.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TrustSection;
