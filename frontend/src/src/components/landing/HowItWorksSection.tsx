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
    <section id="how-it-works" className="py-24 bg-secondary/30">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            How It Works
          </h2>
          <p className="text-lg text-muted-foreground">
            Simple steps to get started
          </p>
        </div>

        {/* Steps */}
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={step.number} className="relative">
                {/* Connector Line */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-10 left-full w-full h-px bg-border -translate-x-1/2" />
                )}
                
                <div className="text-center">
                  {/* Step Number */}
                  <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-card border border-border shadow-soft mb-6">
                    <step.icon className="w-8 h-8 text-foreground" />
                  </div>
                  
                  {/* Number Badge */}
                  <div className="text-xs font-bold text-indigo mb-2 tracking-widest">
                    STEP {step.number}
                  </div>
                  
                  {/* Title */}
                  <h3 className="font-semibold text-foreground mb-2">
                    {step.title}
                  </h3>
                  
                  {/* Description */}
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
