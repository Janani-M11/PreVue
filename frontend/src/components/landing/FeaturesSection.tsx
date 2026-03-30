import { motion } from "framer-motion";
import {
  Brain,
  BarChart3,
  Shield,
  Zap,
  Users,
  FileText,
  Target,
  TrendingUp
} from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "Adaptive Interviews",
    description: "AI adjusts question difficulty based on candidate performance for better skill assessment.",
    color: "indigo"
  },
  {
    icon: Zap,
    title: "AI-Generated Variants",
    description: "Semantically equivalent question variations prevent memorization while maintaining assessment consistency.",
    color: "accent"
  },
  {
    icon: BarChart3,
    title: "Multi-Modal Evaluation",
    description: "Scoring based on semantic relevance, speech fluency, and engagement behavior.",
    color: "indigo"
  },
  {
    icon: Shield,
    title: "Fair & Transparent",
    description: "Objective scoring reduces bias and provides clear evaluation breakdowns.",
    color: "accent"
  },
  {
    icon: Users,
    title: "Recruiter Analytics",
    description: "Compare candidates objectively with detailed performance metrics and ranking tools.",
    color: "indigo"
  },
  {
    icon: FileText,
    title: "Detailed Reports",
    description: "Generate performance reports with feedback and suggestions for improvement.",
    color: "accent"
  },
  {
    icon: Target,
    title: "Role-Based Assessment",
    description: "Customized interview paths tailored to specific job roles and required competencies.",
    color: "indigo"
  },
  {
    icon: TrendingUp,
    title: "Performance Tracking",
    description: "Track improvement over time with detailed analytics and progress visualization.",
    color: "accent"
  }
];

const FeaturesSection = () => {
  return (
    <section id="features" className="relative py-32 bg-background overflow-hidden">
      {/* Subtle background pattern */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/30 to-background" />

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
            Features
          </h2>
          <p className="text-lg text-muted-foreground">
            Tools for candidates and recruiters
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.05 }}
              whileHover={{ y: -10, transition: { duration: 0.3 } }}
              className="group p-8 rounded-[2rem] bg-card backdrop-blur-xl border border-border hover:border-indigo/50 hover:bg-secondary transition-all duration-300 shadow-soft hover:shadow-medium"
            >
              <div className={`w-14 h-14 rounded-2xl ${feature.color === 'indigo' ? 'bg-indigo/20 text-indigo' : 'bg-accent/20 text-accent'} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500`}>
                <feature.icon className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3 tracking-tight">
                {feature.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed text-base">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
