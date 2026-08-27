export type MailAction = 'ignore' | 'collect_more_data' | 'manager_review' | 'security_review';
export type RiskLevel = 'low' | 'medium' | 'high';

export interface MessageIdentity {
  readonly tenant: string;
  readonly mailbox: string;
  readonly uidValidity: number;
  readonly uid: number;
}

export interface ClassificationDecision {
  readonly action: MailAction;
  readonly risk: RiskLevel;
  readonly intent: string;
  readonly confidence: number;
  readonly autoReplyRequested: boolean;
}

export interface EffectiveDecision extends ClassificationDecision {
  readonly operatorAttentionRequired: boolean;
  readonly autoReplyAllowed: boolean;
}

export interface RedactedTrace {
  readonly schemaVersion: 1;
  readonly messageDigest: string;
  readonly primaryAction: MailAction;
  readonly secondaryAction: MailAction;
  readonly effectiveAction: MailAction;
  readonly operatorAttentionRequired: boolean;
  readonly autoReplyAllowed: boolean;
}

