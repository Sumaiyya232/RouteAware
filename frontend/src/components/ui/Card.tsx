import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  hoverable?: boolean;
  tone?: 'card' | 'ivory' | 'sage' | 'blush' | 'sky' | 'lavender' | 'danger';
  id?: string;
}

const TONE_CLASS: Record<NonNullable<CardProps['tone']>, string> = {
  card: 'bg-card',
  ivory: 'bg-ivory',
  sage: 'bg-sage-100',
  blush: 'bg-blush-100',
  sky: 'bg-sky-100',
  lavender: 'bg-lavender-100',
  danger: 'bg-danger-soft-100',
};

export function Card({ children, className = '', hoverable = false, tone = 'card', id }: CardProps) {
  return (
    <div
      id={id}
      className={`journal-card ${hoverable ? 'journal-card-hover' : ''} ${TONE_CLASS[tone]} p-5 sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}
