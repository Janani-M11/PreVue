import { motion } from "framer-motion";
import { UserPlus, Settings, Play, FileCheck } from "lucide-react";

const steps = [
  {
    number: "01",
    icon: UserPlus,
    title: "Create Your Account",
    description: "Sign up as a candidate or recruiter. Recruiters require admin approval for enhanced security."
  },
  {
    number: "02",
    icon: Settings,
    title: "Configure Interview",
    description: "Select job roles, difficulty levels, and interview parameters tailored to your needs."
  },
  {
    number: "03",
    icon: Play,
    title: "Start Interview",
    description: "Experience adaptive AI-driven interviews with real-time question generation and assessment."
  },
  {
    number: "04",
    icon: FileCheck,
    title: "Review Results",
    description: "Access detailed performance reports with explainable scores and improvement insights."
  }
];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-24 bg-secondary/30 dark:bg-card relative overflow-hidden">
      {/* Background patterns */}
      <div className="absolute inset-0 opacity-5 dark:opacity-10"
        style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, hsl(var(--foreground) / 0.15) 1px, transparent 0)', backgroundSize: '40px 40px' }} />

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
            How It Works
          </h2>
          <p className="text-lg text-muted-foreground">
            Simple steps to get started
          </p>
        </motion.div>

        {/* Steps */}
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
            {steps.map((step, index) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="relative"
              >
                {/* Connector Line (Desktop) */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-12 left-[60%] w-[80%] h-px bg-gradient-to-r from-indigo/50 to-transparent" />
                )}

                <div className="text-center group">
                  {/* Step Icon Container */}
                  <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-[2rem] bg-secondary dark:bg-white/5 border border-border dark:border-white/10 shadow-soft mb-8 group-hover:bg-indigo/20 group-hover:border-indigo/40 transition-all duration-500 transform group-hover:-translate-y-2">
                    <step.icon className="w-10 h-10 text-foreground" />
                    <div className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-indigo flex items-center justify-center text-sm font-bold text-white shadow-lg">
                      {step.number}
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-2xl font-bold text-foreground mb-4">
                    {step.title}
                  </h3>

                  {/* Description */}
                  <p className="text-muted-foreground leading-relaxed text-base">
                    {step.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
