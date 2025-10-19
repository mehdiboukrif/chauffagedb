import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { LogOut, Upload, Database, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ImportResult {
  success: boolean;
  message: string;
  imported: number;
  errors: string[];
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

      if (!response.ok) {
        throw new Error("Erreur lors de l'import");
      }

      const result = await response.json();
      setImportResult(result);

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

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="flex h-16 items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            <Database className="h-6 w-6" />
            <h1 className="text-xl font-semibold">Administration ChauffageDB</h1>
          </div>
          <Button 
            variant="outline" 
            onClick={handleLogout}
            data-testid="button-admin-logout"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Déconnexion
          </Button>
        </div>
      </header>

      <div className="container mx-auto p-6 max-w-4xl">
        {/* Import Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Upload className="h-5 w-5" />
              <span>Import Google Sheets</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleImport} className="space-y-6">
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
                className="w-full"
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

        {/* Quick Actions */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Actions rapides</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <Button 
                variant="outline" 
                onClick={() => setLocation("/")}
                data-testid="button-view-site"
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