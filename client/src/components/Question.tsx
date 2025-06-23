import React, { useState } from 'react';
import type { Question } from '../../../types/quiz';
import { Button } from './Button';

interface QuestionProps {
  question: Question;
  index: number;
  total: number;
  onSubmit: (selected: number[]) => void;
  disabled?: boolean;
}

export const QuestionComponent: React.FC<QuestionProps> = ({ question, index, total, onSubmit, disabled }) => {
  const [selected, setSelected] = useState<number[]>([]);

  const handleSelect = (i: number) => {
    if (question.type === 'single') {
      setSelected([i]);
    } else {
      setSelected(selected.includes(i) ? selected.filter(idx => idx !== i) : [...selected, i]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selected.length === 0) return;
    onSubmit(selected);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-xl bg-white rounded-lg shadow p-6 flex flex-col gap-6 mt-8">
      <div className="text-sm text-neutral-500 mb-2">Question {index + 1} / {total}</div>
      <div className="text-xl font-bold text-neutral-900 mb-4">{question.question}</div>
      <div className="flex flex-col gap-3">
        {question.answers.map((answer, i) => (
          <label key={i} className={`flex items-center gap-3 p-2 rounded cursor-pointer border transition ${selected.includes(i) ? 'border-blue-500 bg-blue-50' : 'border-neutral-200 bg-neutral-50 hover:border-blue-300'}`}>
            <input
              data-testid={`answer-${i}`}
              type={question.type === 'single' ? 'radio' : 'checkbox'}
              name="answer"
              checked={selected.includes(i)}
              onChange={() => handleSelect(i)}
              disabled={disabled}
              className="accent-blue-600"
            />
            <span className="text-neutral-800">{answer.text}</span>
          </label>
        ))}
      </div>
      <Button 
        data-testid="submit-answer-button"
        type="submit" 
        className="mt-4 w-full" 
        disabled={selected.length === 0 || disabled}
      >
        Valider
      </Button>
    </form>
  );
}; 