import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import Header from "@/components/header";
import EquipmentCard from "@/components/equipment-card";
import ComparisonPanel from "@/components/comparison-panel";
import { Button } from "@/components/ui/button";
import { useFavorites } from "@/hooks/use-favorites";
import { useComparison } from "@/hooks/use-comparison";
import { type EquipmentWithRelations } from "@shared/schema";
import { Heart, Home } from "lucide-react";

export default function Favorites() {
  const { favorites, toggleFavorite } = useFavorites("temp-user-id"); // TODO: Replace with actual user ID
  const { comparison, addToComparison, removeFromComparison, clearComparison } = useComparison();

  const { data: favoriteEquipment = [], isLoading } = useQuery<EquipmentWithRelations[]>({
    queryKey: ['/api/equipment/favorites', favorites],
    queryFn: async () => {
      if (favorites.length === 0) return [];
      const params = new URLSearchParams();
      favorites.forEach(id => params.append('ids', id));
      const response = await fetch(`/api/equipment?${params}`);
      if (!response.ok) throw new Error('Failed to fetch favorites');
      return response.json();
    },
    enabled: favorites.length > 0,
  });

  const handleEquipmentAction = (equipmentId: string, action: 'favorite' | 'compare') => {
    if (action === 'favorite') {
      toggleFavorite(equipmentId);
    } else {
      if (comparison.includes(equipmentId)) {
        removeFromComparison(equipmentId);
      } else {
        addToComparison(equipmentId);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Header />
      
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-6 sm:py-8">
        {/* Page Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center gap-3 mb-3">
            <Heart className="h-6 w-6 sm:h-8 sm:w-8 text-destructive fill-current" />
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground" data-testid="text-favorites-title">
              Mes Favoris
            </h1>
          </div>
          <p className="text-sm sm:text-base text-muted-foreground">
            {favorites.length === 0 ? (
              "Vous n'avez pas encore ajouté d'équipements à vos favoris"
            ) : (
              `${favorites.length} équipement${favorites.length > 1 ? 's' : ''} sauvegardé${favorites.length > 1 ? 's' : ''}`
            )}
          </p>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-lg p-4 sm:p-6 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-2"></div>
                <div className="h-6 bg-muted rounded w-2/3 mb-4"></div>
                <div className="space-y-2 mb-4">
                  <div className="h-3 bg-muted rounded"></div>
                  <div className="h-3 bg-muted rounded"></div>
                  <div className="h-3 bg-muted rounded"></div>
                </div>
                <div className="h-8 bg-muted rounded"></div>
              </div>
            ))}
          </div>
        ) : favorites.length === 0 ? (
          <div className="text-center py-12 sm:py-16 px-4">
            <Heart className="h-16 w-16 sm:h-20 sm:w-20 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-2">
              Aucun favori pour le moment
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mb-6 max-w-md mx-auto">
              Commencez à ajouter des équipements à vos favoris pour les retrouver facilement ici.
            </p>
            <Link href="/">
              <Button className="h-11" data-testid="button-browse-equipment">
                <Home className="mr-2 h-4 w-4" />
                Parcourir les équipements
              </Button>
            </Link>
          </div>
        ) : (
          <div 
            className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 md:gap-6 mb-20 md:mb-6"
            data-testid="favorites-grid"
          >
            {favoriteEquipment.map((item) => (
              <EquipmentCard
                key={item.id}
                equipment={item}
                isFavorite={true}
                isInComparison={comparison.includes(item.id)}
                onAction={handleEquipmentAction}
              />
            ))}
          </div>
        )}
      </div>

      <ComparisonPanel 
        equipmentIds={comparison}
        onRemove={removeFromComparison}
        onClear={clearComparison}
      />
    </div>
  );
}
