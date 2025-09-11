import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Heart, Zap } from "lucide-react";

export default function Header() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Base de données", active: location === "/" },
    { href: "/comparison", label: "Comparateur", active: location === "/comparison" },
    { href: "/favorites", label: "Favoris", active: location === "/favorites" },
    { href: "/api-docs", label: "API", active: location === "/api-docs" },
  ];

  return (
    <header className="bg-card border-b border-border sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-4">
            <Link href="/" className="flex items-center space-x-2" data-testid="link-home">
              <div className="w-8 h-8 heating-gradient rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-foreground">ChauffageDB</h1>
            </Link>
            <nav className="hidden md:flex space-x-6">
              {navItems.map((item) => (
                <Link key={item.href} href={item.href}>
                  <Button
                    variant="ghost"
                    className={item.active ? "text-primary font-medium" : "text-muted-foreground hover:text-foreground"}
                    data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
                  >
                    {item.label}
                  </Button>
                </Link>
              ))}
            </nav>
          </div>
          
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm" data-testid="button-favorites">
              <Heart className="w-5 h-5" />
            </Button>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-muted-foreground">Professionnel</span>
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-xs font-semibold text-primary-foreground">A</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
