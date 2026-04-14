import React, { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { FileUp, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import DashboardLayout from '@/components/DashboardLayout';

export default function IngestionPage() {
  const { data: lines } = trpc.line.list.useQuery();
  const [file, setFile] = useState<File | null>(null);
  const [line, setLine] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);

  // Set default line when data is loaded
  React.useEffect(() => {
    if (lines && lines.length > 0 && !line) {
      setLine(lines[0].code);
    }
  }, [lines, line]);

  const mutation = trpc.import.parseAndImport.useMutation({
    onSuccess: (data) => {
      toast.success("Importation Réussie", {
        description: `${data.count} enregistrements importés avec succès pour la ligne ${line}.`,
      });
      setIsUploading(false);
      setFile(null);
    },
    onError: (error) => {
      toast.error("Erreur d'importation", {
        description: error.message,
      });
      setIsUploading(false);
    }
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    
    // Convert file to Base64
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(',')[1];
      mutation.mutate({
        fileName: file.name,
        fileBase64: base64,
        line: line as any,
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-8 py-8">
        <div>
          <h1 className="text-3xl font-bold text-ocp-green-primary">Ingestion de Données Excel</h1>
          <p className="text-muted-foreground mt-2">Importez vos relevés journaliers au format Excel pour n'importe quelle unité.</p>
        </div>

        <Card className="border-none shadow-premium">
          <CardHeader>
            <CardTitle>Configuration de l'Import</CardTitle>
            <CardDescription>Sélectionnez l'unité et le fichier source.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label>Unité de Production</Label>
              <RadioGroup value={line} onValueChange={setLine} className="flex flex-wrap gap-6">
                {lines?.map(l => (
                  <div key={l.code} className="flex items-center space-x-2">
                    <RadioGroupItem value={l.code} id={l.code.toLowerCase()} />
                    <Label htmlFor={l.code.toLowerCase()}>{l.code} ( {l.name} )</Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label htmlFor="excel-file">Fichier Excel (.xlsx, .csv)</Label>
              <div className={
                `border-2 border-dashed rounded-xl p-8 transition-all flex flex-col items-center justify-center gap-4
                ${file ? 'border-ocp-green-secondary bg-ocp-green-secondary/5' : 'border-muted-foreground/20 hover:border-ocp-green-primary/50'}`
              }>
                <FileUp className={file ? 'text-ocp-green-primary' : 'text-muted-foreground'} size={40} />
                <div className="text-center">
                  <p className="font-medium">{file ? file.name : "Glissez-déposez votre fichier ici"}</p>
                  <p className="text-xs text-muted-foreground mt-1">Format attendu : Colonnes 'date', 'production_realisee', 'soufre_entree'</p>
                </div>
                <Input 
                  id="excel-file" 
                  type="file" 
                  accept=".xlsx,.csv" 
                  className="hidden" 
                  onChange={handleFileChange}
                />
                <Button variant="outline" onClick={() => document.getElementById('excel-file')?.click()}>
                  Sélectionner un fichier
                </Button>
              </div>
            </div>

            <Button 
              className="w-full bg-ocp-green-primary hover:bg-ocp-green-secondary transition-all h-12"
              disabled={!file || isUploading}
              onClick={handleUpload}
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Traitement en cours...
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Lancer l'importation
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <div className="bg-ocp-accent-gold/10 p-4 rounded-lg flex gap-3 border border-ocp-accent-gold/20">
          <AlertCircle className="text-ocp-accent-gold shrink-0" />
          <div className="text-sm">
            <p className="font-semibold text-ocp-accent-gold">Règle de Gouvernance</p>
            <p className="text-muted-foreground">Toute modification de données historiques fera l'objet d'une demande de modification (Proposal) soumise à validation Admin.</p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
