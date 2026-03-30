import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

const CTASection = () => {
  const navigate = useNavigate();

  return (
    <section className="py-32 bg-background relative overflow-hidden">
      {/* Decorative Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo/20 rounded-full blur-[140px] pointer-events-none" />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="max-w-5xl mx-auto text-center p-12 sm:p-20 rounded-[3rem] bg-card backdrop-blur-3xl border border-border shadow-large"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
            Get Started
          </h2>
          <p className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto">
            Start practicing interviews or assessing candidates today.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              variant="hero"
              size="xl"
              onClick={() => navigate("/auth?mode=signup")}
              className="group bg-indigo hover:bg-indigo/90 shadow-glow"
            >
              Sign Up
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </Button>
            <Button
              variant="hero-outline"
              size="xl"
              onClick={() => navigate("/contact")}
              className="border-border text-foreground hover:bg-secondary"
            >
              Contact Us
            </Button>
          </div>

          <p className="mt-8 text-sm text-muted-foreground">
            Free tier available
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default CTASection;
