/**
 * Interface pour l'export de données - Open/Closed Principle
 */
export interface IExportService {
  exportToCSV<T>(data: T[], filename: string, transformer?: (item: T) => Record<string, any>): void;
  exportToJSON<T>(data: T[], filename: string): void;
}

/**
 * Service d'export - Single Responsibility Principle
 * Responsabilité unique : export de données vers différents formats
 */
export class ExportService implements IExportService {
  
  exportToCSV<T>(data: T[], filename: string, transformer?: (item: T, index: number) => Record<string, any>): void {
    if (!data || data.length === 0) {
      console.warn('Aucune donnée à exporter');
      return;
    }

    // Transformer les données si un transformateur est fourni
    const transformedData = transformer ? data.map((item, index) => transformer(item, index)) : data as any[];
    
    // Générer les en-têtes
    const headers = Object.keys(transformedData[0]);
    const csvRows = [headers.join(',')];

    // Générer les lignes de données
    for (const row of transformedData) {
      const values = headers.map(header => {
        const value = row[header];
        return JSON.stringify(value ?? '');
      });
      csvRows.push(values.join(','));
    }

    this.downloadFile(csvRows.join('\n'), filename, 'text/csv');
  }

  exportToJSON<T>(data: T[], filename: string): void {
    if (!data || data.length === 0) {
      console.warn('Aucune donnée à exporter');
      return;
    }

    const jsonContent = JSON.stringify(data, null, 2);
    this.downloadFile(jsonContent, filename, 'application/json');
  }

  private downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    URL.revokeObjectURL(url);
  }
}

/**
 * Transformateur pour les stats de joueurs - Strategy Pattern
 */
export class PlayerStatsTransformer {
  static transform(player: any, index: number): Record<string, any> {
    return {
      Classement: index + 1,
      Nom: player.name,
      'Points finaux': player.points,
      'Bonnes réponses': player.stats?.goodAnswers ?? '',
      'Mauvaises réponses': player.stats?.badAnswers ?? '',
      'Points gagnés': player.stats?.pointsGained ?? '',
      'Points perdus': player.stats?.pointsLost ?? '',
      'Temps de survie (round)': player.stats?.survivalRound ?? '',
      'Points donnés à des cibles': player.stats?.pointsGivenToTargets ?? '',
      'Éliminé': player.eliminated ? 'Oui' : 'Non',
    };
  }

  static sort(players: any[]): any[] {
    return [...players].sort((a, b) => {
      if (a.points !== b.points) return b.points - a.points;
      return (b.stats?.survivalRound ?? 0) - (a.stats?.survivalRound ?? 0);
    });
  }
} 