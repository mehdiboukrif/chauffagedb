import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, X, Heart, ExternalLink } from "lucide-react";
import { useComparison } from "@/hooks/use-comparison";
import { useFavorites } from "@/hooks/use-favorites";
import { type EquipmentWithRelations } from "@shared/schema";

export default function Comparison() {
  const { comparison, removeFromComparison, clearComparison } = useComparison();
  const { favorites, toggleFavorite } = useFavorites("temp-user-id"); // TODO: Replace with actual user ID

  const { data: equipment = [], isLoading } = useQuery<EquipmentWithRelations[]>({
    queryKey: ['/api/equipment', { equipmentIds: comparison }],
    queryFn: async () => {
      if (comparison.length === 0) return [];
      
      const promises = comparison.map(async (id) => {
        const response = await fetch(`/api/equipment/${id}?userId=temp-user-id`);
        if (!response.ok) throw new Error(`Failed to fetch equipment ${id}`);
        return response.json();
      });
      
      return Promise.all(promises);
    },
    enabled: comparison.length > 0,
  });

  if (comparison.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <div className="bg-card border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <Link href="/">
              <Button variant="ghost" size="sm" data-testid="button-back">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Retour
              </Button>
            </Link>
          </div>
        </div>
        
        <div className="flex items-center justify-center min-h-[calc(100vh-5rem)]">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">Aucun équipement à comparer</h1>
            <p className="text-muted-foreground mb-6">
              Sélectionnez des équipements depuis la liste principale pour les comparer.
            </p>
            <Link href="/">
              <Button data-testid="button-browse-equipment">
                Parcourir les équipements
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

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
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/">
                <Button variant="ghost" size="sm" data-testid="button-back">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Retour
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-bold text-foreground">Comparaison d'équipements</h1>
                <p className="text-muted-foreground text-sm">{equipment.length} équipement{equipment.length > 1 ? 's' : ''} sélectionné{equipment.length > 1 ? 's' : ''}</p>
              </div>
            </div>
            
            <Button 
              variant="outline" 
              onClick={clearComparison}
              data-testid="button-clear-comparison"
            >
              Vider la comparaison
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Chargement de la comparaison...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Equipment Cards Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {equipment.map((item) => {
                const isFavorite = favorites.includes(item.id);
                
                return (
                  <Card key={item.id} className="relative">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-2 right-2 z-10 h-8 w-8 p-0"
                      onClick={() => removeFromComparison(item.id)}
                      data-testid={`button-remove-${item.id}`}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                    
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between mb-2">
                        <Badge className={getEquipmentTypeBadgeColor(item.equipmentType.category)}>
                          {item.equipmentType.name}
                        </Badge>
                        {item.etasEfficiency && (
                          <div className="efficiency-badge text-white px-2 py-1 rounded text-xs font-bold">
                            {item.etasEfficiency}% ETAS
                          </div>
                        )}
                      </div>
                      <CardTitle className="text-lg" data-testid={`text-model-${item.id}`}>
                        {item.model}
                      </CardTitle>
                      <p className="text-muted-foreground text-sm">{item.brand.name}</p>
                    </CardHeader>
                    
                    <CardContent>
                      <div className="text-xl font-bold text-foreground mb-3">
                        {formatPrice(item.priceMin, item.priceMax)}
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => toggleFavorite(item.id)}
                          data-testid={`button-favorite-${item.id}`}
                        >
                          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                        </Button>
                        
                        <Link href={`/equipment/${item.id}`}>
                          <Button variant="outline" size="sm" data-testid={`button-details-${item.id}`}>
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Comparison Table */}
            <Card>
              <CardHeader>
                <CardTitle>Comparaison détaillée</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[200px]">Caractéristique</TableHead>
                        {equipment.map((item) => (
                          <TableHead key={item.id} className="text-center" data-testid={`header-${item.id}`}>
                            <div className="flex flex-col items-center space-y-2">
                              <Badge className={getEquipmentTypeBadgeColor(item.equipmentType.category)}>
                                {item.equipmentType.name}
                              </Badge>
                              <div className="font-semibold">{item.model}</div>
                              <div className="text-xs text-muted-foreground">{item.brand.name}</div>
                            </div>
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    
                    <TableBody>
                      <TableRow>
                        <TableCell className="font-medium">Prix indicatif (HT)</TableCell>
                        {equipment.map((item) => (
                          <TableCell key={item.id} className="text-center font-semibold text-lg" data-testid={`price-${item.id}`}>
                            {formatPrice(item.priceMin, item.priceMax)}
                          </TableCell>
                        ))}
                      </TableRow>
                      
                      <TableRow>
                        <TableCell className="font-medium">Rendement ETAS</TableCell>
                        {equipment.map((item) => (
                          <TableCell key={item.id} className="text-center" data-testid={`etas-${item.id}`}>
                            {item.etasEfficiency ? (
                              <div className="efficiency-badge text-white px-2 py-1 rounded text-sm font-bold inline-block">
                                {item.etasEfficiency}%
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Non spécifié</span>
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                      
                      <TableRow>
                        <TableCell className="font-medium">Puissance</TableCell>
                        {equipment.map((item) => (
                          <TableCell key={item.id} className="text-center" data-testid={`power-${item.id}`}>
                            {formatPower(item.powerMin, item.powerMax)}
                          </TableCell>
                        ))}
                      </TableRow>
                      
                      <TableRow>
                        <TableCell className="font-medium">Type d'installation</TableCell>
                        {equipment.map((item) => (
                          <TableCell key={item.id} className="text-center" data-testid={`installation-${item.id}`}>
                            {item.installationType || <span className="text-muted-foreground">Non spécifié</span>}
                          </TableCell>
                        ))}
                      </TableRow>
                      
                      <TableRow>
                        <TableCell className="font-medium">Combustible/Source</TableCell>
                        {equipment.map((item) => (
                          <TableCell key={item.id} className="text-center" data-testid={`fuel-${item.id}`}>
                            {item.fuelType || <span className="text-muted-foreground">Non spécifié</span>}
                          </TableCell>
                        ))}
                      </TableRow>
                      
                      <TableRow>
                        <TableCell className="font-medium">COP</TableCell>
                        {equipment.map((item) => (
                          <TableCell key={item.id} className="text-center" data-testid={`cop-${item.id}`}>
                            {item.cop || <span className="text-muted-foreground">N/A</span>}
                          </TableCell>
                        ))}
                      </TableRow>
                      
                      <TableRow>
                        <TableCell className="font-medium">Plage de température</TableCell>
                        {equipment.map((item) => (
                          <TableCell key={item.id} className="text-center" data-testid={`temperature-${item.id}`}>
                            {item.temperatureMin && item.temperatureMax ? (
                              `${item.temperatureMin}°C à ${item.temperatureMax}°C`
                            ) : (
                              <span className="text-muted-foreground">Non spécifié</span>
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                      
                      <TableRow>
                        <TableCell className="font-medium">MaPrimeRénov'</TableCell>
                        {equipment.map((item) => (
                          <TableCell key={item.id} className="text-center" data-testid={`maprime-${item.id}`}>
                            <span className={item.maprimeRenovEligible ? 'text-chart-2 font-semibold' : 'text-muted-foreground'}>
                              {item.maprimeRenovEligible ? '✓ Éligible' : 'Non éligible'}
                            </span>
                          </TableCell>
                        ))}
                      </TableRow>
                      
                      <TableRow>
                        <TableCell className="font-medium">Certifications</TableCell>
                        {equipment.map((item) => (
                          <TableCell key={item.id} className="text-center" data-testid={`certifications-${item.id}`}>
                            {item.certifications && item.certifications.length > 0 ? (
                              <div className="flex flex-wrap gap-1 justify-center">
                                {item.certifications.map((cert, index) => (
                                  <Badge key={index} variant="outline" className="text-xs">
                                    {cert}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Aucune</span>
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
