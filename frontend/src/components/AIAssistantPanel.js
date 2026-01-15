import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { Button } from '../components/ui/button';

const AIAssistantPanel = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-white border-l border-zinc-200 shadow-xl z-50 flex flex-col">
      <div className="flex items-center justify-between p-6 border-b border-zinc-200">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-zinc-600" strokeWidth={1.5} />
          <h2 className="font-mono text-xl font-semibold text-zinc-900">AI Assistant</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-zinc-100 rounded transition-colors"
          data-testid="close-ai-panel"
        >
          <X className="w-5 h-5 text-zinc-600" />
        </button>
      </div>

      <div className="flex-1 p-6 overflow-y-auto">
        <div className="space-y-4">
          <div className="bg-zinc-50 rounded-lg p-4 border border-zinc-200">
            <p className="font-sans text-sm text-zinc-600 leading-relaxed">
              AI Assistant feature coming soon! This will help you:
            </p>
            <ul className="mt-3 space-y-2 font-sans text-sm text-zinc-600">
              <li className="flex items-start gap-2">
                <span className="text-zinc-400">•</span>
                <span>Suggest optimal study schedules</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-zinc-400">•</span>
                <span>Analyze your habit patterns</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-zinc-400">•</span>
                <span>Provide personalized recommendations</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-zinc-400">•</span>
                <span>Track your progress insights</span>
              </li>
            </ul>
          </div>

          <div className="text-center py-8">
            <Sparkles className="w-12 h-12 text-zinc-300 mx-auto mb-4" strokeWidth={1.5} />
            <p className="font-sans text-sm text-zinc-500">Placeholder for AI integration</p>
          </div>
        </div>
      </div>

      <div className="p-6 border-t border-zinc-200">
        <Button disabled className="w-full bg-zinc-200 text-zinc-500 cursor-not-allowed">
          Coming Soon
        </Button>
      </div>
    </div>
  );
};

export default AIAssistantPanel;