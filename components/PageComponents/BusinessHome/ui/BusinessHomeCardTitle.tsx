import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { cn } from '@/utils/cn';

interface BusinessHomeCardTitleProps {
  children: ReactNode;
  className?: string;
}

export function BusinessHomeCardTitle({ children, className }: BusinessHomeCardTitleProps) {
  return (
    <Text className={cn('font-geist-extrabold text-md text-ink dark:text-dk-text', className)}>
      {children}
    </Text>
  );
}
