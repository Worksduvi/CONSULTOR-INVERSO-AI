import { useState, useRef, useCallback, useEffect } from 'react';
import { Language } from '../types';

declare global {
  interface Window {
    SpeechRecognition?: any;
    webkitSpeechRecognition?: any;
  }
}

const LOCALE_MAP: Record<Language, string> = {
  es: 'es-ES',
  en: 'en-US',
  zh: 'zh-CN',
};

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/```mermaid[\s\S]*?```/gi, ' Se ha generado un diagrama visual en pantalla. ')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/[*_#`~>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function useVoiceConsultation(language: Language, onTranscript: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  const speechRecognitionSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const speechSynthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore already stopped
    }
    setIsListening(false);
    setInterimText('');
  }, []);

  const toggleListening = useCallback(() => {
    if (!speechRecognitionSupported) {
      setVoiceError(
        language === 'en'
          ? 'Voice input is not supported in this browser.'
          : language === 'zh'
            ? '当前浏览器不支持语音输入。'
            : 'Tu navegador no soporta entrada de voz.'
      );
      return;
    }

    if (isListening) {
      stopListening();
      return;
    }

    setVoiceError(null);
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRec();
    recognition.lang = LOCALE_MAP[language];
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalChunk += res[0].transcript;
        } else {
          interimChunk += res[0].transcript;
        }
      }
      if (finalChunk.trim()) {
        onTranscript(finalChunk.trim());
      }
      setInterimText(interimChunk.trim());
    };

    recognition.onerror = (event: any) => {
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setVoiceError(
          language === 'en'
            ? `Microphone error: ${event.error}`
            : `Error de micrófono: ${event.error}`
        );
      }
      setIsListening(false);
      setInterimText('');
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText('');
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  }, [isListening, language, onTranscript, speechRecognitionSupported, stopListening]);

  const stopSpeaking = useCallback(() => {
    if (speechSynthesisSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [speechSynthesisSupported]);

  const speakText = useCallback(
    (rawText: string) => {
      if (!speechSynthesisSupported) return;
      const clean = stripMarkdownForSpeech(rawText);
      if (!clean) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = LOCALE_MAP[language];
      utterance.rate = 1.02;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [language, speechSynthesisSupported]
  );

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  return {
    isListening,
    isSpeaking,
    interimText,
    voiceError,
    speechRecognitionSupported,
    speechSynthesisSupported,
    toggleListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
