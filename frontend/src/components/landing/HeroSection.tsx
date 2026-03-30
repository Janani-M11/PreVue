import { useNavigate } from "react-router-dom";
import {
  motion,
  useScroll,
  useTransform,
  useMotionValue,
  useSpring,
  useMotionTemplate
} from "framer-motion";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";

const HeroSection = () => {
  const navigate = useNavigate();
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 500], [0, 200]);

  // Mouse parallax motion values - Start at center
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  // Smooth springs for the parallax
  const springX = useSpring(mouseX, { stiffness: 50, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 50, damping: 20 });

  // Map mouse position to larger movement ranges for more visible effect
  const moveX = useTransform(springX, [0, 1], [-60, 60]);
  const moveY = useTransform(springY, [0, 1], [-60, 60]);
  const moveXReverse = useTransform(springX, [0, 1], [80, -80]);
  const moveYReverse = useTransform(springY, [0, 1], [80, -80]);

  // Spotlight follow effect
  const spotlightX = useTransform(springX, [0, 1], ["0%", "100%"]);
  const spotlightY = useTransform(springY, [0, 1], ["0%", "100%"]);
  const spotlightBg = useMotionTemplate`radial-gradient(800px circle at ${spotlightX} ${spotlightY}, rgba(99, 102, 241, 0.15), transparent 80%)`;

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX / window.innerWidth);
      mouseY.set(e.clientY / window.innerHeight);
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [mouseX, mouseY]);

  return (
    <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden bg-background">
      {/* Background Image with Parallax */}
      <motion.div
        style={{ y: y1 }}
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20 dark:opacity-30 scale-110"
        initial={{ scale: 1.2 }}
        animate={{ scale: 1.1 }}
        transition={{ duration: 20, repeat: Infinity, repeatType: "reverse" }}
      >
        <div
          className="absolute inset-0"
          style={{ backgroundImage: `url(${heroBg})` }}
        />
      </motion.div>

      {/* Dynamic Overlay & Moving Grid */}
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/60 to-background" />

      {/* Interactive Spotlight */}
      <motion.div
        className="absolute inset-0 pointer-events-none z-0"
        style={{ background: spotlightBg }}
      />
      <div
        className="absolute inset-0 opacity-10 dark:opacity-20 pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(to right, hsl(var(--foreground) / 0.1) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--foreground) / 0.1) 1px, transparent 1px)`,
          backgroundSize: '100px 100px'
        }}
      />

      {/* Floating 3D Elements with Mouse Parallax - Increased Visibility */}
      <motion.div
        style={{ x: moveX, y: moveY }}
        className="absolute inset-0 pointer-events-none z-0"
      >
        {/* Large 3D Blob - Brighter & More Defined */}
        <motion.div
          animate={{
            y: [-30, 30],
            rotateZ: [0, 20, -20, 0],
            rotateX: [0, 40, -40, 0],
            rotateY: [0, 40, -40, 0],
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          style={{ perspective: 1000 }}
          className="absolute top-[10%] right-[5%] w-80 h-80 bg-gradient-to-br from-indigo/40 to-accent/20 rounded-[4rem] blur-xl backdrop-blur-2xl border border-indigo/20 dark:border-white/20 shadow-glow-sm"
        />

        {/* Medium 3D Orb - Faster & Brighter */}
        <motion.div
          animate={{
            y: [80, -80],
            rotateX: [0, 360],
            rotateY: [360, 0],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
          className="absolute bottom-[15%] left-[0%] w-64 h-64 bg-gradient-to-tr from-accent/20 to-indigo/40 rounded-full blur-2xl opacity-50 shadow-glow-sm"
        />

        <motion.div
          animate={{
            rotate: 360,
            scale: [1, 1.2, 1]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          style={{ x: moveXReverse, y: moveYReverse }}
          className="absolute top-[25%] left-[8%] w-32 h-32 border-2 border-indigo/20 dark:border-white/20 rounded-2xl backdrop-blur-md opacity-40 shadow-glow-sm"
        />

        {/* Small Fast Particles for Motion Feedback */}
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            animate={{
              x: [0, (i % 2 === 0 ? 1 : -1) * 100],
              y: [0, (i % 3 === 0 ? 1 : -1) * 100],
              opacity: [0, 0.6, 0],
            }}
            transition={{
              duration: 4 + (i % 4),
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.5
            }}
            className="absolute w-1.5 h-1.5 bg-indigo dark:bg-white rounded-full blur-[1px] pointer-events-none"
            style={{
              top: `${10 + (i * 7)}%`,
              left: `${15 + (i * 6)}%`,
            }}
          />
        ))}
      </motion.div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="max-w-5xl mx-auto text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-secondary/80 dark:bg-white/10 backdrop-blur-md border border-border dark:border-white/20 mb-8"
          >
            <Sparkles className="w-4 h-4 text-indigo" />
            <span className="text-sm font-medium text-foreground">
              Interview Platform
            </span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            whileHover={{ scale: 1.02 }}
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-foreground leading-tight tracking-tight mb-6 drop-shadow-2xl cursor-default"
          >
            AI-Driven Interview
            <span className="block bg-gradient-to-r from-indigo to-accent bg-clip-text text-transparent">Simulations</span>
          </motion.h1>

          {/* Subheadline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Practice interviews or assess candidates with adaptive AI. Get objective feedback and make informed hiring decisions.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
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
              className="border-border dark:border-white/30 text-foreground hover:bg-secondary dark:hover:bg-white/10 backdrop-blur-sm"
            >
              Sign In
            </Button>
          </motion.div>

          {/* Stats Cards */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.8 }}
            className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-4"
          >
            {[
              { value: 'Adaptive', label: 'Question Difficulty' },
              { value: 'Real-time', label: 'Feedback & Scoring' },
              { value: 'Objective', label: 'Bias-Free Assessment' }
            ].map((stat, idx) => (
              <motion.div
                key={idx}
                className="p-6 rounded-2xl bg-secondary/60 dark:bg-white/5 backdrop-blur-md border border-border dark:border-white/10 hover:bg-secondary dark:hover:bg-white/10 transition-all duration-300 hover:scale-105"
              >
                <p className="text-3xl font-bold text-foreground mb-1">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
