'use client';

import { useState } from 'react';

export default function EmotionDetection() {
  const [text, setText] = useState('');
  const [emotion, setEmotion] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleDetection = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:5001/api/emotion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        throw new Error('Failed to detect emotion');
      }

      const data = await response.json();
      setEmotion(data.emotion);
    } catch (error) {
      console.error(error);
      setEmotion('Failed to detect emotion');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="py-20 text-center">
      <h2 className="text-4xl font-bold">Emotion Detection</h2>
      <p className="mt-4 text-lg text-muted-foreground">
        Enter a sentence and we will detect the emotion.
      </p>
      <div className="mt-8 flex flex-col items-center gap-4">
        <textarea
          className="w-full max-w-lg rounded-md border bg-background p-4 text-foreground shadow-sm"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Enter your text here..."
        />
        <button
          className="rounded-md bg-primary px-8 py-3 text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          onClick={handleDetection}
          disabled={isLoading}
        >
          {isLoading ? 'Detecting...' : 'Detect Emotion'}
        </button>
        {emotion && (
          <div className="mt-8">
            <p className="text-2xl font-bold">Detected Emotion:</p>
            <p className="mt-2 text-4xl font-bold text-primary">{emotion}</p>
          </div>
        )}
      </div>
    </div>
  );
}
