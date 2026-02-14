import { useState, useEffect, useRef } from 'react';

export default function BattleLog({ messages, onMessageDone }) {
  const [displayedText, setDisplayedText] = useState('');
  const [currentMsgIndex, setCurrentMsgIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const timerRef = useRef(null);

  const currentMessage = messages[currentMsgIndex] || '';

  useEffect(() => {
    setCurrentMsgIndex(0);
    setCharIndex(0);
    setDisplayedText('');
  }, [messages]);

  useEffect(() => {
    if (currentMsgIndex >= messages.length) return;

    if (charIndex < currentMessage.length) {
      timerRef.current = setTimeout(() => {
        setDisplayedText((prev) => prev + currentMessage[charIndex]);
        setCharIndex((prev) => prev + 1);
      }, 30);
    } else {
      timerRef.current = setTimeout(() => {
        if (currentMsgIndex < messages.length - 1) {
          setCurrentMsgIndex((prev) => prev + 1);
          setCharIndex(0);
          setDisplayedText('');
        } else {
          if (onMessageDone) onMessageDone();
        }
      }, 800);
    }

    return () => clearTimeout(timerRef.current);
  }, [charIndex, currentMsgIndex, currentMessage, messages, onMessageDone]);

  return (
    <div className="border-[4px] border-black bg-white p-3 min-h-[64px] rounded-sm shadow-[inset_2px_2px_0px_0px_rgba(0,0,0,0.1)]">
      <p className="text-[10px] text-black leading-relaxed whitespace-pre-wrap">
        {displayedText}
        <span className="animate-pulse">▼</span>
      </p>
    </div>
  );
}
