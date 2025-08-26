import React, { useState } from 'react';
import { Settings, Cpu, Brain, Zap, Globe } from 'lucide-react';

interface ModelSelectorProps {
  currentModel: string;
  onModelChange: (model: string) => void;
  availableModels?: {
    claude: boolean;
    gemini: boolean;
    perplexity: boolean;
    openai: boolean;
  };
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  currentModel,
  onModelChange,
  availableModels = { claude: true, gemini: true, perplexity: true, openai: false }
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const models = [
    {
      id: 'auto',
      name: 'Auto (Orchestration)',
      icon: Zap,
      description: 'Multi-LLM intelligence system',
      color: 'text-emerald-400',
      available: true,
      strengths: ['Multiple AI models', 'Quality assessment', 'Smart routing']
    },
    {
      id: 'gemini',
      name: 'Gemini',
      icon: Brain,
      description: 'Fast & reliable business intelligence',
      color: 'text-blue-400',
      available: availableModels.gemini,
      strengths: ['Reliable', 'Fast responses', 'Business focused']
    },
    {
      id: 'claude',
      name: 'Claude',
      icon: Cpu,
      description: 'Deep analysis & strategic insights',
      color: 'text-purple-400',
      available: availableModels.claude,
      strengths: ['Deep analysis', 'Strategic thinking', 'Comprehensive']
    },
    {
      id: 'perplexity',
      name: 'Perplexity',
      icon: Globe,
      description: 'Real-time market intelligence',
      color: 'text-emerald-400',
      available: availableModels.perplexity,
      strengths: ['Real-time data', 'Market research', 'Current trends']
    },
    {
      id: 'openai',
      name: 'OpenAI',
      icon: Zap,
      description: 'Creative problem solving',
      color: 'text-orange-400',
      available: availableModels.openai,
      strengths: ['Creative solutions', 'Versatile', 'Innovation focused']
    }
  ];

  const currentModelData = models.find(m => m.id === currentModel);

  return (
    <div className="relative">
      {/* Current Model Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 bg-slate-800/50 hover:bg-slate-700/50 rounded-lg border border-slate-600/50 transition-all"
      >
        {currentModelData && (
          <>
            <currentModelData.icon className={`w-4 h-4 ${currentModelData.color}`} />
            <span className="text-white text-sm font-medium">{currentModelData.name}</span>
          </>
        )}
        <Settings className="w-3 h-3 text-slate-400" />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-slate-800/95 backdrop-blur-md rounded-xl border border-slate-600/50 shadow-xl z-50">
          <div className="p-3">
            <h3 className="text-white font-medium mb-3 flex items-center space-x-2">
              <Brain className="w-4 h-4 text-emerald-400" />
              <span>Choose AI Model</span>
            </h3>
            
            <div className="space-y-2">
              {models.filter(m => m.available).map((model) => {
                const Icon = model.icon;
                const isSelected = model.id === currentModel;
                
                return (
                  <button
                    key={model.id}
                    onClick={() => {
                      onModelChange(model.id);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left p-3 rounded-lg border transition-all ${
                      isSelected 
                        ? 'bg-slate-700/50 border-emerald-500/50' 
                        : 'bg-slate-800/30 border-slate-600/30 hover:bg-slate-700/30'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <Icon className={`w-5 h-5 ${model.color} mt-0.5`} />
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-white font-medium">{model.name}</span>
                          {isSelected && (
                            <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-slate-300 text-xs mb-2">{model.description}</p>
                        <div className="flex flex-wrap gap-1">
                          {model.strengths.map((strength, i) => (
                            <span key={i} className="text-xs bg-slate-600/50 text-slate-300 px-2 py-0.5 rounded-full">
                              {strength}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            
            <div className="mt-3 pt-3 border-t border-slate-600/50">
              <p className="text-xs text-slate-400">
                💡 System automatically falls back to other models if the selected one is unavailable
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}; 