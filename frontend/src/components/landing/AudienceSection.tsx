import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  GraduationCap,
  Briefcase,
  CheckCircle2
} from "lucide-react";

const candidateFeatures = [
  "Practice with adaptive mock interviews",
  "Choose difficulty: Easy, Medium, Hard, or Adaptive",
  "Receive instant feedback and improvement tips",
  "Track your progress over time",
  "Prepare for real company interviews"
];

const recruiterFeatures = [
  "Create standardized interview sessions",
  "Invite and assess multiple candidates",
  "Compare candidates objectively",
  "Access detailed performance analytics",
  "Make data-driven hiring decisions"
];

const AudienceSection = () => {
  const navigate = useNavigate();

  return (
    <section className="py-24 bg-background relative overflow-hidden">
      {/* Decorative Blur */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[600px] bg-indigo/10 rounded-full blur-[120px] pointer-events-none" />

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
            Built for Everyone
          </h2>
          <p className="text-lg text-muted-foreground">
            Whether you're preparing for interviews or hiring top talent
          </p>
        </motion.div>

        {/* Audience Cards */}
        <div className="grid md:grid-cols-2 gap-10 max-w-6xl mx-auto">
          {/* For Candidates */}
          <motion.div
            id="for-candidates"
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="group p-8 rounded-2xl bg-card backdrop-blur-md border border-border hover:border-indigo/20 hover:bg-secondary transition-all duration-300 shadow-soft hover:shadow-medium"
          >
            <div className="w-12 h-12 rounded-xl bg-indigo/20 flex items-center justify-center mb-6">
              <GraduationCap className="w-6 h-6 text-indigo" />
            </div>

            <h3 className="text-2xl font-bold text-foreground mb-3">
              For Candidates
            </h3>
            <p className="text-muted-foreground mb-6">
              Practice interviews with AI-powered simulations. Get feedback and improve your skills.
            </p>

            <ul className="space-y-3 mb-8">
              {candidateFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-indigo shrink-0 mt-0.5" />
                  <span className="text-sm text-muted-foreground">{feature}</span>
                </li>
              ))}
            </ul>

            <Button
              variant="hero"
              className="group"
              onClick={() => navigate("/auth?mode=signup&role=candidate")}
            >
              Start Practicing
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </motion.div>

          {/* For Recruiters */}
          <motion.div
            id="for-recruiters"
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="group p-8 rounded-2xl bg-card backdrop-blur-md border border-border hover:border-indigo/20 hover:bg-secondary transition-all duration-300 shadow-soft hover:shadow-medium"
          >
            <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center mb-6">
              <Briefcase className="w-6 h-6 text-foreground" />
            </div>

            <h3 className="text-2xl font-bold text-foreground mb-3">
              For Recruiters
            </h3>
            <p className="text-muted-foreground mb-6">
              Assess candidates with objective, data-driven evaluations. Compare results and make informed decisions.
            </p>

            <ul className="space-y-3 mb-8">
              {recruiterFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                  <span className="text-sm text-muted-foreground">{feature}</span>
                </li>
              ))}
            </ul>

            <Button
              variant="hero-outline"
              className="group border-border text-foreground hover:bg-secondary"
              onClick={() => navigate("/auth?mode=signup&role=recruiter")}
            >
              Request Access
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AudienceSection;
