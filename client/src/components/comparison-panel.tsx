import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { X, GitCompare } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

interface ComparisonPanelProps {
  equipmentIds: string[];
  onRemove: (equipmentId: string) => void;
  onClear: () => void;
}

export default function ComparisonPanel({ equipmentIds, onRemove, onClear }: ComparisonPanelProps) {
  const isMobile = useIsMobile();
  const [isOpen, setIsOpen] = useState(false);

  if (equipmentIds.length === 0) {
    return null;
  }

  const panelContent = (
    <>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-foreground text-base sm:text-lg" data-testid="text-comparison-count">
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
          <div className="text-sm text-muted-foreground mb-3">
            {equipmentIds.length} équipement{equipmentIds.length > 1 ? 's' : ''} sélectionné{equipmentIds.length > 1 ? 's' : ''}
          </div>
        )}
        
        {equipmentIds.map((id, index) => (
          <div key={id} className="flex items-center justify-between text-sm bg-muted rounded px-3 py-2">
            <span className="truncate">Équipement {index + 1}</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 ml-2"
              onClick={() => onRemove(id)}
              data-testid={`button-remove-${id}`}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
      
      <Link href="/comparison">
        <Button
          className="w-full h-11"
          disabled={equipmentIds.length === 0}
          data-testid="button-compare-equipment"
          onClick={() => isMobile && setIsOpen(false)}
        >
          Comparer les équipements
        </Button>
      </Link>
    </>
  );

  if (isMobile) {
    return (
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button
            className="fixed bottom-20 right-4 z-40 h-14 rounded-full shadow-lg px-4 gap-2"
            data-testid="comparison-panel-trigger"
          >
            <GitCompare className="h-5 w-5" />
            <Badge variant="secondary" className="rounded-full h-6 w-6 p-0 flex items-center justify-center">
              {equipmentIds.length}
            </Badge>
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="h-[400px]">
          <SheetHeader className="mb-4">
            <SheetTitle>Comparaison d'équipements</SheetTitle>
          </SheetHeader>
          <div className="overflow-y-auto max-h-[280px]">
            {panelContent}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div 
      className="fixed bottom-4 right-4 bg-card border border-border rounded-lg shadow-xl p-4 w-80 z-50"
      data-testid="comparison-panel"
    >
      {panelContent}
    </div>
  );
}
