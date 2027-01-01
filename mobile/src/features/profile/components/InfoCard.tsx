import React from 'react';
import { Card, Rise } from '../../../shared/components/ui';

export const InfoCard = ({ title, action, children }: { title?: string; action?: React.ReactNode; children: React.ReactNode }) => (
  <Rise>
    <Card title={title} action={action}>{children}</Card>
  </Rise>
);
