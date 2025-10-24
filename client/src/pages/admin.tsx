import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { LogOut, Upload, Database, ExternalLink, Check, X, FileText, Thermometer, Zap, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface ImportResult {
  success: boolean;
  message: string;
  imported: number;
  errors: string[];
}

interface PendingEquipment {
  id: string;
  edibatecCode: string | null;
  brandName: string;
  model: string;
  equipmentTypeName: string;
  description: string | null;
  cop: number | null;
  etasEfficiency: number | null;
  powerMin: number | null;
  powerMax: number | null;
  temperatureMax: number | null;
  certifications: string[] | null;
  maprimeRenovEligible: boolean;
  status: 'pending' | 'approved' | 'rejected';
  scrapedAt: string;
  reviewedAt: string | null;
  rejectionReason: string | null;
  existingEquipmentId: string | null;
}

function PendingEquipmentCard({ equipment, onApprove, onReject, isProcessing }: {
  equipment: PendingEquipment;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  isProcessing: boolean;
}) {
  return (
    <Card data-testid={`card-pending-${equipment.id}`}>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="text-base sm:text-lg">{equipment.brandName} - {equipment.model}</CardTitle>
            <CardDescription>{equipment.equipmentTypeName}</CardDescription>
            {equipment.existingEquipmentId && (
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                Mise à jour
              </Badge>
            )}
          </div>
          <Badge variant="secondary" data-testid={`status-${equipment.id}`}>
            {equipment.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {equipment.description && (
          <p className="text-sm text-muted-foreground">{equipment.description}</p>
        )}
        
        <div className="grid grid-cols-2 gap-4">
          {equipment.cop !== null && (
            <div className="flex items-center space-x-2">
              <Thermometer className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">COP: {equipment.cop}</span>
            </div>
          )}
          {equipment.etasEfficiency !== null && (
            <div className="flex items-center space-x-2">
              <Zap className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">ETAS: {equipment.etasEfficiency}%</span>
            </div>
          )}
          {equipment.powerMin !== null && equipment.powerMax !== null && (
            <div className="text-sm">
              Puissance: {equipment.powerMin}-{equipment.powerMax} kW
            </div>
          )}
          {equipment.temperatureMax !== null && (
            <div className="text-sm">
              Temp max: {equipment.temperatureMax}°C
            </div>
          )}
        </div>

        {equipment.certifications && equipment.certifications.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {equipment.certifications.map((cert) => (
              <Badge key={cert} variant="outline">{cert}</Badge>
            ))}
          </div>
        )}

        {equipment.maprimeRenovEligible && (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
            Éligible MaPrimeRénov'
          </Badge>
        )}

        {equipment.edibatecCode && (
          <div className="flex items-center space-x-2 text-xs text-muted-foreground">
            <FileText className="h-3 w-3" />
            <span>Code Edibatec: {equipment.edibatecCode}</span>
          </div>
        )}

        <Separator />

        <div className="flex justify-end space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onReject(equipment.id)}
            disabled={isProcessing}
            data-testid={`button-reject-${equipment.id}`}
            className="h-11"
          >
            <X className="h-4 w-4 mr-1" />
            Rejeter
          </Button>
          <Button
            size="sm"
            onClick={() => onApprove(equipment.id)}
            disabled={isProcessing}
            data-testid={`button-approve-${equipment.id}`}
            className="h-11"
          >
            <Check className="h-4 w-4 mr-1" />
            Approuver
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Admin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [googleSheetsUrl, setGoogleSheetsUrl] = useState("");
  const [sheetName, setSheetName] = useState("Sheet1");
  const [replaceAll, setReplaceAll] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [edibatecCodes, setEdibatecCodes] = useState("");
  
  // File import states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [replaceAllFile, setReplaceAllFile] = useState(false);
  const [isImportingFile, setIsImportingFile] = useState(false);
  const [fileImportProgress, setFileImportProgress] = useState(0);
  const [fileImportResult, setFileImportResult] = useState<ImportResult | null>(null);

  const token = localStorage.getItem("admin-token");

  // Fetch pending equipment
  const { data: pendingEquipment = [], isLoading: isLoadingPending } = useQuery<PendingEquipment[]>({
    queryKey: ['/api/admin/equipment-pending'],
    queryFn: async () => {
      const response = await fetch('/api/admin/equipment-pending?status=pending', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch pending equipment');
      return response.json();
    },
    enabled: !!token,
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/admin/equipment-pending/${id}/approve`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to approve equipment');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/equipment-pending'] });
      toast({
        title: "Approuvé",
        description: "L'équipement a été approuvé avec succès",
      });
    },
    onError: (error) => {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur lors de l'approbation",
        variant: "destructive",
      });
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/admin/equipment-pending/${id}/reject`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to reject equipment');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/equipment-pending'] });
      toast({
        title: "Rejeté",
        description: "L'équipement a été rejeté",
      });
    },
    onError: (error) => {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur lors du rejet",
        variant: "destructive",
      });
    },
  });

  // Edibatec scraping mutation
  const scrapeMutation = useMutation({
    mutationFn: async (codes: string[]) => {
      const response = await fetch('/api/admin/scrape-edibatec', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ codes, skipExisting: true }),
      });
      if (!response.ok) throw new Error('Failed to start scraping');
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/equipment-pending'] });
      toast({
        title: "Scraping lancé",
        description: `Le scraping a été lancé avec succès. ID: ${data.scrapingLogId}`,
      });
      setEdibatecCodes("");
    },
    onError: (error) => {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur lors du lancement du scraping",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    const token = localStorage.getItem("admin-token");
    if (!token) {
      setLocation("/admin/login");
    }
  }, [setLocation]);

  const handleLogout = async () => {
    const token = localStorage.getItem("admin-token");
    
    // Call logout endpoint to revoke token on server
    if (token) {
      try {
        await fetch("/api/admin/logout", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
          },
        });
      } catch (error) {
        // Continue with logout even if API call fails
        console.error("Logout API error:", error);
      }
    }
    
    localStorage.removeItem("admin-token");
    setLocation("/admin/login");
  };

  const extractSpreadsheetId = (url: string): string => {
    // Extract ID from Google Sheets URL
    const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    return match ? match[1] : url.trim();
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleSheetsUrl.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez saisir une URL Google Sheets",
        variant: "destructive",
      });
      return;
    }

    setIsImporting(true);
    setImportProgress(0);
    setImportResult(null);

    try {
      const spreadsheetId = extractSpreadsheetId(googleSheetsUrl);
      const token = localStorage.getItem("admin-token");

      // Start import
      console.log('Starting import with:', { spreadsheetId, sheetName, replaceAll });
      
      const response = await fetch("/api/admin/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          spreadsheetId,
          sheetName: sheetName || "Sheet1",
          replaceAll,
        }),
      });

      console.log('Import response status:', response.status);
      const result = await response.json();
      console.log('Import result:', result);
      
      setImportResult(result);

      if (!response.ok) {
        throw new Error(result.message || "Erreur lors de l'import");
      }

      if (result.success) {
        toast({
          title: "Import réussi",
          description: `${result.imported} équipements importés`,
        });
      } else {
        toast({
          title: "Erreur d'import",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur inconnue",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
      setImportProgress(100);
    }
  };

  const handleScrape = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edibatecCodes.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez saisir au moins un code Edibatec",
        variant: "destructive",
      });
      return;
    }

    // Parse codes from textarea (one per line, trim whitespace)
    const codes = edibatecCodes
      .split('\n')
      .map(code => code.trim())
      .filter(code => code.length > 0);

    if (codes.length === 0) {
      toast({
        title: "Erreur",
        description: "Aucun code valide trouvé",
        variant: "destructive",
      });
      return;
    }

    scrapeMutation.mutate(codes);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setFileImportResult(null);
    }
  };

  const handleFileImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner un fichier",
        variant: "destructive",
      });
      return;
    }

    setIsImportingFile(true);
    setFileImportProgress(0);
    setFileImportResult(null);

    try {
      const token = localStorage.getItem("admin-token");
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('replaceAll', replaceAllFile.toString());

      console.log('Starting file import:', { 
        filename: selectedFile.name, 
        size: selectedFile.size, 
        replaceAll: replaceAllFile 
      });

      const response = await fetch("/api/admin/import-file", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
        body: formData,
      });

      console.log('File import response status:', response.status);
      const result = await response.json();
      console.log('File import result:', result);

      setFileImportResult(result);

      if (!response.ok) {
        throw new Error(result.message || "Erreur lors de l'import du fichier");
      }

      if (result.success) {
        toast({
          title: "Import réussi",
          description: `${result.imported} équipements importés`,
        });
        // Reset the file input
        setSelectedFile(null);
        const fileInput = document.getElementById('file-input') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
      } else {
        toast({
          title: "Erreur d'import",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Erreur inconnue",
        variant: "destructive",
      });
    } finally {
      setIsImportingFile(false);
      setFileImportProgress(100);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="flex h-14 sm:h-16 items-center justify-between px-3 sm:px-6">
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Database className="h-5 w-5 sm:h-6 sm:w-6" />
            <h1 className="text-base sm:text-xl font-semibold">Administration ChauffageDB</h1>
          </div>
          <Button 
            variant="outline" 
            onClick={handleLogout}
            data-testid="button-admin-logout"
            className="h-9 sm:h-10"
          >
            <LogOut className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Déconnexion</span>
          </Button>
        </div>
      </header>

      <div className="container mx-auto p-3 sm:p-6 max-w-4xl">
        {/* Import Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
              <Upload className="h-4 w-4 sm:h-5 sm:w-5" />
              <span>Import Google Sheets</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleImport} className="space-y-4 sm:space-y-6">
              <div className="space-y-2">
                <Label htmlFor="sheets-url">URL Google Sheets</Label>
                <Input
                  id="sheets-url"
                  type="url"
                  value={googleSheetsUrl}
                  onChange={(e) => setGoogleSheetsUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  data-testid="input-google-sheets-url"
                  disabled={isImporting}
                />
                <p className="text-sm text-muted-foreground">
                  Collez l'URL complète de votre Google Sheet ou seulement l'ID
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sheet-name">Nom de l'onglet</Label>
                <Input
                  id="sheet-name"
                  value={sheetName}
                  onChange={(e) => setSheetName(e.target.value)}
                  placeholder="Sheet1"
                  data-testid="input-sheet-name"
                  disabled={isImporting}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="replace-all"
                  checked={replaceAll}
                  onCheckedChange={(checked) => setReplaceAll(checked as boolean)}
                  data-testid="checkbox-replace-all"
                  disabled={isImporting}
                />
                <Label htmlFor="replace-all" className="text-sm">
                  Remplacer toutes les données existantes
                </Label>
              </div>

              {isImporting && (
                <div className="space-y-2">
                  <Progress value={importProgress} className="h-2" />
                  <p className="text-sm text-muted-foreground">Import en cours...</p>
                </div>
              )}

              <Button 
                type="submit" 
                disabled={isImporting}
                data-testid="button-start-import"
                className="w-full h-11"
              >
                {isImporting ? "Import en cours..." : "Démarrer l'import"}
              </Button>
            </form>

            {importResult && (
              <div className="mt-6">
                <Separator className="mb-4" />
                <Alert variant={importResult.success ? "default" : "destructive"}>
                  <AlertDescription>
                    <div className="space-y-2">
                      <p className="font-medium">{importResult.message}</p>
                      {importResult.imported > 0 && (
                        <p>Équipements importés : {importResult.imported}</p>
                      )}
                      {importResult.errors.length > 0 && (
                        <div>
                          <p className="font-medium">Erreurs :</p>
                          <ul className="list-disc list-inside text-sm space-y-1">
                            {importResult.errors.slice(0, 5).map((error, index) => (
                              <li key={index}>{error}</li>
                            ))}
                            {importResult.errors.length > 5 && (
                              <li>... et {importResult.errors.length - 5} autres erreurs</li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
              </div>
            )}
          </CardContent>
        </Card>

        {/* File Import Section */}
        <Card className="mt-4 sm:mt-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
              <Upload className="h-4 w-4 sm:h-5 sm:w-5" />
              <span>Import depuis fichier CSV/Excel</span>
            </CardTitle>
            <CardDescription>
              Méthode recommandée : Importez vos équipements directement depuis un fichier
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleFileImport} className="space-y-4 sm:space-y-6">
              <div className="space-y-2">
                <Label htmlFor="file-input">Fichier CSV ou Excel</Label>
                <Input
                  id="file-input"
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileChange}
                  data-testid="input-file-upload"
                  disabled={isImportingFile}
                  className="cursor-pointer"
                />
                <p className="text-sm text-muted-foreground">
                  Formats acceptés : CSV, XLSX, XLS (max 10 Mo)
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="file-replace-all"
                  checked={replaceAllFile}
                  onCheckedChange={(checked) => setReplaceAllFile(checked as boolean)}
                  data-testid="checkbox-file-replace-all"
                  disabled={isImportingFile}
                />
                <Label htmlFor="file-replace-all" className="text-sm">
                  Remplacer toutes les données existantes
                </Label>
              </div>

              {isImportingFile && (
                <div className="space-y-2">
                  <Progress value={fileImportProgress} className="h-2" />
                  <p className="text-sm text-muted-foreground">Import en cours...</p>
                </div>
              )}

              <Button 
                type="submit" 
                disabled={isImportingFile || !selectedFile}
                data-testid="button-start-file-import"
                className="w-full h-11"
              >
                {isImportingFile ? "Import en cours..." : "Importer le fichier"}
              </Button>
            </form>

            {fileImportResult && (
              <div className="mt-6">
                <Separator className="mb-4" />
                <Alert variant={fileImportResult.success ? "default" : "destructive"}>
                  <AlertDescription>
                    <div className="space-y-2">
                      <p className="font-medium">{fileImportResult.message}</p>
                      {fileImportResult.imported > 0 && (
                        <p>Équipements importés : {fileImportResult.imported}</p>
                      )}
                      {fileImportResult.errors.length > 0 && (
                        <div>
                          <p className="font-medium">Erreurs :</p>
                          <ul className="list-disc list-inside text-sm space-y-1">
                            {fileImportResult.errors.slice(0, 5).map((error, index) => (
                              <li key={index}>{error}</li>
                            ))}
                            {fileImportResult.errors.length > 5 && (
                              <li>... et {fileImportResult.errors.length - 5} autres erreurs</li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edibatec Scraping Section */}
        <Card className="mt-4 sm:mt-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
              <Download className="h-4 w-4 sm:h-5 sm:w-5" />
              <span>Scraping Edibatec</span>
            </CardTitle>
            <CardDescription>
              Importer des équipements depuis la base Edibatec
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleScrape} className="space-y-4 sm:space-y-6">
              <div className="space-y-2">
                <Label htmlFor="edibatec-codes">Codes Edibatec</Label>
                <Textarea
                  id="edibatec-codes"
                  value={edibatecCodes}
                  onChange={(e) => setEdibatecCodes(e.target.value)}
                  placeholder="SYSTHER_34_LA25TU&#10;SYSTHER_35_LA30TU&#10;..."
                  rows={6}
                  data-testid="input-edibatec-codes"
                  disabled={scrapeMutation.isPending}
                />
                <p className="text-sm text-muted-foreground">
                  Entrez un code Edibatec par ligne. Exemple : SYSTHER_34_LA25TU
                </p>
              </div>

              <Button 
                type="submit" 
                disabled={scrapeMutation.isPending}
                data-testid="button-start-scraping"
                className="w-full h-11"
              >
                {scrapeMutation.isPending ? "Scraping en cours..." : "Lancer le scraping"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Pending Equipment */}
        <Card className="mt-4 sm:mt-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-base sm:text-lg flex-wrap">
              <Database className="h-4 w-4 sm:h-5 sm:w-5" />
              <span>Équipements en attente de validation</span>
              {pendingEquipment.length > 0 && (
                <Badge variant="secondary" data-testid="badge-pending-count">
                  {pendingEquipment.length}
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              Validez ou rejetez les équipements scrapés depuis Edibatec
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingPending ? (
              <div className="text-center py-8 text-muted-foreground">
                Chargement des équipements en attente...
              </div>
            ) : pendingEquipment.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Aucun équipement en attente de validation
              </div>
            ) : (
              <div className="space-y-4">
                {pendingEquipment.map((equipment) => (
                  <PendingEquipmentCard
                    key={equipment.id}
                    equipment={equipment}
                    onApprove={approveMutation.mutate}
                    onReject={rejectMutation.mutate}
                    isProcessing={approveMutation.isPending || rejectMutation.isPending}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="mt-4 sm:mt-6">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Actions rapides</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3 sm:gap-4">
              <Button 
                variant="outline" 
                onClick={() => setLocation("/")}
                data-testid="button-view-site"
                className="h-11"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Voir le site
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}