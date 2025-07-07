"use client";
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useSocket } from '@/hooks/useSocket';
import { Button } from '@/components/Button';
import { NotificationPermission } from '@/components/NotificationPermission';

/**
 * Composant de démonstration de l'architecture modulaire
 * 
 * Architecture claire avec séparation des responsabilités,
 * services extensibles et code maintenable.
 */
export default function RoomDemo() {
  const params = useParams();
  const roomId = params.roomId as string;
  const { socket, connected } = useSocket();
  
  const [demoStep, setDemoStep] = useState(0);
  
  const solidPrinciples = [
    {
      letter: "S",
      name: "Single Responsibility",
      description: "Chaque service a UNE responsabilité",
      examples: [
        "SocketService → Communication WebSocket uniquement",
        "ExportService → Export de données uniquement", 
        "TimerService → Gestion du timer uniquement",
        "NotificationService → Notifications uniquement"
      ]
    },
    {
      letter: "O", 
      name: "Open/Closed",
      description: "Ouvert à l'extension, fermé à la modification",
      examples: [
        "Nouvelles stratégies de notification sans modifier l'existant",
        "Nouveaux formats d'export (XML, PDF) sans changer ExportService",
        "Nouvelles règles de jeu via pattern Strategy"
      ]
    },
    {
      letter: "L",
      name: "Liskov Substitution", 
      description: "Les implémentations sont substituables",
      examples: [
        "MockSocketService peut remplacer SocketService",
        "RedisSocketService peut remplacer SocketService",
        "TestNotificationService peut remplacer NotificationService"
      ]
    },
    {
      letter: "I",
      name: "Interface Segregation",
      description: "Interfaces focalisées et ciblées",
      examples: [
        "useGameRoom → 6 propriétés pour la room uniquement",
        "useGameTimer → 5 propriétés pour le timer uniquement", 
        "useGameNotifications → 7 propriétés pour les notifications"
      ]
    },
    {
      letter: "D",
      name: "Dependency Inversion",
      description: "Dépendance aux abstractions",
      examples: [
        "Services injectés via interfaces (ISocketService, INotificationService)",
        "Hooks acceptent des services mockés pour les tests",
        "Aucune dépendance directe aux implémentations concrètes"
      ]
    }
  ];
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="text-center mb-8">
                     <h1 className="text-4xl font-bold text-gray-800 mb-4">
             🏗️ Architecture Modulaire 
           </h1>
           <p className="text-xl text-gray-600">
             Démonstration de l'architecture refactorisée du Quiz Roulette Russe
           </p>
        </div>
        
        {/* Connection Status */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-6">
          <div className="flex items-center justify-between">
            <span className="font-medium">Statut de connexion:</span>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              connected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}>
              {connected ? '🟢 Connecté' : '🔴 Déconnecté'}
            </span>
          </div>
        </div>
        
                 {/* Architecture Principles */}
         <div className="bg-white rounded-lg shadow-md p-6 mb-6">
           <h2 className="text-2xl font-semibold mb-4">Principes d'Architecture</h2>
          <div className="grid grid-cols-5 gap-2 mb-4">
            {solidPrinciples.map((principle, index) => (
              <button
                key={principle.letter}
                onClick={() => setDemoStep(index)}
                className={`py-2 px-4 rounded-lg font-medium transition-colors ${
                  demoStep === index
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {principle.letter}
              </button>
            ))}
          </div>
          
          {/* Current Principle Details */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-xl font-bold text-gray-800 mb-2">
              {solidPrinciples[demoStep].letter} - {solidPrinciples[demoStep].name}
            </h3>
            <p className="text-gray-600 mb-4">{solidPrinciples[demoStep].description}</p>
            
            <h4 className="font-medium text-gray-700 mb-2">Exemples dans notre code :</h4>
            <ul className="space-y-2">
              {solidPrinciples[demoStep].examples.map((example, index) => (
                <li key={index} className="flex items-start">
                  <span className="text-green-500 mr-2">✅</span>
                  <span className="text-gray-700">{example}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        
        {/* Architecture Overview */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4">Structure Refactorisée</h2>
          <div className="grid md:grid-cols-2 gap-6">
            
            {/* Services */}
            <div>
              <h3 className="text-lg font-medium text-gray-800 mb-3">🔧 Services (SRP)</h3>
              <div className="space-y-2">
                {[
                  'SocketService → WebSocket uniquement',
                  'TimerService → Timer uniquement', 
                  'ExportService → Export uniquement',
                  'GameNotificationService → Notifications jeu'
                ].map((service, index) => (
                  <div key={index} className="bg-blue-50 p-2 rounded text-sm">
                    {service}
                  </div>
                ))}
              </div>
            </div>
            
            {/* Hooks */}
            <div>
              <h3 className="text-lg font-medium text-gray-800 mb-3">🎣 Hooks Focalisés (ISP)</h3>
              <div className="space-y-2">
                {[
                  'useGameRoom → État room (6 props)',
                  'useGameTimer → Timer (5 props)',
                  'useGameNotifications → Notifs (7 props)',
                  'useGameController → Orchestration'
                ].map((hook, index) => (
                  <div key={index} className="bg-green-50 p-2 rounded text-sm">
                    {hook}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        
        {/* Benefits */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-2xl font-semibold mb-4">🚀 Bénéfices Obtenus</h2>
          <div className="grid md:grid-cols-3 gap-4">
            {[
              { title: 'Maintenabilité', icon: '📈', desc: 'Code modulaire et focalisé' },
              { title: 'Extensibilité', icon: '🔧', desc: 'Nouveaux services sans modification' },
              { title: 'Testabilité', icon: '✅', desc: 'Mocks et tests isolés' },
              { title: 'Réutilisabilité', icon: '♻️', desc: 'Services dans autres contextes' },
              { title: 'Performance', icon: '⚡', desc: 'État optimisé et focalisé' },
              { title: 'Clarté', icon: '🔍', desc: 'Responsabilités bien définies' }
            ].map((benefit, index) => (
              <div key={index} className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl mb-2">{benefit.icon}</div>
                <h3 className="font-medium text-gray-800">{benefit.title}</h3>
                <p className="text-sm text-gray-600">{benefit.desc}</p>
              </div>
            ))}
          </div>
        </div>
        
        {/* Next Steps */}
        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg shadow-md p-6 text-white">
          <h2 className="text-2xl font-semibold mb-4">✨ Prochaines Étapes</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-medium mb-2">Pour l'équipe :</h3>
              <ul className="space-y-1 text-sm">
                <li>• Utiliser les nouveaux services dans les développements</li>
                <li>• Migrer progressivement l'ancien code</li>
                <li>• Suivre les patterns SOLID établis</li>
              </ul>
            </div>
            <div>
              <h3 className="font-medium mb-2">Extensions possibles :</h3>
              <ul className="space-y-1 text-sm">
                <li>• EmailNotificationStrategy</li>
                <li>• PDFExportService</li>
                <li>• RedisSocketService</li>
              </ul>
            </div>
          </div>
        </div>
        
                 <div className="text-center mt-8 text-gray-600">
           <p>🏆 Architecture modulaire et maintenable implémentée !</p>
         </div>
      </div>
    </div>
  );
} 