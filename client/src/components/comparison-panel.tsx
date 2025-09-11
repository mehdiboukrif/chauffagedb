import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { X } from "lucide-react";

interface ComparisonPanelProps {
  equipmentIds: string[];
  onRemove: (equipmentId: string) => void;
  onClear: () => void;
}

export default function ComparisonPanel({ equipmentIds, onRemove, onClear }: ComparisonPanelProps) {
  if (equipmentIds.length === 0) {
    return null;
  }

  return (
    <div 
      className="fixed bottom-4 right-4 bg-card border border-border rounded-lg shadow-xl p-4 w-80 z-50"
      data-testid="comparison-panel"
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-foreground" data-testid="text-comparison-count">
          Comparaison ({equipmentIds.length}/4)
        </h3>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          onClick={onClear}
          data-testid="button-clear-comparison"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      
      <div className="space-y-2 mb-4">
        {equipmentIds.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            Aucun équipement sélectionné
          </div>
        ) : (
          <div className="text-sm text-muted-foreground">
            {equipmentIds.length} équipement{equipmentIds.length > 1 ? 's' : ''} sélectionné{equipmentIds.length > 1 ? 's' : ''}
          </div>
        )}
        
        {equipmentIds.map((id, index) => (
          <div key={id} className="flex items-center justify-between text-sm bg-muted rounded px-2 py-1">
            <span className="truncate">Équipement {index + 1}</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-4 w-4 p-0 ml-2"
              onClick={() => onRemove(id)}
              data-testid={`button-remove-${id}`}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        ))}
      </div>
      
      <Link href="/comparison">
        <Button
          className="w-full"
          disabled={equipmentIds.length === 0}
          data-testid="button-compare-equipment"
        >
          Comparer les équipements
        </Button>
      </Link>
    </div>
  );
}
