import { useParams, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Heart, Plus, Star, CheckCircle, ExternalLink, DollarSign, Users } from "lucide-react";
import { type EquipmentWithRelations, type PriceReport } from "@shared/schema";
import { useFavorites } from "@/hooks/use-favorites";
import { useComparison } from "@/hooks/use-comparison";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export default function EquipmentDetail() {
  const params = useParams<{ id: string }>();
  const equipmentId = params?.id;
  const { toast } = useToast();
  const [showPriceForm, setShowPriceForm] = useState(false);
  const [priceFormData, setPriceFormData] = useState({ price: '', location: '', notes: '' });
  
  const { favorites, toggleFavorite } = useFavorites("temp-user-id"); // TODO: Replace with actual user ID
  const { comparison, addToComparison, removeFromComparison } = useComparison();

  const { data: equipment, isLoading, error } = useQuery<EquipmentWithRelations>({
    queryKey: ['/api/equipment', equipmentId],
    queryFn: async () => {
      if (!equipmentId) throw new Error('Equipment ID is required');
      const response = await fetch(`/api/equipment/${equipmentId}?userId=temp-user-id`);
      if (!response.ok) throw new Error('Equipment not found');
      return response.json();
    },
    enabled: !!equipmentId,
  });

  const { data: priceReports = [] } = useQuery<PriceReport[]>({
    queryKey: ['/api/equipment', equipmentId, 'price-reports'],
    enabled: !!equipmentId,
  });

  const submitPriceMutation = useMutation({
    mutationFn: async (data: { price: string; location?: string; notes?: string }) => {
      if (!equipmentId) throw new Error('Equipment ID required');
      const response = await fetch(`/api/equipment/${equipmentId}/price-reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          price: data.price, 
          location: data.location || null,
          notes: data.notes || null
        }),
      });
      if (!response.ok) throw new Error('Failed to submit price report');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/equipment', equipmentId] });
      queryClient.invalidateQueries({ queryKey: ['/api/equipment', equipmentId, 'price-reports'] });
      setPriceFormData({ price: '', location: '', notes: '' });
      setShowPriceForm(false);
      toast({
        title: "Prix soumis",
        description: "Merci pour votre contribution à la communauté !",
      });
    },
    onError: (error) => {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de soumettre le prix",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Chargement des détails...</p>
        </div>
      </div>
    );
  }

  if (error || !equipment) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Équipement non trouvé</h1>
          <p className="text-muted-foreground mb-6">L'équipement demandé n'existe pas ou a été supprimé.</p>
          <Link href="/">
            <Button data-testid="button-back-home">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour à l'accueil
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const isFavorite = favorites.includes(equipment.id);
  const isInComparison = comparison.includes(equipment.id);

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
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <Link href="/">
              <Button variant="ghost" className="h-10 sm:h-9" data-testid="button-back">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Retour
              </Button>
            </Link>
            
            <div className="flex items-center gap-2">
              <Button
                variant={isFavorite ? "default" : "outline"}
                className="flex-1 sm:flex-initial h-10 sm:h-9"
                onClick={() => toggleFavorite(equipment.id)}
                data-testid="button-toggle-favorite"
              >
                <Heart className={`mr-1 sm:mr-2 h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                <span className="hidden sm:inline">{isFavorite ? 'Retiré' : 'Favoris'}</span>
                <span className="sm:hidden">Favoris</span>
              </Button>
              
              <Button
                variant={isInComparison ? "destructive" : "default"}
                className="flex-1 sm:flex-initial h-10 sm:h-9"
                onClick={() => isInComparison ? removeFromComparison(equipment.id) : addToComparison(equipment.id)}
                data-testid="button-toggle-comparison"
              >
                <Plus className="mr-1 sm:mr-2 h-4 w-4" />
                {isInComparison ? 'Retirer' : 'Comparer'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
          {/* Main Information */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {/* Header Card */}
            <Card>
              <CardHeader className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center flex-wrap gap-2 mb-2">
                      <Badge className={getEquipmentTypeBadgeColor(equipment.equipmentType.category)}>
                        {equipment.equipmentType.name.toUpperCase()}
                      </Badge>
                      {equipment.etasEfficiency && (
                        <div className="efficiency-badge text-white px-2 py-1 rounded text-xs font-bold">
                          {equipment.etasEfficiency}% ETAS
                        </div>
                      )}
                    </div>
                    <CardTitle className="text-2xl sm:text-3xl font-bold text-foreground mb-2" data-testid="text-equipment-model">
                      {equipment.model}
                    </CardTitle>
                    <p className="text-lg sm:text-xl text-muted-foreground" data-testid="text-equipment-brand">
                      {equipment.brand.name}
                    </p>
                  </div>
                  
                  <div className="text-left sm:text-right">
                    <div className="text-2xl sm:text-3xl font-bold text-foreground" data-testid="text-equipment-price">
                      {formatPrice(equipment.priceMin, equipment.priceMax)}
                    </div>
                    <div className="text-sm text-muted-foreground">HT indicatif</div>
                  </div>
                </div>
              </CardHeader>
              
              {equipment.description && (
                <CardContent>
                  <p className="text-sm sm:text-base text-foreground" data-testid="text-equipment-description">
                    {equipment.description}
                  </p>
                </CardContent>
              )}
            </Card>

            {/* Technical Specifications */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Caractéristiques techniques</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div className="space-y-3 sm:space-y-4">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Puissance:</span>
                      <span className="font-semibold text-foreground" data-testid="text-power">
                        {formatPower(equipment.powerMin, equipment.powerMax)}
                      </span>
                    </div>
                    
                    {equipment.etasEfficiency && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Rendement ETAS:</span>
                        <span className="font-semibold text-foreground" data-testid="text-etas">
                          {equipment.etasEfficiency}%
                        </span>
                      </div>
                    )}
                    
                    {equipment.cop && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">COP:</span>
                        <span className="font-semibold text-foreground" data-testid="text-cop">
                          {equipment.cop}
                        </span>
                      </div>
                    )}
                    
                    {equipment.installationType && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Installation:</span>
                        <span className="font-semibold text-foreground" data-testid="text-installation">
                          {equipment.installationType}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  <div className="space-y-3 sm:space-y-4">
                    {equipment.fuelType && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Combustible:</span>
                        <span className="font-semibold text-foreground" data-testid="text-fuel">
                          {equipment.fuelType}
                        </span>
                      </div>
                    )}
                    
                    {equipment.temperatureMin && equipment.temperatureMax && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Température:</span>
                        <span className="font-semibold text-foreground" data-testid="text-temperature">
                          {equipment.temperatureMin}°C à {equipment.temperatureMax}°C
                        </span>
                      </div>
                    )}
                    
                    {equipment.noiseLevel && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Niveau sonore:</span>
                        <span className="font-semibold text-foreground" data-testid="text-noise">
                          {equipment.noiseLevel} dB
                        </span>
                      </div>
                    )}
                    
                    {equipment.weight && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Poids:</span>
                        <span className="font-semibold text-foreground" data-testid="text-weight">
                          {equipment.weight} kg
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar Information */}
          <div className="space-y-4 sm:space-y-6">
            {/* Certifications */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Certifications et éligibilités</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {equipment.certifications && equipment.certifications.length > 0 && (
                  <div>
                    <div className="text-sm text-muted-foreground mb-2">Certifications:</div>
                    <div className="flex flex-wrap gap-2">
                      {equipment.certifications.map((cert, index) => (
                        <Badge key={index} variant="outline" data-testid={`badge-certification-${index}`}>
                          <CheckCircle className="mr-1 h-3 w-3" />
                          {cert}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">MaPrimeRénov':</span>
                  <span className={`font-semibold text-sm ${equipment.maprimeRenovEligible ? 'text-chart-2' : 'text-muted-foreground'}`} data-testid="text-maprime-eligibility">
                    {equipment.maprimeRenovEligible ? '✓ Éligible' : 'Non éligible'}
                  </span>
                </div>
                
                {equipment.flammeverteStars && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Flamme Verte:</span>
                    <div className="flex items-center" data-testid="text-flamme-verte">
                      <span className="text-chart-2 font-semibold text-sm mr-1">
                        ✓ {equipment.flammeverteStars} étoile{equipment.flammeverteStars > 1 ? 's' : ''}
                      </span>
                      <div className="flex">
                        {Array.from({ length: equipment.flammeverteStars }).map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-current text-chart-2" />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Community Pricing */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Users className="h-5 w-5" />
                  Prix communautaire
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4">
                {equipment.averagePrice && (
                  <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 sm:p-4">
                    <div className="text-sm text-muted-foreground mb-1">Prix moyen observé</div>
                    <div className="text-xl sm:text-2xl font-bold text-primary" data-testid="text-average-price">
                      {parseFloat(equipment.averagePrice).toLocaleString()} €
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Basé sur {priceReports.length} rapport{priceReports.length > 1 ? 's' : ''}
                    </div>
                  </div>
                )}
                
                {!showPriceForm ? (
                  <Button 
                    className="w-full h-11" 
                    variant="outline"
                    onClick={() => setShowPriceForm(true)}
                    data-testid="button-show-price-form"
                  >
                    <DollarSign className="mr-2 h-4 w-4" />
                    Signaler un prix
                  </Button>
                ) : (
                  <div className="space-y-3 border border-border rounded-lg p-3 sm:p-4">
                    <div>
                      <Label htmlFor="price" className="text-sm">Prix observé (€) *</Label>
                      <Input
                        id="price"
                        type="number"
                        placeholder="Ex: 5000"
                        value={priceFormData.price}
                        onChange={(e) => setPriceFormData({ ...priceFormData, price: e.target.value })}
                        data-testid="input-price"
                        className="h-11 mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="location" className="text-sm">Localisation</Label>
                      <Input
                        id="location"
                        placeholder="Ex: Paris"
                        value={priceFormData.location}
                        onChange={(e) => setPriceFormData({ ...priceFormData, location: e.target.value })}
                        data-testid="input-location"
                        className="h-11 mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="notes" className="text-sm">Notes (facultatif)</Label>
                      <Textarea
                        id="notes"
                        placeholder="Contexte, source du prix..."
                        value={priceFormData.notes}
                        onChange={(e) => setPriceFormData({ ...priceFormData, notes: e.target.value })}
                        rows={2}
                        data-testid="textarea-notes"
                        className="mt-1"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Button
                        onClick={() => submitPriceMutation.mutate(priceFormData)}
                        disabled={!priceFormData.price || submitPriceMutation.isPending}
                        data-testid="button-submit-price"
                        className="flex-1 h-11"
                      >
                        {submitPriceMutation.isPending ? 'Envoi...' : 'Soumettre'}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowPriceForm(false);
                          setPriceFormData({ price: '', location: '', notes: '' });
                        }}
                        data-testid="button-cancel-price"
                        className="h-11"
                      >
                        Annuler
                      </Button>
                    </div>
                  </div>
                )}

                {priceReports.length > 0 && (
                  <div className="pt-4 border-t border-border">
                    <div className="text-sm font-medium mb-2">Derniers rapports</div>
                    <div className="space-y-2">
                      {priceReports.slice(0, 3).map((report) => (
                        <div key={report.id} className="text-sm flex justify-between items-center" data-testid={`price-report-${report.id}`}>
                          <div>
                            <span className="font-semibold">{parseFloat(report.price || '0').toLocaleString()} €</span>
                            {report.location && <span className="text-muted-foreground ml-2">• {report.location}</span>}
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {report.reportedAt ? new Date(report.reportedAt).toLocaleDateString() : 'Date inconnue'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  className="w-full h-11" 
                  onClick={() => toggleFavorite(equipment.id)}
                  variant={isFavorite ? "outline" : "default"}
                  data-testid="button-favorite-action"
                >
                  <Heart className={`mr-2 h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                  {isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                </Button>
                
                <Button 
                  className="w-full" 
                  variant="outline"
                  onClick={() => isInComparison ? removeFromComparison(equipment.id) : addToComparison(equipment.id)}
                  data-testid="button-comparison-action"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  {isInComparison ? 'Retirer de la comparaison' : 'Ajouter à la comparaison'}
                </Button>
                
                {equipment.technicalSheet && (
                  <Button 
                    className="w-full" 
                    variant="outline"
                    asChild
                    data-testid="button-technical-sheet"
                  >
                    <a href={equipment.technicalSheet} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Fiche technique
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
