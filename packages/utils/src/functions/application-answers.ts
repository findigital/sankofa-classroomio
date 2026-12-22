import { type ApplicationQuestionRole, type ApplicationQuestionType } from '../constants/application';
import { parseCalendarDate } from './application-eligibility';

export type ApplicationQuestionConfig = {
  role?: ApplicationQuestionRole;
  section?: string;
  maxSelections?: number;
  maxBytes?: number;
  adminNote?: string;
  showWhenQuestionId?: string;
  showWhenChoice?: string;
};

export type ApplicationQuestionShape = {
  id: string;
  type: ApplicationQuestionType;
  label: string;
  required: boolean;
  options: string[];
  config: ApplicationQuestionConfig;
};

export type ApplicationAnswerValue = {
  text?: string;
  choices?: string[];
  checked?: boolean;
  date?: string;
  documentIds?: string[];
};

export type ApplicationAnswerError = {
  questionId: string;
  message: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function digits(value: string): string {
  return value.replace(/\D/g, '');
}

function cleanText(value: string | undefined): string {
  return (value ?? '').trim();
}

export function displayYesNo(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (normalized === 'yes') return 'Yes';
  if (normalized === 'no') return 'No';

  return value;
}

export function displayApplicationAnswer(value: ApplicationAnswerValue): string {
  const text = cleanText(value.text);
  if (text) return displayYesNo(text);
  if (Array.isArray(value.choices) && value.choices.length > 0) return value.choices.join(', ');
  if (value.checked === true) return 'Yes';
  if (value.checked === false) return 'No';
  if (value.date) return value.date;
  if ((value.documentIds?.length ?? 0) > 0) return 'Document uploaded';

  return '';
}

/**
 * Checks submitted answers against the form definition. Does not read the database.
 */
export function validateApplicationAnswers(input: {
  questions: ApplicationQuestionShape[];
  answers: Record<string, ApplicationAnswerValue | undefined>;
  documentsByQuestion: Record<string, string[]>;
}): { errors: ApplicationAnswerError[]; dateOfBirth: string | null } {
  const errors: ApplicationAnswerError[] = [];
  let dateOfBirth: string | null = null;

  for (const question of input.questions) {
    if (!applicationQuestionVisible(question, input.answers)) continue;

    const answer = input.answers[question.id] ?? {};
    const message = answerError(question, answer, input.documentsByQuestion[question.id] ?? []);
    if (message) {
      errors.push({ questionId: question.id, message });
      continue;
    }

    if (question.config.role === 'date_of_birth' && answer.date) {
      dateOfBirth = answer.date;
    }
  }

  return { errors, dateOfBirth };
}

export function toggleApplicationChoice(input: {
  current: string[];
  option: string;
  checked: boolean;
  maxSelections?: number;
}): { choices: string[]; error: string | null } {
  const current = input.current;
  const maxSelections = input.maxSelections;
  if (input.checked && maxSelections && current.length >= maxSelections && !current.includes(input.option)) {
    return { choices: current, error: `Choose ${maxSelections} or fewer.` };
  }

  if (!input.checked) {
    return { choices: current.filter((item) => item !== input.option), error: null };
  }

  if (current.includes(input.option)) {
    return { choices: current, error: null };
  }

  return { choices: [...current, input.option], error: null };
}

export function applicationQuestionVisible(
  question: Pick<ApplicationQuestionShape, 'config'>,
  answers: Record<string, ApplicationAnswerValue | undefined>
): boolean {
  const parentId = question.config.showWhenQuestionId?.trim();
  const choice = question.config.showWhenChoice?.trim();
  if (!parentId || !choice) return true;

  const parent = answers[parentId] ?? {};
  if ((parent.choices ?? []).some((item) => item.trim() === choice)) return true;

  return cleanText(parent.text) === choice;
}

function answerError(
  question: ApplicationQuestionShape,
  answer: ApplicationAnswerValue,
  documentIds: string[]
): string | null {
  if (
    question.type === 'short_text' ||
    question.type === 'long_text' ||
    question.type === 'email' ||
    question.type === 'phone'
  ) {
    const text = cleanText(answer.text);
    const required = question.required || Boolean(question.config.showWhenQuestionId);
    if (!text) return required ? 'This question is required.' : null;
    if (text.length > 8000) return 'Use 8000 characters or fewer.';
    if (question.type === 'email' && !EMAIL_PATTERN.test(text)) return 'Enter a valid email address.';
    if (question.type === 'phone' && digits(text).length < 7) return 'Enter a phone number with at least 7 digits.';

    return null;
  }

  if (question.type === 'yes_no' || question.type === 'single_choice') {
    const text = cleanText(answer.text);
    if (!text) return question.required ? 'Choose one option.' : null;
    if (question.type === 'yes_no' && text !== 'yes' && text !== 'no') return 'Choose yes or no.';
    if (question.type === 'single_choice' && !question.options.includes(text))
      return 'Choose one of the listed options.';

    return null;
  }

  if (question.type === 'multi_choice') {
    const choices = (answer.choices ?? []).map((choice) => choice.trim()).filter(Boolean);
    if (choices.length === 0) return question.required ? 'Choose at least one option.' : null;
    if (choices.some((choice) => !question.options.includes(choice))) return 'Choose from the listed options.';
    const maxSelections = question.config.maxSelections;
    if (maxSelections && choices.length > maxSelections) return `Choose ${maxSelections} or fewer.`;

    return null;
  }

  if (question.type === 'date') {
    const date = cleanText(answer.date);
    if (!date) return question.required ? 'Enter a date.' : null;
    if (!parseCalendarDate(date)) return 'Enter a real date.';

    return null;
  }

  if (question.type === 'certification') {
    if (question.required && answer.checked !== true) return 'Confirm this statement to continue.';

    return null;
  }

  if (question.type === 'file') {
    const ids = answer.documentIds ?? [];
    if (ids.length === 0) return question.required ? 'Upload a file.' : null;
    if (ids.length > 3) return 'Upload 3 files or fewer.';
    if (ids.some((id) => !documentIds.includes(id))) return 'Upload the file again.';

    return null;
  }

  return 'This question type is not supported.';
}

export function answerText(answer: ApplicationAnswerValue | undefined): string {
  return cleanText(answer?.text);
}

export type ApplicationConsentContent = {
  guardianName?: string;
  relationship?: string;
  email?: string;
  phone?: string;
  signatureName?: string;
  accepted?: boolean;
};

/**
 * True when the visitor has entered something worth storing.
 * An empty visit is not content.
 */
export function applicationDraftHasContent(
  answers: Record<string, ApplicationAnswerValue | undefined>,
  consent?: ApplicationConsentContent | null
): boolean {
  for (const answer of Object.values(answers)) {
    if (!answer) continue;
    if (cleanText(answer.text) || cleanText(answer.date)) return true;
    if (answer.checked === true) return true;
    if ((answer.choices ?? []).some((choice) => cleanText(choice))) return true;
    if ((answer.documentIds ?? []).some((id) => cleanText(id))) return true;
  }

  if (!consent) return false;

  return Boolean(
    cleanText(consent.guardianName) ||
      cleanText(consent.relationship) ||
      cleanText(consent.email) ||
      cleanText(consent.phone) ||
      cleanText(consent.signatureName) ||
      consent.accepted
  );
}
