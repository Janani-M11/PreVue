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
import heroBg from "@/assets/hero-bg.jpg";

const features = [
  {
    icon: Brain,
    title: "Adaptive Interviews",
    description: "AI adjusts question difficulty based on candidate performance for better skill assessment."
  },
  {
    icon: Zap,
    title: "AI-Generated Variants",
    description: "Semantically equivalent question variations prevent memorization while maintaining assessment consistency."
  },
  {
    icon: BarChart3,
    title: "Multi-Modal Evaluation",
    description: "Scoring based on semantic relevance, speech fluency, and engagement behavior."
  },
  {
    icon: Shield,
    title: "Fair & Transparent",
    description: "Objective scoring reduces bias and provides clear evaluation breakdowns."
  },
  {
    icon: Users,
    title: "Recruiter Analytics",
    description: "Compare candidates objectively with detailed performance metrics and ranking tools."
  },
  {
    icon: FileText,
    title: "Detailed Reports",
    description: "Generate performance reports with feedback and suggestions for improvement."
  },
  {
    icon: Target,
    title: "Role-Based Assessment",
    description: "Customized interview paths tailored to specific job roles and required competencies."
  },
  {
    icon: TrendingUp,
    title: "Performance Tracking",
    description: "Track improvement over time with detailed analytics and progress visualization."
  }
];

const FeaturesSection = () => {
  return (
    <section id="features" className="relative py-24 overflow-hidden">
      {/* Background */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroBg})` }}
      />
      <div className="absolute inset-0 bg-navy/95" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Features
          </h2>
          <p className="text-lg text-white/70">
            Tools for candidates and recruiters
          </p>
        </div>

        {/* Features Grid - Glassmorphic Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <div 
              key={feature.title}
              className="group p-6 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 hover:border-white/20 hover:scale-[1.02] transition-all duration-300"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center mb-4 group-hover:bg-indigo/30 transition-colors">
                <feature.icon className="w-6 h-6 text-white group-hover:text-indigo transition-colors" />
              </div>
              <h3 className="font-semibold text-white mb-2 text-lg">
                {feature.title}
              </h3>
              <p className="text-sm text-white/60 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
