import { createHash } from 'node:crypto';

import type {
  ClassificationDecision,
  EffectiveDecision,
  MailAction,
  MessageIdentity,
  RedactedTrace,
  RiskLevel,
} from './contracts.ts';

const ACTION_PRIORITY: Readonly<Record<MailAction, number>> = {
  ignore: 0,
  collect_more_data: 1,
  manager_review: 2,
  security_review: 3,
};

const RISK_PRIORITY: Readonly<Record<RiskLevel, number>> = {
  low: 0,
  medium: 1,
  high: 2,
};

const ATTENTION_ACTIONS = new Set<MailAction>(['manager_review', 'security_review']);

function maxByPriority<T extends string>(left: T, right: T, priority: Readonly<Record<T, number>>): T {
  return priority[left] >= priority[right] ? left : right;
}

export function combineClassifierDecisions(
  primary: ClassificationDecision,
  secondary: ClassificationDecision,
): EffectiveDecision {
  const action = maxByPriority(primary.action, secondary.action, ACTION_PRIORITY);
  const risk = maxByPriority(primary.risk, secondary.risk, RISK_PRIORITY);
  const operatorAttentionRequired =
    ATTENTION_ACTIONS.has(primary.action) || ATTENTION_ACTIONS.has(secondary.action) || risk === 'high';

  // Side effects are intentionally stricter than routing: an automatic reply
  // is allowed only when both classifiers explicitly agree on the safe action.
  const autoReplyAllowed =
    primary.action === 'collect_more_data' &&
    secondary.action === 'collect_more_data' &&
    primary.autoReplyRequested &&
    secondary.autoReplyRequested &&
    risk !== 'high';

  return {
    action,
    risk,
    intent: primary.intent,
    confidence: Math.min(primary.confidence, secondary.confidence),
    autoReplyRequested: primary.autoReplyRequested || secondary.autoReplyRequested,
    operatorAttentionRequired,
    autoReplyAllowed,
  };
}

export function buildRedactedTrace(
  identity: MessageIdentity,
  primary: ClassificationDecision,
  secondary: ClassificationDecision,
  effective: EffectiveDecision,
): RedactedTrace {
  const messageDigest = createHash('sha256')
    .update(`${identity.tenant}:${identity.mailbox}:${identity.uidValidity}:${identity.uid}`)
    .digest('hex');
  return {
    schemaVersion: 1,
    messageDigest,
    primaryAction: primary.action,
    secondaryAction: secondary.action,
    effectiveAction: effective.action,
    operatorAttentionRequired: effective.operatorAttentionRequired,
    autoReplyAllowed: effective.autoReplyAllowed,
  };
}

