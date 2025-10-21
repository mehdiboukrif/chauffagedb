import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Search } from "lucide-react";
import { type Brand, type EquipmentType } from "@shared/schema";
import { useIsMobile } from "@/hooks/use-mobile";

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

interface FilterSidebarProps {
  filters: EquipmentFilters;
  brands: Brand[];
  equipmentTypes: EquipmentType[];
  onFilterChange: (filters: Partial<EquipmentFilters>) => void;
  isMobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
}

export default function FilterSidebar({ filters, brands, equipmentTypes, onFilterChange, isMobileOpen = false, onMobileOpenChange }: FilterSidebarProps) {
  const isMobile = useIsMobile();
  const [localFilters, setLocalFilters] = useState<EquipmentFilters>(filters);

  const handleInputChange = (key: keyof EquipmentFilters, value: any) => {
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
    onFilterChange({ [key]: value });
  };

  const handleCheckboxChange = (key: keyof EquipmentFilters, value: string, checked: boolean) => {
    const currentValues = localFilters[key] as string[] || [];
    const newValues = checked
      ? [...currentValues, value]
      : currentValues.filter(v => v !== value);
    
    const newFilters = { ...localFilters, [key]: newValues };
    setLocalFilters(newFilters);
    onFilterChange({ [key]: newValues });
  };

  const handleSliderChange = (key: keyof EquipmentFilters, values: number[]) => {
    const value = values[0];
    const newFilters = { ...localFilters, [key]: value };
    setLocalFilters(newFilters);
    onFilterChange({ [key]: value });
  };

  const handleReset = () => {
    const resetFilters = {
      sortBy: 'etas' as const,
      sortOrder: 'desc' as const,
      limit: 12,
      offset: 0
    };
    setLocalFilters(resetFilters);
    onFilterChange(resetFilters);
  };

  // Get equipment counts by type from API
  const { data: equipmentCounts = {}, isLoading: countsLoading } = useQuery<Record<string, number>>({
    queryKey: ['/api/equipment/counts'],
    enabled: equipmentTypes.length > 0,
  });

  const filterContent = (
    <div className="space-y-6">
        <div>
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Rechercher un modèle, marque..."
              className="pl-10"
              value={localFilters.search || ''}
              onChange={(e) => handleInputChange('search', e.target.value)}
              data-testid="input-search"
            />
          </div>
        </div>

        {/* Equipment Type */}
        <div className="space-y-3">
          <h3 className="font-medium text-foreground">Type d'équipement</h3>
          <div className="space-y-2">
            {equipmentTypes.map((type) => (
              <div key={type.id} className="flex items-center space-x-2">
                <Checkbox
                  id={`type-${type.id}`}
                  checked={localFilters.equipmentTypeIds?.includes(type.id) || false}
                  onCheckedChange={(checked) => handleCheckboxChange('equipmentTypeIds', type.id, checked as boolean)}
                  data-testid={`checkbox-type-${type.id}`}
                />
                <label htmlFor={`type-${type.id}`} className="text-sm text-foreground cursor-pointer flex-1">
                  {type.name}
                </label>
                <span className="text-xs text-muted-foreground">
                  ({countsLoading ? '...' : (equipmentCounts[type.id] || 0)})
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Brand Filter */}
        <div className="space-y-3">
          <h3 className="font-medium text-foreground">Marque</h3>
          <Select
            value={localFilters.brandIds?.[0] || "all"}
            onValueChange={(value) => handleInputChange('brandIds', value === "all" ? [] : [value])}
          >
            <SelectTrigger data-testid="select-brand">
              <SelectValue placeholder="Toutes les marques" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes les marques</SelectItem>
              {brands.map((brand) => (
                <SelectItem key={brand.id} value={brand.id}>
                  {brand.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* ETAS Efficiency Range */}
        <div className="space-y-3">
          <h3 className="font-medium text-foreground">Rendement ETAS (%)</h3>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Input
                type="number"
                placeholder="Min"
                className="w-20"
                value={localFilters.etasMin || ''}
                onChange={(e) => handleInputChange('etasMin', e.target.value ? parseFloat(e.target.value) : undefined)}
                data-testid="input-etas-min"
              />
              <span className="text-muted-foreground">-</span>
              <Input
                type="number"
                placeholder="Max"
                className="w-20"
                value={localFilters.etasMax || ''}
                onChange={(e) => handleInputChange('etasMax', e.target.value ? parseFloat(e.target.value) : undefined)}
                data-testid="input-etas-max"
              />
            </div>
            <Slider
              value={[localFilters.etasMin || 80]}
              onValueChange={(values) => handleSliderChange('etasMin', values)}
              min={60}
              max={110}
              step={1}
              className="w-full"
              data-testid="slider-etas"
            />
          </div>
        </div>

        {/* Power Range */}
        <div className="space-y-3">
          <h3 className="font-medium text-foreground">Puissance (kW)</h3>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Input
                type="number"
                placeholder="Min"
                className="w-20"
                value={localFilters.powerMin || ''}
                onChange={(e) => handleInputChange('powerMin', e.target.value ? parseFloat(e.target.value) : undefined)}
                data-testid="input-power-min"
              />
              <span className="text-muted-foreground">-</span>
              <Input
                type="number"
                placeholder="Max"
                className="w-20"
                value={localFilters.powerMax || ''}
                onChange={(e) => handleInputChange('powerMax', e.target.value ? parseFloat(e.target.value) : undefined)}
                data-testid="input-power-max"
              />
            </div>
            <Slider
              value={[localFilters.powerMin || 15]}
              onValueChange={(values) => handleSliderChange('powerMin', values)}
              min={5}
              max={50}
              step={1}
              className="w-full"
              data-testid="slider-power"
            />
          </div>
        </div>

        {/* Price Range */}
        <div className="space-y-3">
          <h3 className="font-medium text-foreground">Prix (€)</h3>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Input
                type="number"
                placeholder="Min"
                className="w-24"
                value={localFilters.priceMin || ''}
                onChange={(e) => handleInputChange('priceMin', e.target.value ? parseFloat(e.target.value) : undefined)}
                data-testid="input-price-min"
              />
              <span className="text-muted-foreground">-</span>
              <Input
                type="number"
                placeholder="Max"
                className="w-24"
                value={localFilters.priceMax || ''}
                onChange={(e) => handleInputChange('priceMax', e.target.value ? parseFloat(e.target.value) : undefined)}
                data-testid="input-price-max"
              />
            </div>
          </div>
        </div>

        {/* Additional Filters */}
        <div className="space-y-3">
          <h3 className="font-medium text-foreground">Critères supplémentaires</h3>
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="maprime-eligible"
                checked={localFilters.maprimeRenovEligible || false}
                onCheckedChange={(checked) => handleInputChange('maprimeRenovEligible', checked)}
                data-testid="checkbox-maprime"
              />
              <label htmlFor="maprime-eligible" className="text-sm text-foreground cursor-pointer">
                Éligible MaPrimeRénov'
              </label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                id="cert-nf"
                checked={localFilters.certifications?.includes('NF') || false}
                onCheckedChange={(checked) => handleCheckboxChange('certifications', 'NF', checked as boolean)}
                data-testid="checkbox-cert-nf"
              />
              <label htmlFor="cert-nf" className="text-sm text-foreground cursor-pointer">
                Certification NF
              </label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                id="flamme-verte"
                checked={localFilters.certifications?.includes('Flamme Verte') || false}
                onCheckedChange={(checked) => handleCheckboxChange('certifications', 'Flamme Verte', checked as boolean)}
                data-testid="checkbox-flamme-verte"
              />
              <label htmlFor="flamme-verte" className="text-sm text-foreground cursor-pointer">
                Flamme Verte
              </label>
            </div>
          </div>
        </div>

      {/* Action Buttons */}
      <div className="pt-4 space-y-2">
        <Button 
          className="w-full" 
          onClick={() => {
            onFilterChange(localFilters);
            if (isMobile && onMobileOpenChange) {
              onMobileOpenChange(false);
            }
          }}
          data-testid="button-apply-filters"
        >
          Appliquer les filtres
        </Button>
        <Button 
          variant="secondary" 
          className="w-full" 
          onClick={handleReset}
          data-testid="button-reset-filters"
        >
          Réinitialiser
        </Button>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open={isMobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent side="left" className="w-[320px] p-0 overflow-y-auto">
          <SheetHeader className="p-6 pb-4">
            <SheetTitle>Filtres de recherche</SheetTitle>
          </SheetHeader>
          <div className="px-6 pb-6">
            {filterContent}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside className="w-80 bg-card border-r border-border overflow-y-auto" data-testid="filter-sidebar">
      <div className="p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Filtres de recherche</h2>
        {filterContent}
      </div>
    </aside>
  );
}
