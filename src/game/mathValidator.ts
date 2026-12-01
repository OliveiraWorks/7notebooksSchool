import type { MathQuestion } from './curriculum';

export interface ValidationResult {
  isCorrect: boolean;
  isCorrupted: boolean;
  parsedValue: number | null;
  feedback: string;
}

/**
 * Strips common Brazilian unit suffixes (cm³, cm3, cm², cm2, m³, m2, m, min, anos, livros)
 * and normalizes Brazilian decimal commas into dots.
 */
export function parseBrazilianMathInput(
  rawInput: string,
  answerKind: 'number' | 'probability',
): number | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Normalize comma decimals and whitespace, remove common units at end
  let cleaned = trimmed
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/(cm³|cm3|cm²|cm2|cm|m³|m3|m²|m2|m|minutos|min|anos|livros|bolas|pontos)$/i, '');

  if (!cleaned) return null;

  // Handle percentage (e.g. "50%", "25.5%")
  if (cleaned.endsWith('%')) {
    const numStr = cleaned.slice(0, -1);
    if (!/^[+-]?\d+(\.\d+)?$/.test(numStr)) return null;
    const val = Number(numStr);
    if (!Number.isFinite(val)) return null;
    return answerKind === 'probability' ? val / 100 : val;
  }

  // Handle fraction (e.g. "1/2", "3/6", "5/20")
  if (cleaned.includes('/')) {
    const parts = cleaned.split('/');
    if (parts.length !== 2) return null;
    const [numStr, denStr] = parts;
    if (
      !/^[+-]?\d+(\.\d+)?$/.test(numStr) ||
      !/^[+-]?\d+(\.\d+)?$/.test(denStr)
    ) {
      return null;
    }
    const num = Number(numStr);
    const den = Number(denStr);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) {
      return null;
    }
    return num / den;
  }

  // Handle plain decimal / integer
  if (!/^[+-]?\d+(\.\d+)?$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}

/**
 * Validates a player's answer against an official curriculum question.
 * Corrupted questions always count as incorrect (per Baldi's Basics mechanic).
 */
export function validateMathAnswer(
  question: MathQuestion,
  rawInput: string,
): ValidationResult {
  if (question.isCorrupted || question.expectedNumeric === null) {
    return {
      isCorrect: false,
      isCorrupted: true,
      parsedValue: null,
      feedback: question.explanation,
    };
  }

  const parsed = parseBrazilianMathInput(rawInput, question.answerKind);
  if (parsed === null) {
    return {
      isCorrect: false,
      isCorrupted: false,
      parsedValue: null,
      feedback: `Resposta inválida. Esperado: ${question.acceptedDisplay}. ${question.explanation}`,
    };
  }

  const diff = Math.abs(parsed - question.expectedNumeric);
  const isCorrect = diff <= question.tolerance;

  if (isCorrect) {
    return {
      isCorrect: true,
      isCorrupted: false,
      parsedValue: parsed,
      feedback: `Correto! ${question.explanation}`,
    };
  }

  return {
    isCorrect: false,
    isCorrupted: false,
    parsedValue: parsed,
    feedback: `Incorreto! Resposta esperada: ${question.acceptedDisplay}. ${question.explanation}`,
  };
}
