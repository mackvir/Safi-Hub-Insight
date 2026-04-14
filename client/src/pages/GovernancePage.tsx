import React from 'react';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2, XCircle, Clock, Eye, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import DashboardLayout from '@/components/DashboardLayout';

export default function GovernancePage() {
  const { data: proposals, isLoading, refetch } = trpc.proposal.list.useQuery({});

  const approveMutation = trpc.proposal.approve.useMutation({
    onSuccess: () => {
      toast.success("Demande Approuvée", { description: "Les modifications ont été appliquées." });
      refetch();
    }
  });

  const rejectMutation = trpc.proposal.reject.useMutation({
    onSuccess: () => {
      toast.success("Demande Rejetée", { description: "La proposition a été annulée." });
      refetch();
    }
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-ocp-green-primary">Gouvernance des Données</h1>
            <p className="text-muted-foreground">Approbation des modifications de KPI et corrections de données</p>
          </div>
          <Badge variant="outline" className="px-3 py-1 border-ocp-green-primary text-ocp-green-primary">
            <ShieldCheck className="w-3.5 h-3.5 mr-2" />
            Mode Audit Actif
          </Badge>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <div key={i} className="h-32 bg-muted animate-pulse rounded-xl" />)}
          </div>
        ) : (
          <div className="grid gap-4">
            {proposals?.length === 0 ? (
              <Card className="border-dashed border-2 py-12 flex flex-col items-center justify-center text-muted-foreground">
                <Clock className="w-8 h-8 mb-2 opacity-20" />
                <p>Aucune demande en attente de validation</p>
              </Card>
            ) : (
              proposals?.map((proposal) => (
                <Card key={proposal.id} className="border-none shadow-premium overflow-hidden transition-all hover:shadow-lg">
                  <div className="flex flex-col md:flex-row border-l-4 border-ocp-green-primary">
                    <CardHeader className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={
                          proposal.status === 'PENDING' ? 'bg-ocp-accent-gold text-white' :
                          proposal.status === 'APPROVED' ? 'bg-ocp-green-primary text-white' : 'bg-red-500 text-white'
                        }>
                          {proposal.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground">#{proposal.id} • {format(new Date(proposal.createdAt), "PPp")}</span>
                      </div>
                      <CardTitle className="text-lg">{proposal.title}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">Par: {proposal.proposer.name} ({proposal.proposer.email})</p>
                    </CardHeader>
                    
                    <CardContent className="flex flex-col md:flex-row items-center gap-4 py-6 px-6 bg-muted/30">
                      <Button variant="outline" size="sm">
                        <Eye className="w-4 h-4 mr-2" />
                        Détails
                      </Button>
                      
                      {proposal.status === 'PENDING' && (
                        <div className="flex gap-2">
                          <Button 
                            className="bg-ocp-green-primary hover:bg-ocp-green-secondary" 
                            size="sm"
                            onClick={() => approveMutation.mutate({ id: proposal.id })}
                          >
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            Approuver
                          </Button>
                          <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={() => rejectMutation.mutate({ id: proposal.id, reason: "Rejeté par l'administrateur" })}
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            Rejeter
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
