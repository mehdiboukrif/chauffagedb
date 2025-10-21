import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Heart, Plus, CheckCircle } from "lucide-react";
import { type EquipmentWithRelations } from "@shared/schema";

interface EquipmentCardProps {
  equipment: EquipmentWithRelations;
  isFavorite: boolean;
  isInComparison: boolean;
  onAction: (equipmentId: string, action: 'favorite' | 'compare') => void;
}

export default function EquipmentCard({ equipment, isFavorite, isInComparison, onAction }: EquipmentCardProps) {
  const getEquipmentTypeBadgeColor = (category: string) => {
    switch (category.toLowerCase()) {
      case 'boiler': return 'bg-accent text-accent-foreground';
      case 'heat_pump': return 'bg-chart-1 text-white';
      case 'wood': return 'bg-chart-3 text-white';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const formatPrice = (min?: string | null, max?: string | null) => {
    if (!min) return 'Prix sur demande';
    const minPrice = parseFloat(min);
    if (!max || min === max) {
      return `${minPrice.toLocaleString()} €`;
    }
    const maxPrice = parseFloat(max);
    return `${minPrice.toLocaleString()} - ${maxPrice.toLocaleString()} €`;
  };

  const formatPower = (min?: string | null, max?: string | null) => {
    if (!min) return 'Non spécifié';
    const minPower = parseFloat(min);
    if (!max || min === max) {
      return `${minPower} kW`;
    }
    const maxPower = parseFloat(max);
    return `${minPower} - ${maxPower} kW`;
  };

  return (
    <div 
      className={`bg-card border rounded-lg p-4 sm:p-6 hover:shadow-lg transition-shadow ${isInComparison ? 'ring-2 ring-primary' : 'border-border'}`}
      data-testid={`equipment-card-${equipment.id}`}
    >
      <div className="flex flex-col sm:flex-row items-start justify-between mb-4 gap-3">
        <div className="flex-1 w-full">
          <div className="flex items-center justify-between sm:justify-start space-x-2 mb-2">
            <Badge className={getEquipmentTypeBadgeColor(equipment.equipmentType.category)}>
              {equipment.equipmentType.name.toUpperCase()}
            </Badge>
            {equipment.etasEfficiency && (
              <div className="efficiency-badge text-white px-2 py-1 rounded text-xs font-bold sm:hidden" data-testid={`text-etas-${equipment.id}`}>
                {equipment.etasEfficiency}% ETAS
              </div>
            )}
            <button
              className={`transition-colors p-2 sm:p-0 ${isFavorite ? 'text-destructive' : 'text-muted-foreground hover:text-destructive'}`}
              onClick={() => onAction(equipment.id, 'favorite')}
              data-testid={`button-favorite-${equipment.id}`}
            >
              <Heart className="w-5 h-5 sm:w-4 sm:h-4" />
            </button>
          </div>
          <Link href={`/equipment/${equipment.id}`}>
            <h3 
              className="font-bold text-base sm:text-lg text-foreground hover:text-primary transition-colors cursor-pointer line-clamp-2"
              data-testid={`text-model-${equipment.id}`}
            >
              {equipment.model}
            </h3>
          </Link>
          <p className="text-muted-foreground text-sm mt-1" data-testid={`text-brand-${equipment.id}`}>
            {equipment.brand.name}
          </p>
        </div>
        <div className="text-right hidden sm:block">
          {equipment.etasEfficiency && (
            <div className="efficiency-badge text-white px-2 py-1 rounded text-xs font-bold" data-testid={`text-etas-mobile-${equipment.id}`}>
              {equipment.etasEfficiency}% ETAS
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2 sm:space-y-3 mb-4">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Puissance:</span>
          <span className="font-semibold text-foreground" data-testid={`text-power-${equipment.id}`}>
            {formatPower(equipment.powerMin, equipment.powerMax)}
          </span>
        </div>
        
        {equipment.installationType && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Type:</span>
            <span className="font-semibold text-foreground truncate ml-2" data-testid={`text-installation-${equipment.id}`}>
              {equipment.installationType}
            </span>
          </div>
        )}
        
        {equipment.certifications && equipment.certifications.length > 0 && (
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Certification:</span>
            <span className="font-semibold text-foreground truncate ml-2" data-testid={`text-certifications-${equipment.id}`}>
              {equipment.certifications.join(' • ')}
            </span>
          </div>
        )}
        
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">MaPrimeRénov':</span>
          <span 
            className={`font-semibold ${equipment.maprimeRenovEligible ? 'text-chart-2' : 'text-muted-foreground'}`}
            data-testid={`text-maprime-${equipment.id}`}
          >
            {equipment.maprimeRenovEligible ? '✓ Éligible' : 'Non éligible'}
          </span>
        </div>
      </div>

      <div className="border-t border-border pt-3 sm:pt-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-3 gap-1">
          <span className="text-xl sm:text-2xl font-bold text-foreground" data-testid={`text-price-${equipment.id}`}>
            {formatPrice(equipment.priceMin, equipment.priceMax)}
          </span>
          <span className="text-xs text-muted-foreground">HT indicatif</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          <Link href={`/equipment/${equipment.id}`}>
            <Button 
              variant="outline" 
              className="w-full h-11 sm:h-10"
              data-testid={`button-details-${equipment.id}`}
            >
              Détails
            </Button>
          </Link>
          <Button
            className="w-full h-11 sm:h-10"
            variant={isInComparison ? "destructive" : "default"}
            onClick={() => onAction(equipment.id, 'compare')}
            data-testid={`button-compare-${equipment.id}`}
          >
            {isInComparison ? 'Retirer' : 'Comparer'}
          </Button>
        </div>
      </div>
    </div>
  );
}
