import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-screen flex items-center justify-center pt-16 overflow-hidden">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroBg})` }}
      />
      
      {/* Overlay gradient for text readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-navy/40 via-navy/60 to-navy/90" />
      
      {/* Animated Glow Effects */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-indigo/20 rounded-full blur-[120px] animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-accent/15 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '1s' }} />

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge - Glassmorphic */}
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 mb-8 animate-fade-in shadow-lg">
            <Sparkles className="w-4 h-4 text-indigo" />
            <span className="text-sm font-medium text-white">
              Interview Platform
            </span>
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-tight tracking-tight mb-6 animate-slide-up drop-shadow-2xl">
            AI-Powered Interview
            <span className="block bg-gradient-to-r from-indigo to-accent bg-clip-text text-transparent">Simulations</span>
          </h1>

          {/* Subheadline */}
          <p className="text-lg sm:text-xl text-white/80 max-w-2xl mx-auto mb-10 leading-relaxed animate-slide-up" style={{ animationDelay: '0.1s' }}>
            Practice interviews or assess candidates with adaptive AI. Get objective feedback and make informed hiring decisions.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <Button 
              variant="hero" 
              size="xl" 
              onClick={() => navigate("/auth?mode=signup")}
              className="group bg-indigo hover:bg-indigo/90 shadow-glow"
            >
              Get Started
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </Button>
            <Button 
              variant="hero-outline" 
              size="xl"
              onClick={() => navigate("/auth")}
              className="border-white/30 text-white hover:bg-white/10 backdrop-blur-sm"
            >
              Sign In
            </Button>
          </div>

          {/* Stats Cards - Glassmorphic */}
          <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-in" style={{ animationDelay: '0.4s' }}>
            {[
              { value: 'Adaptive', label: 'Question Difficulty' },
              { value: 'Real-time', label: 'Feedback & Scoring' },
              { value: 'Objective', label: 'Bias-Free Assessment' }
            ].map((stat, idx) => (
              <div 
                key={idx}
                className="p-6 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 hover:bg-white/10 transition-all duration-300 hover:scale-105"
              >
                <p className="text-3xl font-bold text-white mb-1">{stat.value}</p>
                <p className="text-sm text-white/60">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
