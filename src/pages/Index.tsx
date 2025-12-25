import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/hooks/useAuth";
import { Gamepad2, Users, Zap, Shield } from "lucide-react";

const Index = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <Navbar user={user} />
      
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-4 overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-gradient-hero" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-secondary/10 rounded-full blur-[100px]" />
        
        <div className="container mx-auto relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            {/* Hebrew Title */}
            <h1 className="font-gaming text-5xl md:text-7xl font-bold mb-4 animate-slide-up" dir="rtl">
              <span className="gradient-text">מציאת שחקנים לCS2</span>
            </h1>
            
            <h2 className="font-gaming text-3xl md:text-4xl font-bold text-foreground mb-6 animate-slide-up" style={{ animationDelay: "0.1s" }}>
              Israeli CS2 Matchmaking
            </h2>
            
            <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: "0.2s" }}>
              The ultimate platform for Israeli CS2 players to find lobbies, 
              connect with teammates, and dominate together.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: "0.3s" }}>
              <Link to="/lobbies">
                <Button variant="hero" size="xl">
                  <Gamepad2 className="w-5 h-5" />
                  Browse Lobbies
                </Button>
              </Link>
              {!user && (
                <Link to="/auth?mode=signup">
                  <Button variant="hero-outline" size="xl">
                    Create Account
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <h3 className="font-gaming text-3xl md:text-4xl font-bold text-center mb-12">
            Why <span className="text-primary">CS2IL</span>?
          </h3>
          
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Users className="w-8 h-8" />}
              title="Find Your Squad"
              description="Connect with Israeli players of all skill levels. From casual to competitive, find the perfect teammates."
            />
            <FeatureCard
              icon={<Zap className="w-8 h-8" />}
              title="Multiple Game Modes"
              description="5v5 Competitive, Wingman, Surf, Retake - whatever your preference, we've got you covered."
            />
            <FeatureCard
              icon={<Shield className="w-8 h-8" />}
              title="Real-Time Updates"
              description="See live lobby status, player counts, and join games instantly with our real-time system."
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border/50">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-6 h-6 text-primary" />
              <span className="font-gaming text-lg font-bold">
                CS2<span className="text-primary">IL</span>
              </span>
            </div>
            <p className="text-muted-foreground text-sm">
              © 2024 CS2IL. Made for Israeli gamers.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

function FeatureCard({ 
  icon, 
  title, 
  description 
}: { 
  icon: React.ReactNode; 
  title: string; 
  description: string; 
}) {
  return (
    <div className="glass-card rounded-xl p-8 hover-lift">
      <div className="w-16 h-16 rounded-xl bg-primary/20 flex items-center justify-center mb-6 text-primary">
        {icon}
      </div>
      <h4 className="font-gaming text-xl font-bold text-foreground mb-3">
        {title}
      </h4>
      <p className="text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

export default Index;
