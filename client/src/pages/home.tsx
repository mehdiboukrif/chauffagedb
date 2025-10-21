import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import FilterSidebar from "@/components/filter-sidebar";
import EquipmentCard from "@/components/equipment-card";
import ComparisonPanel from "@/components/comparison-panel";
import { useComparison } from "@/hooks/use-comparison";
import { useFavorites } from "@/hooks/use-favorites";
import { useIsMobile } from "@/hooks/use-mobile";
import { type EquipmentWithRelations, type Brand, type EquipmentType } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SlidersHorizontal } from "lucide-react";

interface EquipmentFilters {
  search?: string;
  brandIds?: string[];
  equipmentTypeIds?: string[];
  etasMin?: number;
  etasMax?: number;
  powerMin?: number;
  powerMax?: number;
  priceMin?: number;
  priceMax?: number;
  maprimeRenovEligible?: boolean;
  certifications?: string[];
  sortBy?: 'etas' | 'price' | 'power' | 'brand' | 'model';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export default function Home() {
  const [filters, setFilters] = useState<EquipmentFilters>({
    sortBy: 'etas',
    sortOrder: 'desc',
    limit: 12,
    offset: 0
  });
  const [viewMode, setViewMode] = useState<'cards' | 'table' | 'comparison'>('cards');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const isMobile = useIsMobile();
  
  const { comparison, addToComparison, removeFromComparison, clearComparison } = useComparison();
  const { favorites, toggleFavorite } = useFavorites("temp-user-id"); // TODO: Replace with actual user ID

  const { data: equipment = [], isLoading: equipmentLoading } = useQuery<EquipmentWithRelations[]>({
    queryKey: ['/api/equipment', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, v.toString()));
          } else {
            params.append(key, value.toString());
          }
        }
      });
      params.append('userId', 'temp-user-id'); // TODO: Replace with actual user ID
      
      const response = await fetch(`/api/equipment?${params}`);
      if (!response.ok) throw new Error('Failed to fetch equipment');
      return response.json();
    },
  });

  const { data: brands = [] } = useQuery<Brand[]>({
    queryKey: ['/api/brands'],
  });

  const { data: equipmentTypes = [] } = useQuery<EquipmentType[]>({
    queryKey: ['/api/equipment-types'],
  });

  const handleFilterChange = (newFilters: Partial<EquipmentFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters, offset: 0 }));
  };

  const handleSortChange = (sortBy: string) => {
    const [field, order] = sortBy.split('-');
    setFilters(prev => ({ 
      ...prev, 
      sortBy: field as 'etas' | 'price' | 'power' | 'brand' | 'model',
      sortOrder: order as 'asc' | 'desc'
    }));
  };

  const handleEquipmentAction = (equipmentId: string, action: 'favorite' | 'compare') => {
    if (action === 'favorite') {
      toggleFavorite(equipmentId);
    } else if (action === 'compare') {
      const isInComparison = comparison.includes(equipmentId);
      if (isInComparison) {
        removeFromComparison(equipmentId);
      } else {
        addToComparison(equipmentId);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <Header />
      
      <div className="flex h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)]">
        {/* Filter Sidebar - adapts to mobile/desktop automatically */}
        {!isMobile && (
          <FilterSidebar
            filters={filters}
            brands={brands}
            equipmentTypes={equipmentTypes}
            onFilterChange={handleFilterChange}
          />
        )}
        
        {isMobile && (
          <FilterSidebar
            filters={filters}
            brands={brands}
            equipmentTypes={equipmentTypes}
            onFilterChange={handleFilterChange}
            isMobileOpen={mobileFiltersOpen}
            onMobileOpenChange={setMobileFiltersOpen}
          />
        )}
        
        <main className="flex-1 overflow-y-auto relative">
          <div className="p-3 sm:p-6">
            {/* Mobile Filter Button */}
            {isMobile && (
              <Button
                onClick={() => setMobileFiltersOpen(true)}
                className="fixed bottom-4 right-4 z-40 h-14 w-14 rounded-full shadow-lg md:hidden"
                size="icon"
                data-testid="button-mobile-filters"
              >
                <SlidersHorizontal className="h-6 w-6" />
              </Button>
            )}

            {/* Results Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 sm:mb-6 gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">Équipements de chauffage</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {equipment.length} résultat{equipment.length > 1 ? 's' : ''} • MAJ: 15/12/2024
                </p>
              </div>
              
              <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto">
                <div className="flex items-center space-x-2 flex-1 sm:flex-initial">
                  <span className="text-sm text-muted-foreground hidden sm:inline">Trier:</span>
                  <Select value={`${filters.sortBy}-${filters.sortOrder}`} onValueChange={handleSortChange}>
                    <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-sort">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="etas-desc">ETAS (décroissant)</SelectItem>
                      <SelectItem value="etas-asc">ETAS (croissant)</SelectItem>
                      <SelectItem value="price-asc">Prix (croissant)</SelectItem>
                      <SelectItem value="price-desc">Prix (décroissant)</SelectItem>
                      <SelectItem value="power-asc">Puissance (croissant)</SelectItem>
                      <SelectItem value="power-desc">Puissance (décroissant)</SelectItem>
                      <SelectItem value="brand-asc">Marque (A-Z)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="hidden sm:flex bg-muted rounded-lg p-1">
                  <Button
                    variant={viewMode === 'cards' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('cards')}
                    data-testid="button-view-cards"
                  >
                    Cartes
                  </Button>
                  <Button
                    variant={viewMode === 'table' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('table')}
                    data-testid="button-view-table"
                  >
                    Tableau
                  </Button>
                  <Button
                    variant={viewMode === 'comparison' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('comparison')}
                    data-testid="button-view-comparison"
                  >
                    Comparaison
                  </Button>
                </div>
              </div>
            </div>

            {/* Equipment Display */}
            {equipmentLoading ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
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
            ) : equipment.length === 0 ? (
              <div className="text-center py-12 px-4">
                <p className="text-muted-foreground text-base sm:text-lg">Aucun équipement ne correspond à vos critères.</p>
                <Button
                  onClick={() => setFilters({ sortBy: 'etas', sortOrder: 'desc', limit: 12, offset: 0 })}
                  className="mt-4 h-11"
                  data-testid="button-reset-filters"
                >
                  Réinitialiser les filtres
                </Button>
              </div>
            ) : viewMode === 'cards' ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 md:gap-6 mb-20 md:mb-6" data-testid="equipment-grid">
                {equipment.map((item) => (
                  <EquipmentCard
                    key={item.id}
                    equipment={item}
                    isFavorite={favorites.includes(item.id)}
                    isInComparison={comparison.includes(item.id)}
                    onAction={handleEquipmentAction}
                  />
                ))}
              </div>
            ) : viewMode === 'table' ? (
              <div className="bg-card border border-border rounded-lg overflow-hidden" data-testid="equipment-table">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-4 font-medium">Modèle</th>
                        <th className="text-left p-4 font-medium">Marque</th>
                        <th className="text-left p-4 font-medium">Type</th>
                        <th className="text-left p-4 font-medium">ETAS</th>
                        <th className="text-left p-4 font-medium">Puissance</th>
                        <th className="text-left p-4 font-medium">Prix</th>
                        <th className="text-left p-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {equipment.map((item) => (
                        <tr key={item.id} className="border-b border-border hover:bg-muted/30">
                          <td className="p-4">
                            <div className="font-medium">{item.model}</div>
                            <div className="text-sm text-muted-foreground">{item.brand.name}</div>
                          </td>
                          <td className="p-4">{item.brand.name}</td>
                          <td className="p-4">{item.equipmentType.name}</td>
                          <td className="p-4">
                            <span className="font-medium">{item.etasEfficiency}%</span>
                          </td>
                          <td className="p-4">
                            {item.powerMin} - {item.powerMax} kW
                          </td>
                          <td className="p-4">
                            {item.priceMin} - {item.priceMax} €
                          </td>
                          <td className="p-4">
                            <div className="flex items-center space-x-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEquipmentAction(item.id, 'favorite')}
                                data-testid={`button-favorite-${item.id}`}
                              >
                                {favorites.includes(item.id) ? '❤️' : '🤍'}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEquipmentAction(item.id, 'compare')}
                                data-testid={`button-compare-${item.id}`}
                              >
                                {comparison.includes(item.id) ? '✓' : '+'}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="text-center py-12" data-testid="comparison-view">
                <p className="text-muted-foreground text-lg mb-4">Mode comparaison</p>
                <p className="text-sm text-muted-foreground">
                  Ajoutez des équipements à la comparaison en cliquant sur le bouton "+" des cartes ou du tableau.
                </p>
                {comparison.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-2">Équipements sélectionnés: {comparison.length}</p>
                    <Button
                      onClick={() => setViewMode('cards')}
                      data-testid="button-back-to-cards"
                    >
                      Retour aux cartes
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Pagination */}
            {equipment.length > 0 && (
              <div className="flex items-center justify-between mt-8">
                <p className="text-sm text-muted-foreground" data-testid="text-pagination-info">
                  Affichage de {(filters.offset || 0) + 1} à {Math.min((filters.offset || 0) + equipment.length, (filters.offset || 0) + (filters.limit || 12))} résultats
                </p>
                
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!filters.offset || filters.offset <= 0}
                    onClick={() => handleFilterChange({ offset: Math.max(0, (filters.offset || 0) - (filters.limit || 12)) })}
                    data-testid="button-previous-page"
                  >
                    Précédent
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={equipment.length < (filters.limit || 12)}
                    onClick={() => handleFilterChange({ offset: (filters.offset || 0) + (filters.limit || 12) })}
                    data-testid="button-next-page"
                  >
                    Suivant
                  </Button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <ComparisonPanel
        equipmentIds={comparison}
        onRemove={removeFromComparison}
        onClear={clearComparison}
      />
    </div>
  );
}
